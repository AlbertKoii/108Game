import { NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase'

export async function POST(request: Request) {
  const { shareToken, name, keywords } = await request.json()
  const adminSupabase = getSupabaseAdmin()

  if (!adminSupabase) {
    return NextResponse.json({ error: 'Supabase admin client not initialized' }, { status: 500 })
  }

  // 1. Validate input
  if (!shareToken || !name || !keywords || !Array.isArray(keywords) || keywords.length < 3) {
    return NextResponse.json({ error: 'Missing required fields: shareToken, name, and 3 keywords are required.' }, { status: 400 })
  }

  // 2. Call the RPC function in Supabase
  const { data, error } = await adminSupabase.rpc('add_player_to_room', {
    p_share_token: shareToken,
    p_player_name: name,
    p_player_keywords: keywords,
  })

  if (error) {
    console.error('Error joining room:', error)
    // Provide more specific feedback to the client based on the error message
    if (error.message.includes('Room not found')) {
      return NextResponse.json({ error: 'The room with this code does not exist.' }, { status: 404 })
    }
    if (error.message.includes('Game has already started')) {
      return NextResponse.json({ error: 'This game has already started and cannot be joined.' }, { status: 403 })
    }
    if (error.message.includes('Room is full')) {
      return NextResponse.json({ error: 'This room is full.' }, { status: 403 })
    }
    return NextResponse.json({ error: 'An unexpected error occurred while trying to join the room.' }, { status: 500 })
  }

  // 3. The RPC function returns the updated room data and the new player's ID
  return NextResponse.json(data)
}
