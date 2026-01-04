import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase'

function generateShareToken(length = 6): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let result = ''
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return result
}

export async function POST(request: Request) {
  const { name, mode, maxPlayers, host_name, host_keywords } = await request.json()
  
  const supabase = createRouteHandlerClient({ cookies })
  const adminSupabase = getSupabaseAdmin()

  if (!adminSupabase) {
    return NextResponse.json({ error: 'Supabase admin client not initialized' }, { status: 500 })
  }

  // 2. 驗證使用者 (這是唯一可信的來源)
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  // 安全地取得 Email
  const safeEmail = user.email || '';
  const emailPrefix = safeEmail.includes('@') ? safeEmail.split('@')[0] : '';

  // 3. 處理 Host 資料 (解決前端沒傳資料導致 400 錯誤的問題)
  // 如果前端沒傳 host_name，就用 email 前綴；如果沒傳關鍵字，給預設值
  const finalHostName = host_name || emailPrefix || '神秘房主';
  const finalHostKeywords = (host_keywords && host_keywords.length >= 3) 
    ? host_keywords 
    : ['友善', '開朗', '愛玩']; // 給予預設關鍵字以通過資料庫檢查

  // 4. 驗證基本欄位
  if (!name || !mode) {
    return NextResponse.json({ error: 'Missing required fields: name, mode' }, { status: 400 })
  }

  // 5. 產生 Share Token (依照你的需求)
  let shareToken = ''
  let tokenExists = true
  
  while (tokenExists) {
    // === 核心邏輯修改 ===
    // 如果有 email prefix，則 shareToken = prefix + 4碼亂數
    // 否則 = 6碼亂數
    if (emailPrefix) {
      shareToken = emailPrefix + generateShareToken(4);
    } else {
      shareToken = generateShareToken(6);
    }

    // 檢查是否重複
    const { data, error } = await adminSupabase.from('rooms').select('id').eq('share_token', shareToken).single()
    
    if (error && error.code === 'PGRST116') { 
      // 找不到資料代表 token 沒重複，可以使用
      tokenExists = false
    } else if (data) {
      console.warn('Share token collision. Generating a new one.')
    } else if (error) {
       console.error('Error checking share token:', error)
       return NextResponse.json({ error: 'Could not verify share token uniqueness.' }, { status: 500 })
    }
  }

  // 6. 建立房間物件
  const newRoom = {
    host_id: user.id,
    name,
    mode,
    maxPlayers: maxPlayers || 8,
    share_token: shareToken,
    status: 'waiting',
  }

  // 7. 寫入房間
  const { data: roomData, error: roomError } = await supabase
    .from('rooms')
    .insert(newRoom)
    .select()
    .single()

  if (roomError) {
    console.error('Error creating room:', roomError)
    return NextResponse.json({ error: 'Could not create room.' }, { status: 500 })
  }

  const newRoomId = roomData.id;

  // 8. 透過 RPC 加入 Host (使用後端處理過的 finalHostName)
  const { data: hostPlayerData, error: hostPlayerErr } = await adminSupabase.rpc('add_host_player_to_room', {
      p_room_id: newRoomId,
      p_user_id: user.id,
      p_player_name: finalHostName, 
      p_keywords: finalHostKeywords,
  });

  if (hostPlayerErr) {
      console.error('Error adding host player:', hostPlayerErr);
      return NextResponse.json({ error: 'Failed to add host player to the room.' }, { status: 500 });
  }

  // 為了前端一致性，回傳完整的房間資料 (包含剛加入的 host)
  const roomWithHostPlayer = {
      ...roomData,
      // 注意：需確認你的 RPC 回傳格式。假設它回傳的是新插入的 player row
      players: hostPlayerData ? [hostPlayerData] : [] 
  };

  return NextResponse.json({ success: true, roomId: newRoomId, data: roomWithHostPlayer })
}