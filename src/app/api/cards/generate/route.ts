import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase'
import { aiManager } from '@/lib/ai-services'

export async function POST(request: Request) {
  const { roomId } = await request.json()
  const supabase = createRouteHandlerClient({ cookies })
  const adminSupabase = getSupabaseAdmin()

  if (!adminSupabase) {
    return NextResponse.json({ error: 'Supabase admin client not initialized' }, { status: 500 })
  }

  // 1. Get authenticated user and validate they are the host
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  // Use RLS-enabled client to fetch room data and players, leveraging RLS policies
  const { data: room, error: fetchError } = await supabase // Changed to RLS-enabled client
    .from('rooms')
    .select('*, players(*)') // Correctly select all room fields and related players
    .eq('id', roomId)
    .single()

  if (fetchError || !room) {
    return NextResponse.json({ error: 'Room not found' }, { status: 404 })
  }

  if (room.host_id !== user.id) {
    return NextResponse.json({ error: 'Only the host can start the game' }, { status: 403 })
  }

  if (room.status !== 'waiting') {
    return NextResponse.json({ error: 'Game has already started or ended' }, { status: 400 })
  }
  
  // 2. Aggregate keywords and construct the AI prompt
  const allKeywords = room.players.flatMap((p: any) => p.keywords).filter(Boolean);
  const uniqueKeywords = [...new Set(allKeywords)];
  const playerCount = room.players.length;

  const prompt = `
    You are an AI game designer for a party game called "破冰108招" (Icebreaker 108).
    Your task is to generate a full deck of 108 game cards in JSON format based on the provided game mode and player keywords.

    Game Mode: "${room.mode}"
    Number of Players: ${playerCount}
    Player Keywords: ${uniqueKeywords.join(', ')}

    Please generate exactly 108 cards.
    The cards should be a mix of three types: "action", "invite", and "narrative".
    The ratio should be approximately: 40% narrative, 35% action, 25% invite.
    The content should be creative, fun, engaging, and tailored to the game mode and keywords.
    The output MUST be a valid JSON array of objects. Each object should have two properties: "type" (string) and "text" (string).

    Example of the required JSON output format:
    [
      { "type": "narrative", "text": "Share a story related to [keyword]." },
      { "type": "action", "text": "Perform an action inspired by [keyword]." },
      { "type": "invite", "text": "Invite another player to do something related to [keyword]." }
    ]

    Now, generate the full deck of 108 cards based on the provided details. Ensure the response is ONLY the JSON array.
    `;

  // 3. Call the AI service
  const aiResult = await aiManager.generateContent(prompt)

  if (!aiResult.success) {
    return NextResponse.json({ error: 'Failed to generate cards from AI service.', details: aiResult.error }, { status: 500 })
  }
    
  let cards;
  try {
    // The AI response should be a JSON string, so we parse it.
    cards = JSON.parse(aiResult.content);
    if (!Array.isArray(cards) || cards.length === 0) {
        throw new Error("AI did not return a valid card array.");
    }
  } catch (e: any) {
    console.error("Failed to parse AI response:", e.message);
    console.error("Raw AI content:", aiResult.content);
    return NextResponse.json({ error: 'Failed to parse AI response into a valid card deck.' }, { status: 500 })
  }


  // 4. Update the room with the generated cards and new status
  const gameData = {
      cards: cards,
      turn_order: room.players.map((p: any) => p.id),
      current_turn_player_id: room.players[0].id,
  };

  const { data: updatedRoom, error: updateError } = await supabase // Changed to RLS-enabled client
    .from('rooms')
    .update({ status: 'in_game', game_data: gameData })
    .eq('id', roomId)
    .select()
    .single()

  if (updateError) {
    console.error('Error updating room status:', updateError)
    return NextResponse.json({ error: 'Failed to start the game.' }, { status: 500 })
  }

  return NextResponse.json({ message: 'Game started successfully!', room: updatedRoom })
}