import { NextResponse } from 'next/server'
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs' // Use RLS-enabled client
import { cookies } from 'next/headers' // Required for createRouteHandlerClient

// NOTE: This handler exists to resolve a Next.js routing conflict.
// The parameter is named `roomId` due to the folder structure ([roomId]),
// but for this GET request, it actually contains a `shareToken`.
export async function GET(
  request: Request,
  { params }: { params: { roomId: string } } // roomId is actually a shareToken here
) {
  const shareToken = params.roomId; // Treat the incoming param as a shareToken
  const supabase = createRouteHandlerClient({ cookies }) // Use RLS-enabled client

  if (!supabase) { // Check for client initialization
    return NextResponse.json({ error: 'Supabase client not initialized' }, { status: 500 })
  }

  if (!shareToken) {
    return NextResponse.json({ error: 'A share token is required' }, { status: 400 })
  }

  const { data: room, error } = await supabase // Use the RLS-enabled client
    .from('rooms')
    .select('name, mode, status, max_players, players(*)') // Corrected select for players
    .eq('share_token', shareToken)
    .single()

  if (error) {
    console.error(`Error fetching room with share_token ${shareToken}:`, error)
    if (error.code === 'PGRST116') {
        return NextResponse.json({ error: 'Room not found' }, { status: 404 })
    }
    return NextResponse.json({ error: 'Failed to fetch room data' }, { status: 500 })
  }
  
  // To avoid exposing sensitive data, we can shape the response
  const host = room.players.find((p: any) => p.is_host);
  const publicRoomData = {
    name: room.name,
    mode: room.mode,
    status: room.status,
    host_name: host ? host.name : 'Unknown',
    current_players: room.players.length,
    max_players: room.max_players,
  };

  return NextResponse.json(publicRoomData)
}
