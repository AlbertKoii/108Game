import { NextRequest, NextResponse } from 'next/server'

export async function GET() {
  return NextResponse.json({
    message: '破冰108招 API 運行中',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    endpoints: {
      '/api/auth/register': 'POST - 使用者註冊',
      '/api/auth/login': 'POST - 使用者登入',
      '/api/auth/verify': 'POST - 信箱驗證',
      '/api/rooms': 'GET - 取得房間列表, POST - 建立房間',
      '/api/rooms/[id]': 'GET - 取得房間詳情',
      '/api/cards/generate': 'POST - AI生成卡牌',
      '/api/players': 'POST - 玩家加入房間'
    }
  })
}

export async function POST(request: NextRequest) {
  return NextResponse.json({
    error: '此端點不支援 POST 請求'
  }, { status: 405 })
}
