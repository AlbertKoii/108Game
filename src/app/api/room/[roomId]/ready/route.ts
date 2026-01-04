import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function POST(
  request: Request,
  { params }: { params: { roomId: string } }
) {
  const { roomId } = params;
  const { playerId, is_ready } = await request.json();

  if (!roomId || !playerId || typeof is_ready !== 'boolean') {
    return NextResponse.json({ error: 'Missing required parameters' }, { status: 400 });
  }

  const supabase = createRouteHandlerClient({ cookies });

  // RPC call to toggle the player's ready status
  const { data, error } = await supabase.rpc('toggle_player_ready', {
    p_room_id: roomId,
    p_player_id: playerId,
    p_is_ready: is_ready,
  });

  if (error) {
    console.error('Error toggling player ready status:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true, players: data });
}
