import React from 'react'

type GameMode = {
	id: string;
	emoji: string;
	title: string;
	subtitle: string;
	description: string;
	features: string[];
	color: string;
}

export default function ModeSelector({ onSelect }: { onSelect: (mode: GameMode) => void }) {
	const modes: GameMode[] = [
		{
			id: 'friend',
			emoji: '😄',
			title: '朋友模式',
			subtitle: 'Friend',
			description: '搞笑合作破冰，多人現場互動',
			features: ['多人互動', '輕鬆節奏', '動作與敘事混合', '適合聚會'],
			color: 'from-blue-100 to-blue-50'
		},
		{
			id: 'couple',
			emoji: '❤️',
			title: '情侶模式',
			subtitle: 'Couple',
			description: '深化情感測試默契，促進實體互動',
			features: ['感情加溫', '安全親密提問', '雙人協作', '提升互相理解'],
			color: 'from-pink-100 to-pink-50'
		}
	]

	return (
		<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
			{modes.map(mode => (
				<button
					key={mode.id}
					onClick={() => onSelect(mode)}
					className={`group relative text-left p-5 rounded-2xl bg-gradient-to-br ${mode.color} border-2 border-gray-200 shadow hover:shadow-lg transition-all`}
				>
					<div className="flex items-center gap-4">
						<div className="text-4xl">{mode.emoji}</div>
						<div className="flex-1">
							<h3 className="font-bold text-gray-800 text-lg mb-0.5">{mode.title}</h3>
							<p className="text-xs text-gray-500 mb-2">{mode.subtitle}</p>
							<p className="text-sm text-gray-600 mb-3 line-clamp-2">{mode.description}</p>
							<div className="flex flex-wrap gap-1">
								{mode.features.slice(0,3).map((f,i)=>(
									<span key={i} className="px-2 py-0.5 bg-white/70 backdrop-blur rounded text-xs text-gray-700 border border-gray-200">{f}</span>
								))}
							</div>
						</div>
						<div className="absolute right-4 top-4 text-xs text-orange-600 font-semibold opacity-0 group-hover:opacity-100 transition-all">點擊選擇</div>
					</div>
				</button>
			))}
		</div>
	)
}
