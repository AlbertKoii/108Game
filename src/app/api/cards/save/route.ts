import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { roomId, cards } = body || {}

    if (!roomId || !Array.isArray(cards)) {
      return NextResponse.json({ success: false, error: 'roomId 或 cards 缺失' }, { status: 400 })
    }

    const admin = getSupabaseAdmin()
    if (!admin) {
      return NextResponse.json({
        success: false,
        error: '未設定 Supabase 環境變數，無法保存到資料庫'
      }, { status: 501 })
    }

    // 批次寫入 cards 表
    const payload = cards.map((c: any) => ({
      room_id: roomId,
      type: c.type || 'narrative',
      content: String(c.content ?? c.text ?? ''),
      level: Number(c.level || 1)
    }))

    const { error } = await admin.from('punishment_cards').insert(payload)
    if (error) throw error

    return NextResponse.json({ success: true, count: payload.length })
  } catch (e) {
    console.error('保存卡牌失敗:', e)
    return NextResponse.json({ success: false, error: '保存卡牌失敗' }, { status: 500 })
  }
}
