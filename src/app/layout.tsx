import './globals.css'

export const metadata = {
  title: '破冰108招',
  description: 'AI驅動的多人桌遊破冰應用，讓社交更有趣！',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="zh-TW">
      <body className="min-h-screen bg-neutral-50 text-gray-900">
  <div className="app-shell w-full max-w-[430px] min-h-[932px] mx-auto flex flex-col bg-gradient-to-b from-white to-orange-50" style={{paddingTop:'env(safe-area-inset-top)', paddingBottom:'env(safe-area-inset-bottom)'}}>
          {/* 主內容（滾動區） */}
          <main className="flex-1 w-full overflow-y-auto overscroll-contain">
            {children}
          </main>
          {/* 預留底部安全區（像 App 的 Tab 空間） */}
          <div className="h-[18px] sm:h-5" />
        </div>
      </body>
    </html>
  )
}
