'use client'

import { useState } from 'react'

export default function DashboardPage({ params }: { params: { username: string } }) {
  const [user] = useState({
    username: params.username,
    email: 'user@example.com',
    gamesPlayed: 12,
    cardsGenerated: 432,
    joinDate: '2024-01-15'
  })

  const [recentRooms] = useState([
    {
      id: 'room_1',
      name: '朋友聚會破冰',
      mode: '朋友模式',
      players: 6,
      status: 'ended',
      lastPlayed: '2024-11-05'
    },
    {
      id: 'room_2', 
      name: '情侶約會夜',
      mode: '情侶模式',
      players: 2,
      status: 'ended',
      lastPlayed: '2024-11-03'
    }
  ])

  const handleLogout = () => {
    // TODO: 實作登出邏輯
    alert('登出功能即將完成！')
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-red-50">
      {/* 頂部導航 */}
      <nav className="px-4 py-6 border-b border-gray-200 bg-white/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-orange-400 to-red-400 rounded-xl flex items-center justify-center">
              <span className="text-lg font-bold text-white">108</span>
            </div>
            <div>
              <h1 className="font-bold text-gray-800">破冰108招</h1>
              <p className="text-sm text-gray-600">@{user.username}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="text-sm text-gray-500 hover:text-gray-700 transition-colors"
          >
            登出
          </button>
        </div>
      </nav>

      <main className="px-4 py-6">
        {/* 歡迎區域 */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-800 mb-2">
            歡迎回來，{user.username}！
          </h2>
          <p className="text-gray-600">
            準備開始新的破冰遊戲了嗎？
          </p>
        </div>

        {/* 統計卡片 */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 text-center">
            <div className="text-2xl font-bold text-orange-600 mb-1">
              {user.gamesPlayed}
            </div>
            <div className="text-sm text-gray-600">遊戲場次</div>
          </div>
          
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 text-center">
            <div className="text-2xl font-bold text-red-500 mb-1">
              {user.cardsGenerated}
            </div>
            <div className="text-sm text-gray-600">生成卡牌</div>
          </div>
          
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 text-center">
            <div className="text-2xl font-bold text-purple-500 mb-1">
              {new Date().getFullYear() - new Date(user.joinDate).getFullYear() || '< 1'}
            </div>
            <div className="text-sm text-gray-600">加入年數</div>
          </div>
        </div>

        {/* 快速開始 */}
        <div className="mb-8">
          <h3 className="text-xl font-bold text-gray-800 mb-4">快速開始</h3>
          
          <div className="bg-gradient-to-r from-orange-500 to-red-500 rounded-2xl p-6 text-white mb-6">
            <h4 className="text-lg font-bold mb-2">🎯 建立新遊戲</h4>
            <p className="text-orange-100 mb-4 text-sm">
              邀請朋友，選擇模式，開始你的破冰之旅
            </p>
            <button 
              onClick={() => window.location.href = '/room/create'}
              className="bg-white text-orange-600 font-semibold py-3 px-6 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300"
            >
              建立房間
            </button>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <button className="bg-white border-2 border-gray-200 rounded-xl p-4 hover:border-orange-300 hover:bg-orange-50 transition-all duration-200 text-left">
              <div className="text-2xl mb-2">🎲</div>
              <div className="font-semibold text-gray-800 text-sm">隨機加入</div>
              <div className="text-xs text-gray-600">加入其他人的遊戲</div>
            </button>
            
            <button className="bg-white border-2 border-gray-200 rounded-xl p-4 hover:border-orange-300 hover:bg-orange-50 transition-all duration-200 text-left">
              <div className="text-2xl mb-2">📋</div>
              <div className="font-semibold text-gray-800 text-sm">遊戲教學</div>
              <div className="text-xs text-gray-600">了解遊戲規則</div>
            </button>
          </div>
        </div>

        {/* 最近遊戲 */}
        <div className="mb-8">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-xl font-bold text-gray-800">最近遊戲</h3>
            <button className="text-sm text-orange-600 hover:text-orange-700">
              查看全部
            </button>
          </div>

          {recentRooms.length > 0 ? (
            <div className="space-y-3">
              {recentRooms.map((room) => (
                <div key={room.id} className="bg-white rounded-xl border border-gray-100 p-4">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <h4 className="font-semibold text-gray-800">{room.name}</h4>
                      <p className="text-sm text-gray-600">
                        {room.mode} • {room.players} 位玩家
                      </p>
                    </div>
                    <span className={`px-2 py-1 rounded-lg text-xs font-medium ${
                      room.status === 'ended' 
                        ? 'bg-gray-100 text-gray-600' 
                        : 'bg-green-100 text-green-600'
                    }`}>
                      {room.status === 'ended' ? '已結束' : '進行中'}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-gray-500">
                      {room.lastPlayed}
                    </span>
                    <button className="text-sm text-orange-600 hover:text-orange-700 font-medium">
                      查看詳情
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-gray-50 rounded-xl p-8 text-center">
              <div className="text-4xl mb-4">🎯</div>
              <h4 className="font-semibold text-gray-800 mb-2">還沒有遊戲記錄</h4>
              <p className="text-sm text-gray-600 mb-4">
                建立你的第一個房間開始破冰之旅
              </p>
              <button 
                onClick={() => window.location.href = '/room/create'}
                className="bg-orange-500 text-white px-6 py-2 rounded-lg font-medium hover:bg-orange-600 transition-colors"
              >
                立即開始
              </button>
            </div>
          )}
        </div>

        {/* 遊戲模式介紹 */}
        <div className="mb-8">
          <h3 className="text-xl font-bold text-gray-800 mb-4">遊戲模式</h3>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              {
                emoji: "😄",
                title: "朋友模式",
                description: "多人合作，搞笑破冰",
                color: "from-blue-100 to-blue-50 border-blue-200"
              },
              {
                emoji: "❤️",
                title: "情侶模式",
                description: "深化情感，測試默契",
                color: "from-pink-100 to-pink-50 border-pink-200"
              },
              {
                emoji: "💕",
                title: "曖昧模式",
                description: "安全升溫，循序漸進",
                color: "from-purple-100 to-purple-50 border-purple-200"
              },
              {
                emoji: "🔥",
                title: "成人模式",
                description: "18+ 限定，探索慾望",
                color: "from-red-100 to-red-50 border-red-200"
              }
            ].map((mode, index) => (
              <div
                key={mode.title}
                className={`bg-gradient-to-br ${mode.color} border-2 rounded-xl p-4 text-center hover:shadow-md transition-all duration-200 cursor-pointer`}
              >
                <div className="text-3xl mb-2">{mode.emoji}</div>
                <h4 className="font-bold text-gray-800 mb-1">{mode.title}</h4>
                <p className="text-sm text-gray-600">{mode.description}</p>
              </div>
            ))}
          </div>
        </div>

        {/* 個人設定 */}
        <div className="mb-8">
          <h3 className="text-xl font-bold text-gray-800 mb-4">個人設定</h3>
          
          <div className="bg-white rounded-xl border border-gray-100 divide-y divide-gray-100">
            <button className="w-full p-4 text-left hover:bg-gray-50 transition-colors">
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <span className="text-lg mr-3">👤</span>
                  <div>
                    <div className="font-medium text-gray-800">個人資料</div>
                    <div className="text-sm text-gray-600">編輯使用者名稱和個人資訊</div>
                  </div>
                </div>
                <span className="text-gray-400">→</span>
              </div>
            </button>
            
            <button className="w-full p-4 text-left hover:bg-gray-50 transition-colors">
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <span className="text-lg mr-3">🔔</span>
                  <div>
                    <div className="font-medium text-gray-800">通知設定</div>
                    <div className="text-sm text-gray-600">管理遊戲和邀請通知</div>
                  </div>
                </div>
                <span className="text-gray-400">→</span>
              </div>
            </button>
            
            <button className="w-full p-4 text-left hover:bg-gray-50 transition-colors">
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <span className="text-lg mr-3">🛡️</span>
                  <div>
                    <div className="font-medium text-gray-800">隱私設定</div>
                    <div className="text-sm text-gray-600">控制個人資訊的可見性</div>
                  </div>
                </div>
                <span className="text-gray-400">→</span>
              </div>
            </button>
            
            <button className="w-full p-4 text-left hover:bg-gray-50 transition-colors">
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <span className="text-lg mr-3">❓</span>
                  <div>
                    <div className="font-medium text-gray-800">幫助中心</div>
                    <div className="text-sm text-gray-600">常見問題和使用說明</div>
                  </div>
                </div>
                <span className="text-gray-400">→</span>
              </div>
            </button>
          </div>
        </div>
      </main>

      {/* 底部資訊 */}
      <footer className="text-center py-6 px-4 border-t border-gray-200 bg-white">
        <p className="text-sm text-gray-500 mb-2">
          破冰108招 © 2024 - 讓社交更有趣
        </p>
        <p className="text-xs text-gray-400">
          版本 1.0.0 • 
          <span className="text-orange-600 hover:underline cursor-pointer ml-1">
            意見回饋
          </span>
        </p>
      </footer>
    </div>
  )
}
