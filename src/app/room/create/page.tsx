'use client'

import { useState } from 'react'

export default function CreateRoomPage() {
  const [step, setStep] = useState(1) // 1: 選擇模式, 2: 房間設定, 3: 個人關鍵詞
  const [gameMode, setGameMode] = useState('')
  const [roomData, setRoomData] = useState({
    name: '',
    maxPlayers: 6,
    isPrivate: false
  })
  const [keywords, setKeywords] = useState(['', '', ''])
  const [isLoading, setIsLoading] = useState(false)

  const gameModes = [
    {
      id: 'friend',
      emoji: '😄',
      title: '朋友模式',
      subtitle: 'Friend Mode',
      description: '搞笑合作破冰，適合多人聚會',
      features: ['多人合作任務', '搞笑互動', '破冰遊戲', '2-10人'],
      color: 'from-blue-100 to-blue-50 border-blue-200'
    },
    {
      id: 'couple',
      emoji: '❤️',
      title: '情侶模式',
      subtitle: 'Couple Mode',
      description: '深化情感，測試默契',
      features: ['默契測試', '情感深化', '雙人任務', '2人專用'],
      color: 'from-pink-100 to-pink-50 border-pink-200'
    },
    {
      id: 'flirt',
      emoji: '💕',
      title: '曖昧模式',
      subtitle: 'Flirt Mode',
      description: '安全升溫，循序漸進',
      features: ['逐步升溫', '安全界線', '曖昧互動', '2-4人'],
      color: 'from-purple-100 to-purple-50 border-purple-200'
    },
    {
      id: 'adult',
      emoji: '🔥',
      title: '成人模式',
      subtitle: '18+ Adult Mode',
      description: '僅限成年玩家，探索慾望',
      features: ['18+限定', '私密互動', '慾望探索', '2-6人'],
      color: 'from-red-100 to-red-50 border-red-200'
    }
  ]

  const handleModeSelect = (modeId: string) => {
    setGameMode(modeId)
    setStep(2)
  }

  const handleRoomDataChange = (field: string, value: any) => {
    setRoomData(prev => ({
      ...prev,
      [field]: value
    }))
  }

  const handleKeywordChange = (index: number, value: string) => {
    const newKeywords = [...keywords]
    newKeywords[index] = value
    setKeywords(newKeywords)
  }

  const handleCreateRoom = async () => {
    setIsLoading(true)
    
    const roomConfig = {
      mode: gameMode,
      ...roomData,
      hostKeywords: keywords.filter(k => k.trim() !== '')
    }
    
    try {
      const response = await fetch('/api/rooms/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(roomConfig)
      })

      if (!response.ok) throw new Error('創建房間失敗')

      const data = await response.json()
      console.log('創建房間回應:', data)
      
      if (data.success && data.roomId) {
        window.location.href = `/room/${data.roomId}`
      } else {
        throw new Error(data.error || '創建房間失敗')
      }
    } catch (error: any) {
      console.error('創建房間錯誤:', error)
      alert(error.message || '創建房間失敗，請稍後再試')
    } finally {
      setIsLoading(false)
    }
  }

  const canProceed = () => {
    if (step === 2) {
      return roomData.name.trim().length >= 3
    }
    if (step === 3) {
      return keywords.filter(k => k.trim() !== '').length >= 3
    }
    return false
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-red-50">
      {/* 頂部導航 */}
      <nav className="px-4 py-6 border-b border-gray-200 bg-white/80 backdrop-blur-sm">
        <div className="flex justify-between items-center">
          <button
            onClick={() => step === 1 ? window.history.back() : setStep(step - 1)}
            className="flex items-center text-orange-600 hover:text-orange-700 transition-colors"
          >
            <span className="mr-2">←</span>
            <span>{step === 1 ? '返回控制台' : '上一步'}</span>
          </button>
          
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-br from-orange-400 to-red-400 rounded-lg flex items-center justify-center">
              <span className="text-sm font-bold text-white">108</span>
            </div>
            <span className="font-semibold text-gray-800">建立房間</span>
          </div>
        </div>
      </nav>

      {/* 進度指示器 */}
      <div className="px-4 py-4">
        <div className="flex items-center justify-center">
          {[1, 2, 3].map((stepNum) => (
            <div key={stepNum} className="flex items-center">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                stepNum <= step 
                  ? 'bg-orange-500 text-white' 
                  : 'bg-gray-200 text-gray-500'
              }`}>
                {stepNum}
              </div>
              {stepNum < 3 && (
                <div className={`w-12 h-1 mx-2 ${
                  stepNum < step ? 'bg-orange-500' : 'bg-gray-200'
                }`} />
              )}
            </div>
          ))}
        </div>
        <div className="text-center mt-2">
          <p className="text-sm text-gray-600">
            {step === 1 && '選擇遊戲模式'}
            {step === 2 && '房間設定'}
            {step === 3 && '個人關鍵詞'}
          </p>
        </div>
      </div>

      <main className="px-4 pb-8">
        {step === 1 && (
          /* 步驟1: 選擇遊戲模式 */
          <div className="max-w-2xl mx-auto">
            <div className="text-center mb-8">
              <h1 className="text-2xl font-bold text-gray-800 mb-2">
                選擇遊戲模式
              </h1>
              <p className="text-gray-600">
                根據你的聚會類型選擇適合的模式
              </p>
            </div>

            <div className="space-y-4">
              {gameModes.map((mode) => (
                <button
                  key={mode.id}
                  onClick={() => handleModeSelect(mode.id)}
                  className={`w-full bg-gradient-to-r ${mode.color} border-2 rounded-xl p-6 text-left hover:shadow-lg transition-all duration-300`}
                >
                  <div className="flex items-start gap-4">
                    <div className="text-4xl">{mode.emoji}</div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="text-lg font-bold text-gray-800">
                          {mode.title}
                        </h3>
                        <span className="text-xs text-gray-500 font-medium">
                          {mode.subtitle}
                        </span>
                      </div>
                      <p className="text-gray-600 mb-3">{mode.description}</p>
                      <div className="flex flex-wrap gap-2">
                        {mode.features.map((feature, index) => (
                          <span
                            key={index}
                            className="px-2 py-1 bg-white/70 rounded-lg text-xs text-gray-700 font-medium"
                          >
                            {feature}
                          </span>
                        ))}
                      </div>
                    </div>
                    <span className="text-gray-400 text-xl">→</span>
                  </div>
                </button>
              ))}
            </div>

            {/* 模式說明 */}
            <div className="mt-8 bg-white rounded-xl border border-gray-100 p-6">
              <h4 className="font-semibold text-gray-800 mb-3">💡 模式說明</h4>
              <ul className="space-y-2 text-sm text-gray-600">
                <li>• <strong>朋友模式</strong>：適合聚會破冰，多人合作任務</li>
                <li>• <strong>情侶模式</strong>：專為情侶設計，增進感情</li>
                <li>• <strong>曖昧模式</strong>：適合曖昧關係，逐步升溫</li>
                <li>• <strong>成人模式</strong>：18+限定，探索更深層互動</li>
              </ul>
            </div>
          </div>
        )}

        {step === 2 && (
          /* 步驟2: 房間設定 */
          <div className="max-w-md mx-auto">
            <div className="text-center mb-8">
              <h1 className="text-2xl font-bold text-gray-800 mb-2">
                房間設定
              </h1>
              <p className="text-gray-600">
                設定你的 {gameModes.find(m => m.id === gameMode)?.title} 房間
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-gray-100 p-6 space-y-6">
              {/* 房間名稱 */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  房間名稱
                </label>
                <input
                  type="text"
                  value={roomData.name}
                  onChange={(e) => handleRoomDataChange('name', e.target.value)}
                  placeholder="輸入房間名稱"
                  maxLength={30}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-orange-500 focus:ring-2 focus:ring-orange-200 outline-none transition-all duration-200"
                />
                <p className="text-xs text-gray-500 mt-1">
                  {roomData.name.length}/30 字符
                </p>
              </div>

              {/* 最大玩家數 */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  最大玩家數
                </label>
                <div className="flex gap-2">
                  {[2, 4, 6, 8, 10].map((num) => (
                    <button
                      key={num}
                      onClick={() => handleRoomDataChange('maxPlayers', num)}
                      className={`flex-1 py-3 rounded-xl border-2 transition-all duration-200 ${
                        roomData.maxPlayers === num
                          ? 'border-orange-500 bg-orange-50 text-orange-600'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      {num}人
                    </button>
                  ))}
                </div>
              </div>

              {/* 房間隱私 */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-3">
                  房間隱私
                </label>
                <div className="space-y-3">
                  <label className="flex items-center cursor-pointer">
                    <input
                      type="radio"
                      name="privacy"
                      checked={!roomData.isPrivate}
                      onChange={() => handleRoomDataChange('isPrivate', false)}
                      className="mr-3"
                    />
                    <div>
                      <div className="font-medium text-gray-800">公開房間</div>
                      <div className="text-sm text-gray-600">其他玩家可以搜尋並加入</div>
                    </div>
                  </label>
                  
                  <label className="flex items-center cursor-pointer">
                    <input
                      type="radio"
                      name="privacy"
                      checked={roomData.isPrivate}
                      onChange={() => handleRoomDataChange('isPrivate', true)}
                      className="mr-3"
                    />
                    <div>
                      <div className="font-medium text-gray-800">私人房間</div>
                      <div className="text-sm text-gray-600">僅限邀請連結加入</div>
                    </div>
                  </label>
                </div>
              </div>

              {/* 下一步按鈕 */}
              <button
                onClick={() => setStep(3)}
                disabled={!canProceed()}
                className="w-full bg-gradient-to-r from-orange-500 to-red-500 text-white font-semibold py-3 px-6 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                下一步：設定個人關鍵詞
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          /* 步驟3: 個人關鍵詞 */
          <div className="max-w-md mx-auto">
            <div className="text-center mb-8">
              <h1 className="text-2xl font-bold text-gray-800 mb-2">
                輸入個人關鍵詞
              </h1>
              <p className="text-gray-600">
                AI 將根據這些關鍵詞生成專屬卡牌
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-gray-100 p-6 space-y-6">
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
                <h4 className="font-semibold text-blue-800 mb-2">💡 關鍵詞建議</h4>
                <p className="text-sm text-blue-700">
                  輸入3個描述你個性的詞語，例如：「幽默」、「內向」、「愛笑」。
                  AI會根據所有玩家的關鍵詞生成108張個人化卡牌。
                </p>
              </div>

              {/* 關鍵詞輸入 */}
              <div className="space-y-4">
                {keywords.map((keyword, index) => (
                  <div key={index}>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      關鍵詞 {index + 1}
                    </label>
                    <input
                      type="text"
                      value={keyword}
                      onChange={(e) => handleKeywordChange(index, e.target.value)}
                      placeholder={`例如：${['幽默', '內向', '愛笑'][index]}`}
                      maxLength={10}
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-orange-500 focus:ring-2 focus:ring-orange-200 outline-none transition-all duration-200"
                    />
                  </div>
                ))}
              </div>

              {/* 關鍵詞範例 */}
              <div>
                <h4 className="font-semibold text-gray-800 mb-3">📝 範例關鍵詞</h4>
                <div className="flex flex-wrap gap-2">
                  {['外向', '幽默', '內向', '細心', '愛笑', '好奇', '創意', '冒險', '溫柔', '直率', '樂觀', '謹慎'].map((example) => (
                    <button
                      key={example}
                      onClick={() => {
                        const emptyIndex = keywords.findIndex(k => k.trim() === '')
                        if (emptyIndex !== -1) {
                          handleKeywordChange(emptyIndex, example)
                        }
                      }}
                      className="px-3 py-1 bg-gray-100 hover:bg-orange-100 rounded-lg text-sm text-gray-700 hover:text-orange-600 transition-colors"
                    >
                      {example}
                    </button>
                  ))}
                </div>
              </div>

              {/* 創建房間按鈕 */}
              <button
                onClick={handleCreateRoom}
                disabled={!canProceed() || isLoading}
                className="w-full bg-gradient-to-r from-orange-500 to-red-500 text-white font-semibold py-4 px-6 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoading ? (
                  <div className="flex items-center justify-center">
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                    生成卡牌中...
                  </div>
                ) : (
                  '🎯 創建房間並生成卡牌'
                )}
              </button>

              {isLoading && (
                <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4">
                  <p className="text-sm text-yellow-800">
                    ⚡ AI正在根據你的關鍵詞生成108張專屬卡牌，請稍候...
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
