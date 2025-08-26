/**
 * Miso API Chat 연동 서비스 (서버 전용)
 * 
 * Miso API 가이드에 따른 채팅 API 연동 함수들
 * 보안상 서버 측에서만 실행되어야 함
 */

export interface ChatMessage {
  text: string
  isUser: boolean
  timestamp: Date
  id?: string
}

export interface MisoChatRequest {
  inputs?: Record<string, any>
  query: string
  mode: 'streaming' | 'blocking'
  conversation_id?: string
  user: string
  files?: Array<{
    type: 'image'
    transfer_method: 'remote_url' | 'local_file'
    url?: string
    upload_file_id?: string
  }>
  auto_gen_name?: boolean
}

export interface MisoChatResponse {
  conversation_id: string
  message_id: string
  answer: string
  created_at: string
}

export interface MisoStreamEvent {
  event: 'agent_message' | 'agent_thought' | 'message_replace'
  answer?: string
  conversation_id?: string
  message_id?: string
  thought?: string
  observation?: string
  tool?: string
  tool_input?: any
}

/**
 * Miso API 환경변수 설정 (서버 전용)
 */
const MISO_API_ENDPOINT = process.env.MISO_API_ENDPOINT || ''
const MISO_API_KEY = process.env.MISO_API_KEY || ''

/**
 * Miso API 채팅 스트리밍 요청 (서버 전용)
 * @param query 사용자 질문
 * @param conversationId 대화 ID (선택)
 * @param userId 사용자 ID
 */
export async function* sendMisoChatStream(
  query: string,
  conversationId?: string,
  userId: string = 'user-001'
): AsyncGenerator<MisoStreamEvent, void, unknown> {
  // 서버 환경에서만 실행 가능
  if (typeof window !== 'undefined') {
    throw new Error('이 함수는 서버에서만 실행할 수 있습니다.')
  }
  
  if (!MISO_API_ENDPOINT || !MISO_API_KEY) {
    console.error('MISO_API_ENDPOINT:', MISO_API_ENDPOINT)
    console.error('MISO_API_KEY:', MISO_API_KEY ? '[설정됨]' : '[누락]')
    throw new Error('Miso API 설정이 필요합니다. 환경변수를 확인해주세요.')
  }

  const requestBody: MisoChatRequest = {
    inputs: {},
    query,
    mode: 'streaming',
    conversation_id: conversationId || '',
    user: userId,
    auto_gen_name: true
  }

  try {
    const response = await fetch(`${MISO_API_ENDPOINT}/chat`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${MISO_API_KEY}`,
        'Content-Type': 'application/json',
        'Accept': 'text/event-stream',
        'Cache-Control': 'no-cache',
      },
      body: JSON.stringify(requestBody),
      cache: 'no-store',
    })

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`)
    }

    const reader = response.body?.getReader()
    if (!reader) {
      throw new Error('응답 스트림을 읽을 수 없습니다.')
    }

    const decoder = new TextDecoder()
    let buffer = ''

    while (true) {
      const { done, value } = await reader.read()
      
      if (done) {
        break
      }

      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() || ''

      for (const line of lines) {
        if (line.trim() === '') continue
        
        // SSE 형식: "data: {json}"
        if (line.startsWith('data: ')) {
          try {
            const data = line.slice(6) // "data: " 제거
            if (data === '[DONE]') {
              return
            }
            
            const eventData: MisoStreamEvent = JSON.parse(data)
            yield eventData
          } catch (error) {
            console.error('스트림 데이터 파싱 오류:', error, line)
          }
        }
      }
    }
  } catch (error) {
    console.error('Miso API 호출 오류:', error)
    throw error
  }
}

/**
 * Miso API 채팅 요청 (블로킹 모드, 서버 전용)
 * @param query 사용자 질문
 * @param conversationId 대화 ID (선택)
 * @param userId 사용자 ID
 */
export async function sendMisoChat(
  query: string,
  conversationId?: string,
  userId: string = 'user-001'
): Promise<MisoChatResponse> {
  // 서버 환경에서만 실행 가능
  if (typeof window !== 'undefined') {
    throw new Error('이 함수는 서버에서만 실행할 수 있습니다.')
  }
  
  if (!MISO_API_ENDPOINT || !MISO_API_KEY) {
    console.error('MISO_API_ENDPOINT:', MISO_API_ENDPOINT)
    console.error('MISO_API_KEY:', MISO_API_KEY ? '[설정됨]' : '[누락]')
    throw new Error('Miso API 설정이 필요합니다. 환경변수를 확인해주세요.')
  }

  const requestBody: MisoChatRequest = {
    inputs: {},
    query,
    mode: 'blocking',
    conversation_id: conversationId || '',
    user: userId,
    auto_gen_name: true
  }

  try {
    const response = await fetch(`${MISO_API_ENDPOINT}/chat`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${MISO_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody)
    })

    if (!response.ok) {
      const errorData = await response.text()
      throw new Error(`HTTP error! status: ${response.status}, message: ${errorData}`)
    }

    const data: MisoChatResponse = await response.json()
    return data
  } catch (error) {
    console.error('Miso API 호출 오류:', error)
    throw error
  }
}

/**
 * 대화 목록 가져오기 (서버 전용)
 * @param userId 사용자 ID
 * @param limit 조회할 대화 수
 */
export async function getMisoConversations(
  userId: string = 'user-001',
  limit: number = 20
) {
  if (typeof window !== 'undefined') {
    throw new Error('이 함수는 서버에서만 실행할 수 있습니다.')
  }
  
  if (!MISO_API_ENDPOINT || !MISO_API_KEY) {
    throw new Error('Miso API 설정이 필요합니다.')
  }

  try {
    const response = await fetch(
      `${MISO_API_ENDPOINT}/conversations?user=${userId}&limit=${limit}`,
      {
        headers: {
          'Authorization': `Bearer ${MISO_API_KEY}`,
        },
      }
    )

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`)
    }

    return await response.json()
  } catch (error) {
    console.error('대화 목록 조회 오류:', error)
    throw error
  }
}

/**
 * 대화 삭제 (서버 전용)
 * @param conversationId 삭제할 대화 ID
 * @param userId 사용자 ID
 */
export async function deleteMisoConversation(
  conversationId: string,
  userId: string = 'user-001'
) {
  if (typeof window !== 'undefined') {
    throw new Error('이 함수는 서버에서만 실행할 수 있습니다.')
  }
  
  if (!MISO_API_ENDPOINT || !MISO_API_KEY) {
    throw new Error('Miso API 설정이 필요합니다.')
  }

  try {
    const response = await fetch(
      `${MISO_API_ENDPOINT}/conversations/${conversationId}`,
      {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${MISO_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ user: userId }),
      }
    )

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`)
    }

    return await response.json()
  } catch (error) {
    console.error('대화 삭제 오류:', error)
    throw error
  }
}

/**
 * 파일 업로드 (이미지, 서버 전용)
 * @param file 업로드할 파일
 * @param userId 사용자 ID
 */
export async function uploadMisoFile(
  file: File,
  userId: string = 'user-001'
) {
  if (typeof window !== 'undefined') {
    throw new Error('이 함수는 서버에서만 실행할 수 있습니다.')
  }
  
  if (!MISO_API_ENDPOINT || !MISO_API_KEY) {
    throw new Error('Miso API 설정이 필요합니다.')
  }

  try {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('user', userId)

    const response = await fetch(`${MISO_API_ENDPOINT}/files/upload`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${MISO_API_KEY}`,
      },
      body: formData,
    })

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`)
    }

    return await response.json()
  } catch (error) {
    console.error('파일 업로드 오류:', error)
    throw error
  }
}

/**
 * 유틸리티: SSE 응답을 ReadableStream으로 변환
 */
export function createSSEStream(
  query: string,
  conversationId?: string,
  userId?: string
): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder()
  
  return new ReadableStream({
    async start(controller) {
      try {
        for await (const event of sendMisoChatStream(query, conversationId, userId)) {
          const data = `data: ${JSON.stringify(event)}\n\n`
          controller.enqueue(encoder.encode(data))
        }
        controller.enqueue(encoder.encode('data: [DONE]\n\n'))
        controller.close()
      } catch (error) {
        console.error('SSE 스트림 오류:', error)
        controller.error(error)
      }
    }
  })
}
