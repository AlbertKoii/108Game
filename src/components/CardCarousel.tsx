import React, { useRef, useState, useEffect } from 'react';

type Card = { id: string; text: string; type?: 'action' | 'invite' | 'narrative'; level?: number };

interface Props {
  cards: Card[];
  onSend: (card: Card) => void;
  mode?: 'friend' | 'couple' | 'flirt' | 'adult';
  locked?: boolean; // 已送出鎖定
  onForfeit?: () => void; // 放棄觸發懲罰
}

export default function CardCarousel({ cards, onSend, mode = 'friend', locked = false, onForfeit }: Props) {
  const [index, setIndex] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const startX = useRef<number | null>(null);
  const currentX = useRef<number | null>(null);
  const startY = useRef<number | null>(null);
  const currentY = useRef<number | null>(null);

  useEffect(() => {
    setIndex(0);
  }, [cards]);

  const handleSend = () => {
    if (locked) return;
    if (!cards[index]) return;
    onSend(cards[index]);
  };

  const next = () => setIndex((i) => Math.min(i + 1, cards.length - 1));
  const prev = () => setIndex((i) => Math.max(i - 1, 0));

  const resetDrag = () => {
    startX.current = null; currentX.current = null; startY.current = null; currentY.current = null; setIsDragging(false);
  };

  const onTouchStart = (e: React.TouchEvent) => {
    startX.current = e.touches[0].clientX;
    startY.current = e.touches[0].clientY;
    setIsDragging(true);
  };
  const onTouchMove = (e: React.TouchEvent) => {
    if (startX.current == null || startY.current == null) return;
    currentX.current = e.touches[0].clientX;
    currentY.current = e.touches[0].clientY;
    const diffX = currentX.current - startX.current;
    const diffY = currentY.current - startY.current;
    // 僅在尚未觸發時判斷
    if (Math.abs(diffY) > 100 && Math.abs(diffY) > Math.abs(diffX)) {
      if (diffY < 0) {
        // 向上滑送出
        handleSend();
      }
      resetDrag();
      return;
    }
    if (Math.abs(diffX) > 80 && Math.abs(diffX) > Math.abs(diffY)) {
      if (diffX > 0) prev(); else next();
      resetDrag();
    }
  };
  const onTouchEnd = () => { resetDrag(); };

  const onMouseDown = (e: React.MouseEvent) => {
    startX.current = e.clientX;
    startY.current = e.clientY;
    setIsDragging(true);
  };
  const onMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || startX.current == null || startY.current == null) return;
    currentX.current = e.clientX;
    currentY.current = e.clientY;
    const diffX = currentX.current - startX.current;
    const diffY = currentY.current - startY.current;
    if (Math.abs(diffY) > 140 && Math.abs(diffY) > Math.abs(diffX)) {
      if (diffY < 0) handleSend();
      resetDrag();
      return;
    }
    if (Math.abs(diffX) > 100 && Math.abs(diffX) > Math.abs(diffY)) {
      if (diffX > 0) prev(); else next();
      resetDrag();
    }
  };
  const onMouseUp = () => { resetDrag(); };

  // 動態 SVG 背景生成（簡易模式圖樣）
  const pattern = React.useMemo(() => {
    const colorSets: Record<string, string[]> = {
      friend: ['#FFB347', '#FFCC33', '#FF8854'],
      couple: ['#FF6B81', '#FF8FA3', '#FFB3C6'],
      flirt: ['#D66BFF', '#E48CFF', '#F2B3FF'],
      adult: ['#FF3D3D', '#BD1E79', '#6E0D6E'],
    };
    const cs = colorSets[mode] || colorSets.friend;
    return encodeURIComponent(`<svg width='400' height='400' xmlns='http://www.w3.org/2000/svg'>
      <defs>
        <linearGradient id='g1' x1='0' y1='0' x2='1' y2='1'>
          <stop offset='0%' stop-color='${cs[0]}'/>
          <stop offset='50%' stop-color='${cs[1]}'/>
          <stop offset='100%' stop-color='${cs[2]}'/>
        </linearGradient>
        <pattern id='p' width='40' height='40' patternUnits='userSpaceOnUse'>
          <circle cx='8' cy='8' r='6' fill='${cs[0]}' fill-opacity='0.15'/>
          <circle cx='32' cy='12' r='5' fill='${cs[1]}' fill-opacity='0.12'/>
          <rect x='18' y='22' width='10' height='10' fill='${cs[2]}' fill-opacity='0.10' rx='2'/>
        </pattern>
      </defs>
      <rect width='400' height='400' fill='url(#g1)'/>
      <rect width='400' height='400' fill='url(#p)'/>
    </svg>`);
  }, [mode]);

  return (
    <div className="w-full h-full min-h-[60vh] flex flex-col items-center justify-center p-4 relative">
      {/* 背景漸層光暈 */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -top-20 -left-10 w-72 h-72 bg-pink-300/30 rounded-full blur-3xl" />
        <div className="absolute -bottom-24 -right-10 w-72 h-72 bg-orange-300/30 rounded-full blur-3xl" />
      </div>
      {/* 卡片計數器 */}
      <div className="text-sm text-gray-600 mb-4">
        {index + 1} / {cards.length}
      </div>

      {/* 卡片容器 */}
      <div 
        className="w-full flex-1 min-h-[360px] sm:min-h-[440px] md:min-h-[520px] flex items-center justify-center relative overflow-hidden touch-pan-y select-none" 
        ref={containerRef}
        onTouchStart={onTouchStart} 
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        onMouseDown={onMouseDown} 
        onMouseMove={onMouseMove} 
        onMouseUp={onMouseUp}
        onMouseLeave={onMouseUp}>
        {cards.map((card, i) => (
          <div
            key={card.id}
            className={`absolute w-full h-full transition-all duration-500 ease-[cubic-bezier(.22,.61,.36,1)] ${
              i === index
                ? 'translate-x-0 scale-100 opacity-100 z-20'
                : i < index
                ? '-translate-x-2 scale-[.92] opacity-0 z-10'
                : 'translate-x-2 scale-[.92] opacity-0 z-10'
            }`}
          >
            <div className="h-full flex items-center justify-center p-4">
                  <div className="relative w-full max-w-[430px] mx-auto h-[78vh] max-h-[760px] sm:h-[76vh] flex flex-col justify-between rounded-[34px] px-7 py-8 shadow-[0_14px_48px_-10px_rgba(0,0,0,0.28)] backdrop-blur-xl border border-white/30 bg-[length:430px_430px] bg-no-repeat"
                   style={{ backgroundImage: `url("data:image/svg+xml,${pattern}")` }}>
                {/* 標籤 & Level */}
                <div className="flex items-center justify-between mb-4">
                  <span className={`text-xs tracking-wide font-semibold px-3 py-1 rounded-full shadow-sm ${
                    card.type === 'action' ? 'bg-orange-100 text-orange-600 border border-orange-200' :
                    card.type === 'invite' ? 'bg-pink-100 text-pink-600 border border-pink-200' :
                    card.type === 'narrative' ? 'bg-purple-100 text-purple-600 border border-purple-200' : 'bg-gray-100 text-gray-600 border border-gray-200'
                  }`}>
                    {card.type ? card.type.toUpperCase() : 'CARD'}
                  </span>
                  {card.level && <span className="text-[11px] text-gray-500">Lv.{card.level}</span>}
                </div>
                {/* 內容 */}
                <div className="flex-1 flex items-center justify-center text-center px-1">
                  <p className="text-[clamp(18px,2.6vw,20px)] leading-relaxed font-medium text-gray-800 whitespace-pre-line">
                    {card.text}
                  </p>
                </div>
                {/* 底部操作 */}
                <div className="mt-6 flex items-center justify-between">
                  <div className="text-[11px] text-gray-500">向左/右滑換卡</div>
                  <div className="flex items-center gap-2">
                    <button
                      disabled={locked}
                      onClick={handleSend}
                      className={`active:scale-95 transition-all px-5 py-2.5 rounded-full text-white text-sm font-semibold shadow-lg ${locked ? 'bg-gray-400 cursor-not-allowed' : 'bg-gradient-to-r from-orange-500 to-pink-500 shadow-orange-500/30 hover:shadow-orange-500/50'}`}
                    >送出</button>
                    {onForfeit && (
                      <button
                        disabled={locked}
                        onClick={() => !locked && onForfeit()}
                        className={`active:scale-95 transition-all px-4 py-2 rounded-full text-sm font-semibold border ${locked ? 'border-gray-300 text-gray-400 cursor-not-allowed' : 'border-gray-700 text-gray-700 hover:bg-gray-800 hover:text-white'}`}
                      >放棄</button>
                    )}
                  </div>
                </div>
                {/* 向上滑提示 */}
                {!locked && <div className="absolute left-1/2 -translate-x-1/2 -bottom-5 text-[10px] text-gray-600 bg-white/70 backdrop-blur-md px-3 py-1 rounded-full border border-white/80 shadow">向上滑動快速送出</div>}
                {locked && <div className="absolute inset-0 rounded-[34px] bg-white/65 backdrop-blur-[2px] flex items-center justify-center text-sm font-semibold text-gray-600">已送出，等待評價...</div>}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* 控制按鈕 */}
      <div className="w-full max-w-md flex items-center justify-between gap-4 mt-6 px-4">
        <button 
          onClick={prev} 
          disabled={index === 0}
          className="btn-secondary text-2xl w-12 h-12 flex items-center justify-center disabled:opacity-30 disabled:cursor-not-allowed">
          ‹
        </button>
        <button 
          onClick={handleSend} 
          className="btn-primary flex-1">
          發送卡片
        </button>
        <button 
          onClick={next} 
          disabled={index === cards.length - 1}
          className="btn-secondary text-2xl w-12 h-12 flex items-center justify-center disabled:opacity-30 disabled:cursor-not-allowed">
          ›
        </button>
      </div>

      {/* 指示點 */}
  <div className="flex gap-2 mt-4">
        {cards.slice(0, 8).map((_, i) => (
          <div 
            key={i} 
            className={`w-2 h-2 rounded-full transition-all duration-300 ${
              i === index ? 'bg-orange-500 w-6' : 'bg-gray-300'
            }`} 
          />
        ))}
        {cards.length > 8 && <span className="text-xs text-gray-400 ml-1">...</span>}
      </div>
  <div className="mt-3 text-[11px] text-gray-400">向上滑送出 / 發送鍵立即送出</div>
    </div>
  );
}
