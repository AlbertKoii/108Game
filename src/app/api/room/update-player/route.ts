import { NextResponse } from 'next/server'
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs'
import { cookies } from 'next/headers'

export async function POST(request: Request) {
  const { roomId, playerId, keywords } = await request.json()
  const supabase = createRouteHandlerClient({ cookies }) // Use RLS-enabled client

  if (!supabase) {
    return NextResponse.json({ error: 'Supabase client not initialized' }, { status: 500 })
  }

  // 1. Validate input
  if (!roomId || !playerId || !keywords || !Array.isArray(keywords) || keywords.length < 3) {
    return NextResponse.json({ error: 'roomId, playerId, and 3 keywords are required.' }, { status: 400 })
  }

  // 2. Check if the player exists and belongs to the room (RLS will handle auth.uid() check)
  const { data: existingPlayer, error: fetchPlayerError } = await supabase
    .from('players')
    .select('id, user_id, room_id') // Select only necessary fields
    .eq('id', playerId)
    .eq('room_id', roomId)
    .single()

  if (fetchPlayerError || !existingPlayer) {
    // If error.code === 'PGRST116' (no rows found), it means player not found or RLS denied access.
    console.error('Error fetching existing player or player not found/RLS denied:', fetchPlayerError);
    return NextResponse.json({ error: 'Player not found or you do not have permission to update this player.' }, { status: 404 });
  }

  // 3. Update the player's data directly in the 'players' table
  const { data: updatedPlayer, error: updateError } = await supabase
    .from('players')
    .update({
      keywords: keywords,
      is_ready: true // Submitting keywords makes the player ready
    })
    .eq('id', playerId)
    .eq('room_id', roomId) // Ensure we're updating the correct player in the correct room
    .select()
    .single()

  if (updateError) {
    console.error('Error updating player:', updateError)
    return NextResponse.json({ error: 'Failed to update player.' }, { status: 500 })
  }

  return NextResponse.json({ success: true, player: updatedPlayer })
}
