import { NextResponse } from 'next/server'
import { aiManager } from '@/lib/ai-services'

export async function GET() {
  return NextResponse.json({
    ok: true,
    time: new Date().toISOString(),
    aiServices: aiManager.getServiceStatus(),
    version: 'v1'
  })
}
