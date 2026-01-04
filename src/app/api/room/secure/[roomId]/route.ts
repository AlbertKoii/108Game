import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

export async function GET(
  request: Request,
  { params }: { params: { roomId: string } }
) {
  const roomId = params.roomId
  const supabase = createRouteHandlerClient({ cookies })

  if (!supabase) {
    return NextResponse.json({ error: 'Supabase client not initialized' }, { status: 500 })
  }

  // 1. Get the authenticated user
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  // 2. Fetch the room data along with its players
  // This will respect RLS on both 'rooms' and 'players' tables.
  // The 'Public read rooms' policy allows basic room data to be fetched.
  // We need to ensure that 'players' data is also accessible if the user is a host or a player in the room.
  const { data: room, error: roomError } = await supabase
    .from('rooms')
    .select('*, players(*)') // Fetch all room columns and all related player columns
    .eq('id', roomId)
    .single()

  if (roomError || !room) {
    console.error('Error fetching room or room not found/RLS denied:', roomError);
    return NextResponse.json({ error: 'Room not found or you do not have permission to view this room.' }, { status: 404 });
  }

  // 3. Verify that the user is either the host or a player in this room
  const isHost = room.host_id === user.id;
  const isPlayer = room.players && room.players.some((p: any) => p.user_id === user.id);

  if (!isHost && !isPlayer) {
    return NextResponse.json({ error: 'Forbidden: You are not a player or host in this room.' }, { status: 403 });
  }

  // If the user is the host or a player, return the full room data.
  return NextResponse.json(room)
}
