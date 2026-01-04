'use client'

import { useRouter } from 'next/navigation';
import React, { useState } from 'react';
import dynamic from 'next/dynamic';

const ModeSelector = dynamic(() => import('@/components/ModeSelector'), { ssr: false });
const ConfirmModal = dynamic(() => import('@/components/ConfirmModal'), { ssr: false });

type GameMode = {
  id: string;
  emoji: string;
  title: string;
  subtitle: string;
  description: string;
  features: string[];
  color: string;
};

export default function HomePage() {
  const router = useRouter();
  const [selectedMode, setSelectedMode] = useState<GameMode | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  const handleModeSelect = (mode: GameMode) => {
    setSelectedMode(mode);
  };

  const handleConfirm = async () => {
    if (!selectedMode) return;
    
    setIsCreating(true);
    
    try {
      // 創建房間
      const response = await fetch('/api/rooms/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: selectedMode.id,
          name: `${selectedMode.title}房間`,
          maxPlayers: 10,
          isPrivate: false,
          hostKeywords: []
        })
      });

      const data = await response.json();
      
      if (data.success && data.roomId) {
        // 導向等待室
        router.push(`/room/${data.roomId}`);
      } else {
        alert('創建房間失敗');
        setIsCreating(false);
      }
    } catch (error) {
      console.error('創建房間錯誤:', error);
      alert('創建房間失敗，請稍後再試');
      setIsCreating(false);
    }
  };

  const handleCancel = () => {
    setSelectedMode(null);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-red-50 relative">
      {/* 頂部導航 */}
      <nav className="px-4 py-6 bg-white/80 backdrop-blur-sm border-b border-gray-200">
        <div className="flex justify-between items-center max-w-6xl mx-auto">
          <div className="text-2xl font-bold text-orange-600">破冰108招</div>
          <div className="flex gap-3">
            <button 
              onClick={() => router.push('/login')}
              className="bg-white text-orange-600 border-2 border-orange-500 font-semibold py-2 px-4 rounded-xl text-sm hover:bg-orange-50 transition-all">
              登入
            </button>
            <button 
              onClick={() => router.push('/register')}
              className="bg-gradient-to-r from-orange-500 to-red-500 text-white font-semibold py-2 px-4 rounded-xl text-sm hover:shadow-lg transition-all">
              註冊
            </button>
          </div>
        </div>
      </nav>

      {/* 主要內容 */}
      <main className="px-4 pb-8 max-w-6xl mx-auto">
        {/* Hero Section */}
        <div className="text-center py-12">
          <div className="mb-8">
            <div className="w-24 h-24 mx-auto mb-6 bg-gradient-to-br from-orange-400 to-red-400 rounded-3xl flex items-center justify-center shadow-2xl">
              <span className="text-4xl font-bold text-white">108</span>
            </div>
            <h1 className="text-5xl font-bold text-orange-600 mb-4">破冰108招</h1>
            <p className="text-xl text-gray-600 mb-2">AI驅動的實體聚會破冰應用</p>
            <p className="text-base text-gray-500">笑著破冰、玩著認識、輕鬆連結</p>
          </div>

          {/* CTA 按鈕 */}
          <div className="space-y-4 mb-12">
            <button 
              onClick={() => router.push('/login')}
              className="bg-gradient-to-r from-orange-500 to-red-500 text-white font-semibold py-4 px-12 rounded-2xl shadow-xl hover:shadow-2xl transform hover:scale-105 transition-all text-lg">
              🎯 登入後開始遊戲
            </button>
            
            <p className="text-sm text-gray-500">
              還沒有帳號？ 
              <button 
                onClick={() => router.push('/register')}
                className="text-orange-600 hover:text-orange-700 font-medium ml-1 underline">
                立即註冊
              </button>
            </p>
          </div>
        </div>

        {/* 遊戲模式介紹 */}
        <div className="mb-12">
          <h2 className="text-3xl font-bold text-center mb-8 text-orange-600">
            四種遊戲模式
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
            <div className="bg-gradient-to-br from-blue-100 to-blue-50 border-2 border-blue-200 rounded-2xl shadow-lg p-4 text-center">
              <div className="text-3xl mb-2">😄</div>
              <h3 className="font-bold text-gray-800 mb-1">朋友模式</h3>
              <p className="text-xs text-gray-500 font-medium mb-2">Friend</p>
              <p className="text-sm text-gray-600">搞笑合作破冰，多人現場互動</p>
            </div>

            <div className="bg-gradient-to-br from-pink-100 to-pink-50 border-2 border-pink-200 rounded-2xl shadow-lg p-4 text-center">
              <div className="text-3xl mb-2">❤️</div>
              <h3 className="font-bold text-gray-800 mb-1">情侶模式</h3>
              <p className="text-xs text-gray-500 font-medium mb-2">Couple</p>
              <p className="text-sm text-gray-600">深化情感測試默契，促進實體互動</p>
            </div>

            <div className="bg-gradient-to-br from-purple-100 to-purple-50 border-2 border-purple-200 rounded-2xl shadow-lg p-4 text-center">
              <div className="text-3xl mb-2">💕</div>
              <h3 className="font-bold text-gray-800 mb-1">曖昧模式</h3>
              <p className="text-xs text-gray-500 font-medium mb-2">Flirt</p>
              <p className="text-sm text-gray-600">安全升溫循序心動，逐步加深關係</p>
            </div>

            <div className="bg-gradient-to-br from-red-100 to-red-50 border-2 border-red-200 rounded-2xl shadow-lg p-4 text-center">
              <div className="text-3xl mb-2">🔥</div>
              <h3 className="font-bold text-gray-800 mb-1">成人模式</h3>
              <p className="text-xs text-gray-500 font-medium mb-2">18+</p>
              <p className="text-sm text-gray-600">僅限成年玩家，探索心理與情慾</p>
            </div>
          </div>
        </div>
      </main>

      {/* 底部資訊 */}
      <footer className="text-center py-6 px-4 border-t border-gray-200 bg-white">
        <p className="text-sm text-gray-500 mb-2">
          破冰108招 © 2024 - 讓社交更有趣
        </p>
        <p className="text-xs text-gray-400">
          支援 2-10 人同時遊戲 • PWA 離線可用
        </p>
      </footer>
    </div>
  )
}
