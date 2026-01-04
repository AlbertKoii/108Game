'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { getSupabaseClient } from '@/lib/supabase'
// const QRCode = dynamic(() => import('qrcode.react').then(mod => mod.default), { ssr: false })/

// Type definitions matching the database schema
type Player = {
  id: string;
  name: string;
  is_host: boolean;
  keywords: string[];
  is_ready: boolean;
}

type Room = {
  id: string;
  name: string;
  mode: 'friend' | 'couple' | 'flirt' | 'adult';
  status: 'waiting' | 'in_game' | 'ended';
  max_players: number;
  players: Player[];
  share_token: string;
  game_data: {
    cards?: any[];
  } | null;
}

export default function GameRoomPage({ params }: { params: { roomId: string } }) {
  const router = useRouter()
  const { roomId } = params;

  const [roomData, setRoomData] = useState<Room | null>(null)
  const [myKeywords, setMyKeywords] = useState<string[]>(['', '', ''])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  
  const selfId = useMemo(() => typeof window !== 'undefined' ? localStorage.getItem('playerId') : null, [])
  const isHost = useMemo(() => roomData?.players.find(p => p.id === selfId)?.is_host ?? false, [roomData, selfId])

  useEffect(() => {
    // Fetch initial room data
    const fetchRoom = async () => {
      setIsLoading(true)
      const res = await fetch(`/api/room/secure/${roomId}`)
      if (!res.ok) {
        setError('Could not fetch room data. You may not have access.')
        setIsLoading(false)
        return
      }
      const data: Room = await res.json()
      setRoomData(data)
      const self = data.players.find(p => p.id === selfId)
      if (self?.keywords) {
        setMyKeywords(self.keywords)
      }
      setIsLoading(false)
    }
    fetchRoom()

    // Set up Supabase real-time subscription
    const supabase = getSupabaseClient()
    if (!supabase) {
        setError("Could not connect to real-time service.");
        return;
    }

    const channel = supabase
      .channel(`room-${roomId}`)
      .on<Room>(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'rooms', filter: `id=eq.${roomId}` },
        (payload) => {
          console.log('Realtime update received:', payload.new)
          setRoomData({
            ...payload.new,
            players: Array.isArray(payload.new.players)
                ? payload.new.players
                : JSON.parse(payload.new.players)
          })
        }
      )
      .subscribe((status, err) => {
        if (status === 'SUBSCRIBED') {
          console.log('Real-time channel subscribed successfully.')
        }
        if (err) {
            setError(`Real-time connection error: ${err.message}`);
        }
      })

    // Cleanup subscription on component unmount
    return () => {
      supabase.removeChannel(channel)
    }
  }, [roomId, selfId])
  
    const handleSaveMyKeywords = async () => {
    const kws = myKeywords.map(k => k.trim()).filter(Boolean)
    if (kws.length < 3) {
      setError('Please enter three keywords.')
      return
    }
    setError('')

    const res = await fetch('/api/room/update-player', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ roomId, playerId: selfId, keywords: kws }),
    });

    if (!res.ok) {
        const err = await res.json();
        setError(err.error || "Failed to update keywords.");
    } else {
        // After saving keywords, automatically set to ready
        await handleToggleReady(true);
    }
  }

  const handleToggleReady = async (isReady: boolean) => {
    const res = await fetch(`/api/room/${roomId}/ready`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId: selfId, is_ready: isReady }),
    });

    if (!res.ok) {
        const err = await res.json();
        setError(err.error || "Failed to update ready status.");
    }
  };

  const handleStartGame = async () => {
    setError('')
    setIsLoading(true)

    try {
      const res = await fetch('/api/cards/generate', { 
        method: 'POST', 
        headers: { 'Content-Type': 'application/json' }, 
        body: JSON.stringify({ roomId }) 
      })
      
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to generate cards.');
      }
      
      const data = await res.json()
      // The realtime subscription will handle the redirect trigger
      console.log('Card generation started, new state:', data.room);

    } catch (e: any) {
      setError(e.message);
      setIsLoading(false)
    }
  }
  
  // Effect to navigate to game page when status changes to in_game
  useEffect(() => {
    if (roomData?.status === 'in_game') {
        // Store generated cards in local storage for the game page
        if (roomData.game_data?.cards) {
            localStorage.setItem('generatedCards', JSON.stringify(roomData.game_data.cards));
        }
        router.push(`/game?room=${roomId}&mode=${roomData.mode}`)
    }
  }, [roomData, roomId, router])

  if (isLoading && !roomData) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>
  }

  if (error) {
    return <div className="min-h-screen flex items-center justify-center text-red-500">{error}</div>
  }

  if (!roomData) {
    return <div className="min-h-screen flex items-center justify-center">Room not found.</div>
  }

  const { name, mode, status, max_players, players, share_token } = roomData;
  const allPlayersReady = players.every(p => p.is_ready);

  const modeInfo = {
    friend: { emoji: '😄', title: '朋友模式' },
    couple: { emoji: '❤️', title: '情侶模式' },
    flirt:  { emoji: '💕', title: '曖昧模式' },
    adult:  { emoji: '🔥', title: '成人模式' },
  }[mode]

  const shareUrl = typeof window !== 'undefined' ? `${window.location.origin}/join/${share_token}` : '';
  
  const copyShareUrl = async () => {
    try { await navigator.clipboard.writeText(shareUrl); alert('Invitation link copied!') }
    catch { alert('Failed to copy.') }
  }
  
  const selfPlayer = players.find(p => p.id === selfId);

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-red-50">
      <nav className="px-4 py-6 border-b border-gray-200 bg-white/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="flex justify-between items-center">
          <button onClick={() => router.push('/')} className="flex items-center text-orange-600">
            <span>←</span><span>Leave Room</span>
          </button>
          <h2 className="font-semibold text-gray-800">Game Room</h2>
        </div>
      </nav>

      <main className="px-4 py-6 max-w-2xl mx-auto">
        <div className="bg-white rounded-2xl border p-6 mb-6">
          <div className="flex justify-between items-center mb-4">
            <div className="flex items-center gap-3">
              <div className="text-3xl">{modeInfo.emoji}</div>
              <div>
                <h1 className="text-xl font-bold text-gray-800">{name}</h1>
                <p className="text-sm text-gray-600">{modeInfo.title}</p>
              </div>
            </div>
            <div className={`px-3 py-1 rounded-full text-sm font-medium ${status === 'waiting' ? 'bg-yellow-100 text-yellow-600' : 'bg-green-100 text-green-600'}`}>
              {status === 'waiting' ? 'Waiting' : 'In Game'}
            </div>
          </div>
          <div className="flex justify-between text-sm text-gray-600">
            <span>Players: {players.length}/{max_players}</span>
            <span>Room Code: <strong>{share_token}</strong></span>
          </div>
        </div>

        {status === 'waiting' && (
          <div className="bg-white rounded-2xl border p-6 mb-6">
            <h3 className="text-lg font-bold mb-2">邀請朋友加入遊戲</h3>
            <div className="flex flex-col items-center gap-4 mb-4">
             
              <div className="flex items-center gap-2 w-full">
                  <input type="text" value={shareUrl} readOnly className="flex-1 bg-gray-100 rounded-lg px-3 py-2 border text-sm" />
                  <button onClick={copyShareUrl} className="bg-purple-500 text-white px-4 py-2 rounded-lg text-sm font-medium">複製連結</button>
              </div>
            </div>
          </div>
        )}

        {status === 'waiting' && !selfPlayer?.is_ready && (
          <div className="bg-white rounded-2xl border p-6 mb-6">
            <h3 className="text-lg font-bold mb-2">Enter Your Keywords</h3>
            <div className="grid grid-cols-3 gap-2 mb-3">
              {myKeywords.map((k, i) => (
                <input key={i} value={k} onChange={e => setMyKeywords(prev => prev.map((v, idx) => idx === i ? e.target.value : v))}
                  placeholder={`Keyword ${i+1}`} className="px-3 py-2 border rounded-lg" />
              ))}
            </div>
            <button onClick={handleSaveMyKeywords} disabled={myKeywords.some(k => k.trim() === '')} className="w-full bg-orange-500 text-white rounded-lg font-medium py-2">Save & Ready Up</button>
          </div>
        )}

        {status === 'waiting' && selfPlayer?.is_ready && (
          <div className="bg-white rounded-2xl border p-6 mb-6 text-center">
            <h3 className="text-lg font-bold mb-3">You are Ready!</h3>
            <p className="text-sm text-gray-600 mb-4">Waiting for the host to start the game.</p>
            <button onClick={() => handleToggleReady(false)} className="w-full bg-gray-200 text-gray-700 rounded-lg font-medium py-2 hover:bg-gray-300">
              Cancel Ready
            </button>
          </div>
        )}

        {isHost && status === 'waiting' && (
            <div className="bg-white rounded-2xl border p-6 mb-6">
                <h3 className="text-lg font-bold mb-3">Host Controls</h3>
                <button 
                    onClick={handleStartGame} 
                    disabled={players.filter(p => p.is_ready).length === 0 || isLoading}
                    className="w-full bg-gradient-to-r from-green-500 to-blue-500 text-white font-bold py-4 rounded-xl disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {isLoading ? 'Starting...' : `🚀 Start Game (${players.filter(p => p.is_ready).length}/${players.length} Ready)`}
                </button>
            </div>
        )}

        <div className="mb-6">
          <h3 className="text-lg font-bold text-gray-800 mb-4">Players ({players.length})</h3>
          <div className="space-y-3">
            {players.map((player) => (
              <div key={player.id} className="bg-white rounded-xl border p-4 flex justify-between items-center">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center font-bold text-gray-600">{player.name[0]}</div>
                  <div>
                    <span className="font-medium text-gray-800">{player.name}</span>
                    {player.is_host && <span className="text-xs bg-orange-100 text-orange-600 px-2 py-1 rounded-full ml-2">Host</span>}
                    <div className="flex flex-wrap gap-1 mt-1">
                      {player.keywords.map((kw, i) => <span key={i} className="text-xs bg-gray-100 px-2 py-1 rounded">{kw}</span>)}
                    </div>
                  </div>
                </div>
                <div className={`text-sm font-medium px-3 py-1 rounded-full ${player.is_ready ? 'bg-green-100 text-green-600' : 'bg-yellow-100 text-yellow-600'}`}>
                  {player.is_ready ? 'Ready' : 'Waiting'}
                </div>
              </div>
            ))}
          </div>
        </div>

      </main>
    </div>
  )
}
