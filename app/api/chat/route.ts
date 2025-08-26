import { NextRequest, NextResponse } from 'next/server'
import { sendMisoChatStream, createSSEStream } from '@/lib/miso-chat'

// 스트리밍 강제 및 런타임 지정
export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

/**
 * Miso API 채팅 스트리밍 엔드포인트
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { query, conversationId, userId } = body

    if (!query) {
      return NextResponse.json(
        { error: '메시지가 필요합니다.' },
        { status: 400 }
      )
    }

    // 스트리밍 응답 설정
    const stream = createSSEStream(query, conversationId, userId)

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        // 중간 프록시/서버 버퍼링 방지
        'Cache-Control': 'no-cache, no-transform',
        'Connection': 'keep-alive',
        'X-Accel-Buffering': 'no',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST',
        'Access-Control-Allow-Headers': 'Content-Type',
      },
    })
  } catch (error) {
    console.error('Chat API 오류:', error)
    return NextResponse.json(
      { error: '채팅 요청 처리 중 오류가 발생했습니다.' },
      { status: 500 }
    )
  }
}

/**
 * CORS 프리플라이트 요청 처리
 */
export async function OPTIONS() {
  return new Response(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  })
}
