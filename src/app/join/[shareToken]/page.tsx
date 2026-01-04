'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { getSupabaseClient } from '@/lib/supabase'


// Define types for our data structures
interface PublicRoomData {
  name: string;
  mode: string;
  status: string;
  host_name: string;
  current_players: number;
  max_players: number;
}

interface PlayerInput {
  name: string;
  keywords: string[];
}

interface Room extends PublicRoomData {
    id: string;
    game_data: {
        cards?: any[];
    } | null;
}

export default function JoinGamePage({ params }: { params: { shareToken: string } }) {
  const router = useRouter()
  const { shareToken } = params

  const [roomData, setRoomData] = useState<PublicRoomData | null>(null)
  const [playerData, setPlayerData] = useState<PlayerInput>({
    name: '',
    keywords: ['', '', ''],
  })

  const [step, setStep] = useState(0) // 0: loading, 1: room info, 2: player input, 4: waiting for host
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [currentRoomId, setCurrentRoomId] = useState<string | null>(null);


  useEffect(() => {
    const fetchRoomInfo = async () => {
      setIsLoading(true)
      setError(null)
      try {
        const res = await fetch(`/api/room/${shareToken}`)
        if (!res.ok) {
          const errorData = await res.json()
          throw new Error(errorData.error || 'Could not find the room.')
        }
        const data: PublicRoomData = await res.json()
        setRoomData(data)
        setStep(1)
      } catch (e: any) {
        setError(e.message)
      } finally {
        setIsLoading(false)
      }
    }

    if (shareToken) {
      fetchRoomInfo()
    }
  }, [shareToken])
  
    // This effect runs when the player is in the "waiting" step (step 4)
    useEffect(() => {
        if (step !== 4 || !currentRoomId) return;

        const supabase = getSupabaseClient();
        if (!supabase) {
            setError("Could not connect to real-time service.");
            return;
        }

        const channel = supabase
            .channel(`wait-room-${currentRoomId}`)
            .on<Room>(
                'postgres_changes',
                { event: 'UPDATE', schema: 'public', table: 'rooms', filter: `id=eq.${currentRoomId}` },
                (payload) => {
                    const newStatus = payload.new.status;
                    const gameData = payload.new.game_data;
                    if (newStatus === 'in_game') {
                        // The host has started the game, let's go!
                        if (gameData?.cards) {
                            localStorage.setItem('generatedCards', JSON.stringify(gameData.cards));
                        }
                        router.push(`/game?room=${currentRoomId}&mode=${payload.new.mode}`);
                    }
                }
            )
            .subscribe((status, err) => {
                if (status === 'SUBSCRIBED') {
                    console.log('Successfully subscribed to waiting channel.');
                }
                 if (err) {
                    setError(`Real-time connection error: ${err.message}`);
                }
            });

        return () => {
            supabase.removeChannel(channel);
        };
    }, [step, currentRoomId, router]);

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPlayerData(prev => ({
      ...prev,
      name: e.target.value,
    }))
  }

  const handleKeywordChange = (index: number, value: string) => {
    const newKeywords = [...playerData.keywords]
    newKeywords[index] = value
    setPlayerData(prev => ({
      ...prev,
      keywords: newKeywords,
    }))
  }

  const handleJoinRoom = async () => {
    if (!canJoin()) {
        setError("Please enter a name and three keywords.");
        return;
    }
    setIsLoading(true)
    setError(null)

    try {
      const res = await fetch('/api/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          shareToken,
          name: playerData.name.trim(),
          keywords: playerData.keywords.map(k => k.trim()),
        }),
      })

      const result = await res.json()

      if (!res.ok) {
        throw new Error(result.error || 'Failed to join the room.')
      }
      
      const roomId = result.room.id
      const newPlayerId = result.new_player_id

      localStorage.setItem('roomId', roomId)
      localStorage.setItem('playerId', newPlayerId)
      localStorage.setItem('playerName', playerData.name.trim())
      localStorage.setItem('isHost', '0')

      setCurrentRoomId(roomId); // Set room ID for the listener
      setStep(4) // Move to the new waiting step

    } catch (e: any) {
      setError(e.message)
    } finally {
        setIsLoading(false);
    }
  }

  const getModeInfo = (mode: string) => {
    const modes: any = {
      friend: { emoji: '😄', title: '朋友模式', color: 'blue', bgColor: 'from-blue-100 to-blue-50' },
      couple: { emoji: '❤️', title: '情侶模式', color: 'pink', bgColor: 'from-pink-100 to-pink-50' },
      flirt: { emoji: '💕', title: '曖昧模式', color: 'purple', bgColor: 'from-purple-100 to-purple-50' },
      adult: { emoji: '🔥', title: '成人模式', color: 'red', bgColor: 'from-red-100 to-red-50' }
    }
    return modes[mode] || modes.friend
  }

  const modeInfo = roomData ? getModeInfo(roomData.mode) : getModeInfo('friend')

  const canJoin = () => {
    return playerData.name.trim().length >= 1 &&
           playerData.keywords.every(k => k.trim() !== '')
  }

  if (isLoading && step === 0) {
     return (
        <div className="min-h-screen bg-gray-50 flex items-center justify-center">
            <div className="w-16 h-16 border-4 border-orange-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
     )
  }

  if (error && !roomData) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-red-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full text-center">
          <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-8">
            <div className="text-6xl mb-4">😕</div>
            <h1 className="text-2xl font-bold text-gray-800 mb-4">
              {error}
            </h1>
            <p className="text-gray-600 mb-6">
              The invitation link may be invalid or the room has been closed.
            </p>
            <button
              onClick={() => router.push('/')}
              className="w-full bg-gradient-to-r from-orange-500 to-red-500 text-white font-semibold py-3 px-6 rounded-xl shadow-lg hover:shadow-xl transition-all"
            >
              Back to Home
            </button>
          </div>
        </div>
      </div>
    )
  }
  
  if (!roomData) {
    return null; // Should be handled by loading or error state
  }


  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-red-50">
      <nav className="px-4 py-6 border-b border-gray-200 bg-white/80 backdrop-blur-sm">
        <div className="flex justify-between items-center">
            <button onClick={() => router.push('/')} className="flex items-center text-orange-600 hover:text-orange-700">
                <span className="mr-2">←</span>
                <span>Back to Home</span>
            </button>
            <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-gradient-to-br from-orange-400 to-red-400 rounded-lg flex items-center justify-center">
                    <span className="text-sm font-bold text-white">108</span>
                </div>
                <span className="font-semibold text-gray-800">Join Game</span>
            </div>
        </div>
      </nav>

      <main className="px-4 py-6">
        <div className="max-w-md mx-auto">
          
          {step === 1 && (
            <>
              <div className="text-center mb-8">
                <h1 className="text-2xl font-bold text-gray-800 mb-2">You're invited!</h1>
                <p className="text-gray-600">{roomData.host_name} invites you to play</p>
              </div>

              <div className={`bg-gradient-to-br ${modeInfo.bgColor} border-2 border-${modeInfo.color}-200 rounded-2xl p-6 mb-6`}>
                <div className="text-center mb-4">
                  <div className="text-4xl mb-3">{modeInfo.emoji}</div>
                  <h2 className="text-xl font-bold text-gray-800 mb-1">{roomData.name}</h2>
                  <p className="text-sm text-gray-600">{modeInfo.title} • Hosted by {roomData.host_name}</p>
                </div>

                <div className="bg-white/70 rounded-xl p-4">
                  <div className="flex justify-between items-center mb-3">
                    <span className="text-sm font-medium text-gray-700">Players</span>
                    <span className="text-sm text-gray-600">{roomData.current_players}/{roomData.max_players}</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2 mb-3">
                    <div className={`bg-${modeInfo.color}-500 h-2 rounded-full`} style={{ width: `${(roomData.current_players / roomData.max_players) * 100}%` }}></div>
                  </div>
                  <div className={`text-center py-2 px-3 bg-${modeInfo.color}-100 text-${modeInfo.color}-700 rounded-lg font-medium text-sm`}>
                    {roomData.status === 'waiting' ? '⏳ Waiting to start' : '🎮 In Game'}
                  </div>
                </div>
              </div>

              {roomData.status === 'waiting' ? (
                <button onClick={() => setStep(2)} className="w-full bg-gradient-to-r from-green-500 to-blue-500 text-white font-bold py-4 px-6 rounded-xl shadow-lg hover:shadow-xl">
                  🚀 Join Game
                </button>
              ) : (
                <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 text-center">
                  <p className="text-yellow-800 font-medium">⚠️ Game has already started, you cannot join.</p>
                </div>
              )}
            </>
          )}

          {step === 2 && (
            <>
              <div className="text-center mb-8">
                <h1 className="text-2xl font-bold text-gray-800">Set up your profile</h1>
                <p className="text-gray-600">Enter your name and keywords for the game.</p>
              </div>

              <div className="bg-white rounded-2xl border border-gray-100 p-6 space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Your Name</label>
                  <input
                    type="text"
                    value={playerData.name}
                    onChange={handleNameChange}
                    placeholder="Enter your name"
                    maxLength={20}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-orange-500 focus:ring-2 focus:ring-orange-200"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Your Keywords</label>
                  <p className="text-xs text-gray-600 mb-3">Enter 3 words that describe you. The AI will use them to create cards.</p>
                  <div className="space-y-3">
                    {playerData.keywords.map((keyword, index) => (
                      <input
                        key={index}
                        type="text"
                        value={keyword}
                        onChange={(e) => handleKeywordChange(index, e.target.value)}
                        placeholder={`Keyword ${index + 1}`}
                        maxLength={10}
                        className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-orange-500 focus:ring-2 focus:ring-orange-200"
                      />
                    ))}
                  </div>
                </div>
                {error && <p className="text-sm text-red-600 text-center">{error}</p>}
                <button
                  onClick={handleJoinRoom}
                  disabled={!canJoin() || isLoading}
                  className="w-full bg-gradient-to-r from-orange-500 to-red-500 text-white font-semibold py-4 px-6 rounded-xl shadow-lg disabled:opacity-50"
                >
                  {isLoading ? 'Joining...' : '🎯 Join Room'}
                </button>
              </div>
            </>
          )}

          {step === 4 && (
            <div className="text-center py-10">
                <div className="text-6xl mb-4">🎉</div>
                <h1 className="text-2xl font-bold text-gray-800 mb-2">You're all set, {playerData.name}!</h1>
                <p className="text-gray-600 mb-6">The game will begin shortly. Look to the host for instructions.</p>
                <div className="flex justify-center items-center gap-4">
                    <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin"></div>
                    <p className="text-lg text-gray-700 font-medium">Waiting for host to start...</p>
                </div>
            </div>
          )}

        </div>
      </main>
    </div>
  )
}
