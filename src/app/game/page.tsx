"use client"

import React, { Suspense, useState } from 'react';
import NextDynamic from 'next/dynamic';
import { useSearchParams } from 'next/navigation';

export const dynamic = 'force-dynamic'

const CardCarousel = NextDynamic(() => import('@/components/CardCarousel'), { ssr: false });

function GameBody() {
  const [sent, setSent] = useState<string | null>(null);
  const [cards, setCards] = useState<Array<{ id: string; text: string; type?: string; level?: number }>>([]);
  const [isHost, setIsHost] = useState(false);
  const [ended, setEnded] = useState(false);
  const [locked, setLocked] = useState(false);
  const [showPenalty, setShowPenalty] = useState<null | { title: string; desc: string }>(null);
  const params = useSearchParams();
  const mode = (params.get('mode') || 'friend') as 'friend' | 'couple' | 'flirt' | 'adult';

  React.useEffect(() => {
    // 紀錄/讀取 roomId，供清理與後續保存使用
    const roomId = params.get('room') || ''
    try { if (roomId) localStorage.setItem('roomId', roomId) } catch {}
    try {
      setIsHost(localStorage.getItem('isHost') === '1');
      const stored = localStorage.getItem('generatedCards');
      if (stored) {
        const parsed = JSON.parse(stored);
        // 兼容不同欄位名稱
        const normalized = (parsed || []).map((c: any, idx: number) => ({
          id: String(c.id ?? idx),
          text: String(c.content ?? c.text ?? ''),
          type: c.type,
          level: c.level,
        }));
        if (normalized.length) {
          setCards(normalized);
          return;
        }
      }
    } catch (e) {
      console.error('讀取 generatedCards 失敗', e);
    }
    // 後備假資料，避免空白畫面
    setCards(Array.from({ length: 8 }).map((_, i) => ({ id: String(i), text: `卡牌內容 #${i + 1}：這是一個破冰問題或任務` })));
  }, []);

  // 當主機離開 /game 頁面時，清除本局卡組
  React.useEffect(() => {
    return () => {
      try {
        const isHostFlag = localStorage.getItem('isHost') === '1'
        if (isHostFlag) {
          localStorage.removeItem('generatedCards')
        }
        // 不強制清除 roomId，交給房間頁處理
      } catch {}
    }
  }, [])

  const handleSend = (card: { id: string; text: string }) => {
    setSent(card.id);
    setLocked(true);
    console.log('sent', card);
  };

  const handleForfeit = () => {
    // 顯示懲罰卡
    const penalties = [
      { title: '懲罰：暗影試煉', desc: '閉眼 10 秒後，用你最酷的聲音念出一段繞口令。' },
      { title: '懲罰：靈魂凝視', desc: '與最近的玩家 15 秒不准笑的對視，輸的人再來一次。' },
      { title: '懲罰：審判之鐘', desc: '模仿死神腳步，繞場一圈後回到座位。' },
    ]
    setShowPenalty(penalties[Math.floor(Math.random() * penalties.length)]);
    setLocked(true);
    setSent('forfeit');
  }

  const completeRatingAndNext = () => {
    // 移除當前卡片，前進到下一張
    setCards(prev => prev.slice(1));
    setLocked(false);
    setSent(null);
    setShowPenalty(null);
    if (cards.length <= 1) setEnded(true);
  }

  const restartGame = async () => {
    try {
      const res = await fetch('/api/cards/generate', { method: 'POST' });
      const data = await res.json();
      if (Array.isArray(data?.cards)) {
        localStorage.setItem('generatedCards', JSON.stringify(data.cards));
        setCards(data.cards.map((c: any, idx: number) => ({ id: String(c.id ?? idx), text: String(c.content ?? c.text ?? ''), type: c.type, level: c.level })));
        setSent(null);
        setEnded(false);
        setLocked(false);
        setShowPenalty(null);
      }
    } catch {}
  }

  const endGame = () => {
    setEnded(true);
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-rose-50 via-orange-50 to-amber-50 flex flex-col">
      {/* 頂部導覽（交友 app 風格） */}
      <div className="px-4 py-3 bg-white/80 backdrop-blur supports-[backdrop-filter]:bg-white/60 border-b sticky top-0 z-10">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-orange-500 to-pink-500 text-white text-xs font-bold flex items-center justify-center">108</div>
            <div>
              <div className="text-sm font-semibold text-gray-800">破冰 108 招</div>
              <div className="text-[11px] text-gray-500">向左/右滑換卡・上滑送出</div>
            </div>
          </div>
          {isHost && (
            <div className="flex items-center gap-2">
              <button onClick={restartGame} className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-100 text-emerald-700">重開</button>
              <button onClick={endGame} className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-100 text-rose-700">結束</button>
            </div>
          )}
        </div>
      </div>

      <div className="flex-1 relative">
        {!ended ? (
          cards.length > 0 ? (
            <CardCarousel mode={mode} locked={locked} cards={cards as any} onSend={handleSend} onForfeit={handleForfeit} />
          ) : (
            <div className="h-full min-h-[60vh] flex items-center justify-center text-gray-500 text-sm">
              尚未載入到任何卡片，請返回等待室重新開始或使用示範卡組。
            </div>
          )
        ) : (
          <div className="min-h-[60vh] flex flex-col items-center justify-center p-6 text-center">
            <div className="text-6xl mb-4">🏁</div>
            <h3 className="text-xl font-bold text-gray-800 mb-2">遊戲已結束</h3>
            <p className="text-gray-600 mb-6 text-sm">感謝參與！可選擇重開一輪或返回等待室。</p>
            <div className="flex gap-3">
              {isHost && <button onClick={restartGame} className="px-4 py-2 rounded-lg bg-emerald-500 text-white text-sm font-semibold">重開一輪</button>}
              <a
                href="/select-mode"
                onClick={() => {
                  try {
                    const isHostFlag = localStorage.getItem('isHost') === '1'
                    if (isHostFlag) localStorage.removeItem('generatedCards')
                  } catch {}
                }}
                className="px-4 py-2 rounded-lg bg-gray-200 text-gray-800 text-sm font-semibold"
              >返回選擇模式</a>
            </div>
          </div>
        )}

        {/* 評分中覆蓋層 + 懲罰卡視覺 */}
        {locked && (
          <div className="absolute inset-0 bg-black/20 backdrop-blur-sm flex items-center justify-center p-6">
            {showPenalty ? (
              <div className="relative w-full max-w-sm rounded-2xl overflow-hidden shadow-2xl">
                <div className="absolute inset-0 bg-gradient-to-b from-black via-zinc-900 to-black opacity-90" />
                <div className="relative p-6 text-center text-zinc-100">
                  <div className="text-5xl mb-3">💀</div>
                  <h4 className="text-xl font-bold mb-2 tracking-wider">{showPenalty.title}</h4>
                  <p className="text-sm text-zinc-300 mb-6">{showPenalty.desc}</p>
                  <button onClick={completeRatingAndNext} className="px-5 py-2.5 rounded-lg bg-zinc-100 text-zinc-900 font-semibold shadow hover:shadow-lg">接受懲罰，繼續</button>
                </div>
                <div className="absolute -top-16 -right-10 w-52 h-52 rounded-full bg-red-600/30 blur-3xl" />
                <div className="absolute -bottom-16 -left-10 w-52 h-52 rounded-full bg-purple-600/30 blur-3xl" />
              </div>
            ) : (
              <div className="bg-white/90 rounded-2xl border border-gray-200 p-6 text-center shadow-xl">
                <div className="w-12 h-12 mx-auto mb-3 rounded-full border-4 border-orange-500 border-t-transparent animate-spin" />
                <div className="font-semibold text-gray-800 mb-1">等待評價中</div>
                <div className="text-sm text-gray-500 mb-4">其他玩家正在投票或給予回饋...</div>
                <button onClick={completeRatingAndNext} className="px-4 py-2 rounded-lg bg-orange-500 text-white text-sm font-semibold">完成評價，下一張</button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 底部操作列（投票/進度 placeholder） */}
  {!ended && (
        <div className="px-4 py-3 bg-white/80 backdrop-blur border-t">
          <div className="max-w-2xl mx-auto flex items-center justify-between">
            <div className="flex items-center gap-2 text-[11px] text-gray-500">
              <span>投票系統</span>
              <span className="w-1 h-1 rounded-full bg-gray-300" />
              <span>計分開發中</span>
            </div>
            <div className="text-sm text-gray-600">
      {sent ? (sent === 'forfeit' ? '已選擇放棄（懲罰進行中）' : `已送出 #${sent}`) : '尚未送出'}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function GamePage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center text-gray-500">載入遊戲中…</div>}>
      <GameBody />
    </Suspense>
  )
}
