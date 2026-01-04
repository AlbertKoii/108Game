'use client'

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

type GameMode = {
  id: 'friend' | 'couple' | 'flirt' | 'adult';
  emoji: string;
  title: string;
  subtitle: string;
  description: string;
  color: string;
};

const MODES: GameMode[] = [
  { id: 'friend', emoji: '😄', title: '朋友模式', subtitle: 'Friend Mode', description: '搞笑合作破冰，適合多人聚會', color: 'from-blue-400 to-blue-500' },
  { id: 'couple', emoji: '❤️', title: '情侶模式', subtitle: 'Couple Mode', description: '深化情感，測試默契', color: 'from-pink-400 to-pink-500' },
  { id: 'flirt', emoji: '💕', title: '曖昧模式', subtitle: 'Flirt Mode', description: '安全升溫，循序漸進', color: 'from-purple-400 to-purple-500' },
  { id: 'adult', emoji: '🔥', title: '成人模式', subtitle: '18+ Adult Mode', description: '僅限成年玩家，探索慾望', color: 'from-red-400 to-red-500' },
];

export default function SelectModePage() {
  const router = useRouter();
  const [selected, setSelected] = useState<GameMode | null>(null);
  const [creating, setCreating] = useState(false);
  const [playerCount, setPlayerCount] = useState<number>(2);
  const [user , setUser] = useState<any>()
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const userData = localStorage.getItem('108Game_UserData');
      setUser(userData ? JSON.parse(userData) : null);
    }
  }, []);


const createRoom = async (mode: GameMode, maxPlayers: number) => {
    
    if (playerCount > 10 || playerCount < 2) {
      alert('請輸入 2 到 10 之間的數字');
      setPlayerCount(2);
      return
    }

    try {
      setCreating(true);
      // 這裡不需要從 localStorage 拿 userEmail，後端會自己從 Cookie 拿
      const res = await fetch('/api/rooms/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: mode.id,
          name: `${mode.title}房間`,
          maxPlayers: maxPlayers,
          isPrivate: false,
          // 這裡可以選擇不傳，讓後端產生預設值；或是將來擴充讓使用者輸入
          hostKeywords: [], 
          host_name: user?.name || null // 如果 localStorage 有存名字就帶入，沒有就 null
        }),
      });

      const data = await res.json();
      
      // 注意：這裡配合後端回傳的結構 { success: true, roomId: ... }
      if (data?.success && data?.roomId) {
        router.push(`/room/${data.roomId}`);
      } else {
        console.error(data.error);
        alert(data.error || '創建房間失敗');
        setCreating(false);
      }
    } catch (e) {
      console.error(e);
      alert('創建房間失敗，請稍後再試');
      setCreating(false);
      setSelected(null);
    }
  };

const handleInputChange = (e : React.ChangeEvent<HTMLInputElement>) => {
    const value = Number(e.target.value);
    
    // 檢查是否是有效數字，如果是，則更新狀態
    if (!isNaN(value)) {
    setPlayerCount(value);
    }
   };

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-red-50">
      <div className="px-4 py-6 bg-white/80 backdrop-blur-sm border-b border-gray-200">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <button onClick={() => router.back()} className="flex items-center text-orange-600 hover:text-orange-700 transition-colors">
            <span className="mr-2">←</span>
            <span>返回</span>
          </button>
          <h1 className="text-xl font-bold text-gray-800">選擇遊戲模式</h1>
          <div className="w-16" />
        </div>
      </div>Upstash Redis

      <div className="px-4 py-6">
        <div className="max-w-md mx-auto bg-orange-50 border border-orange-200 rounded-xl p-4 text-center">
          <p className="text-sm text-orange-700">👆 點擊下方卡片選擇遊戲模式</p>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 pb-10">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {MODES.map((m) => (
            <button
              key={m.id}
              onClick={() => setSelected(m)}
              className={`text-left bg-gradient-to-br ${m.color} rounded-2xl shadow-xl p-6 text-white min-h-[220px] hover:shadow-2xl transition-all active:scale-95`}
            >
                <div className="flex flex-col items-start gap-2">
                <div className="text-5xl mb-2">{m.emoji}</div>
                <div>
                  <div className="text-xl font-bold">{m.title}</div>
                  <div className="text-sm opacity-90 mb-1">{m.subtitle}</div>
                  <div className="text-sm opacity-85">{m.description}</div>
                </div>
                </div>
              <div className="mt-5 text-center">
                <span className="inline-block bg-white/30 rounded-xl py-2 px-4 font-semibold">選擇此模式</span>
              </div>
            </button>
          ))}
        </div>
      </div>

      {selected && !creating && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <div className="text-center mb-4">
              <div className="text-6xl mb-2">{selected.emoji}</div>
              <div className="text-2xl font-bold mb-1">{selected.title}</div>
              <div className="text-sm text-gray-600 mb-4">{selected.description}</div>
            </div>

            <div className="mb-6">
              <label htmlFor="player-count" className="block text-sm font-medium text-gray-700 text-center mb-3">
                遊玩人數: <span className="font-bold text-orange-600">{playerCount}</span> 人
              </label>
              <input
                id="player-count"
                // type="range"
                type="number"
                min="2"
                max="10"
                value={playerCount}
                onChange={handleInputChange}
                className="w-full text-center h-10 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-orange-500 font-bold"
              />
            </div>

            <div className="flex gap-3">
              <button onClick={() => setSelected(null)} className="flex-1 py-3 px-4 border-2 border-gray-300 rounded-xl text-gray-700 font-semibold hover:bg-gray-50">
                返回選擇
              </button>
              <button onClick={() => createRoom(selected, playerCount)} className="flex-1 py-3 px-4 bg-gradient-to-r from-orange-500 to-red-500 text-white font-semibold rounded-xl shadow-lg">
                確認進入
              </button>
            </div>
          </div>
        </div>
      )}

      {creating && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center">
          <div className="bg-white rounded-2xl p-8 text-center">
            <div className="w-16 h-16 border-4 border-orange-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-gray-700 font-medium">正在創建遊戲房間...</p>
          </div>
        </div>
      )}
    </div>
  );
}
