'use client'

import React, { useState } from 'react';

type GameMode = {
  id: string;
  emoji: string;
  title: string;
  subtitle: string;
  description: string;
  features: string[];
  color: string;
};

export default function ConfirmModal({ 
  mode, 
  onConfirm, 
  onCancel 
}: { 
  mode: GameMode; 
  onConfirm: (maxPlayers: number) => void; 
  onCancel: () => void;
}) {
  const [playerCount, setPlayerCount] = useState(8);

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fadeIn">
      <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-8 transform animate-scaleIn">
        {/* 模式圖示 */}
        <div className="text-center mb-6">
          <div className="text-7xl mb-4">{mode.emoji}</div>
          <h3 className="text-2xl font-bold text-gray-800 mb-2">{mode.title}</h3>
          <p className="text-sm text-gray-600">{mode.description}</p>
        </div>

        {/* 特色列表 */}
        <div className="bg-gray-50 rounded-2xl p-4 mb-6">
          <p className="text-xs text-gray-500 mb-3 text-center">遊戲特色</p>
          <div className="space-y-2">
            {mode.features.map((feature, idx) => (
              <div key={idx} className="flex items-center text-sm text-gray-700">
                <span className="text-orange-500 mr-2">●</span>
                <span>{feature}</span>
              </div>
            ))}
          </div>
        </div>

        {/* 人數選擇 */}
        <div className="mb-6">
          <label htmlFor="player-count" className="block text-sm font-medium text-gray-700 text-center mb-3">
            遊玩人數: <span className="font-bold text-orange-600">{playerCount}</span> 人
          </label>
          <input
            id="player-count"
            type="range"
            min="2"
            max="10"
            value={playerCount}
            onChange={(e) => setPlayerCount(Number(e.target.value))}
            className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-orange-500"
          />
        </div>

        {/* 提示 */}
        <div className="bg-orange-50 border border-orange-200 rounded-xl p-3 mb-6">
          <p className="text-xs text-orange-700 text-center">
            確認後將創建遊戲房間，請讓其他玩家掃描 QR code 加入
          </p>
        </div>

        {/* 按鈕 */}
        <div className="flex gap-3">
          <button
            onClick={onCancel}
            className="flex-1 py-3 px-4 border-2 border-gray-300 rounded-xl text-gray-700 font-semibold hover:bg-gray-50 transition-all">
            返回選擇
          </button>
          <button
            onClick={() => onConfirm(playerCount)}
            className="flex-1 py-3 px-4 bg-gradient-to-r from-orange-500 to-red-500 text-white font-semibold rounded-xl shadow-lg hover:shadow-xl transition-all">
            確認進入
          </button>
        </div>
      </div>
    </div>
  );
}

