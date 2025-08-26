"use client";

import React, { useState, useRef, useEffect, useCallback, useMemo } from "react"
import { Button } from "@/components/ui/button"
import { 
  ArrowLeft, 
  MicOff, 
  Mic, 
  ArrowUpRight, 
  RotateCcw 
} from "lucide-react"
import ReactMarkdown from "react-markdown"
import remarkGfm from "remark-gfm"

interface ChatModalProps {
  isOpen: boolean
  onClose: () => void
}

// 채팅 입력 컴포넌트 메모화
const ChatInput = React.memo(({ 
  chatInput, 
  setChatInput, 
  handleChatKeyPress, 
  setIsChatComposing,
  isChatListening,
  startChatListening,
  stopChatListening,
  sendChatMessage,
  isChatLoading,
  chatInputRef
}: {
  chatInput: string
  setChatInput: (value: string) => void
  handleChatKeyPress: (e: React.KeyboardEvent<HTMLTextAreaElement>) => void
  setIsChatComposing: (value: boolean) => void
  isChatListening: boolean
  startChatListening: () => void
  stopChatListening: () => void
  sendChatMessage: () => void
  isChatLoading: boolean
  chatInputRef: React.RefObject<HTMLTextAreaElement>
}) => {
  return (
    <div className="p-4 sm:p-6 border-t border-gray-100">
      <div className="max-w-3xl md:max-w-4xl mx-auto w-full">
        <div className="flex gap-3">
          <button
            type="button"
            onClick={isChatListening ? stopChatListening : startChatListening}
            className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-colors animate-in ${
              isChatListening 
                ? 'bg-blue-500 text-white hover:bg-blue-600' 
                : 'bg-blue-50 text-blue-700 hover:bg-blue-100'
            }`}
          >
            {isChatListening ? (
              <MicOff className="h-5 w-5" />
            ) : (
              <Mic className="h-5 w-5 text-gray-600" />
            )}
          </button>
          <div className="flex-1">
            <textarea
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyDown={handleChatKeyPress}
              onCompositionStart={() => setIsChatComposing(true)}
              onCompositionEnd={() => setIsChatComposing(false)}
              ref={chatInputRef}
              placeholder="메시지를 입력하세요..."
              rows={1}
              className="w-full resize-none border border-gray-200 rounded-2xl px-4 py-3 focus:outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 text-sm placeholder:text-gray-500"
              style={{ minHeight: '48px' }}
            />
          </div>
          <button
            onClick={sendChatMessage}
            disabled={!chatInput.trim() || isChatLoading}
            className="w-12 h-12 bg-blue-500 hover:bg-blue-600 disabled:bg-gray-200 rounded-2xl flex items-center justify-center transition-colors active:scale-95"
          >
            {isChatLoading ? (
              <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
            ) : (
              <ArrowUpRight className="h-5 w-5 text-white" />
            )}
          </button>
        </div>
      </div>
      {isChatListening && (
        <p className="text-sm text-blue-600 mt-2">음성을 듣고 있습니다...</p>
      )}
    </div>
  )
})

// 마크다운 컴포넌트 메모화
const MarkdownContent = React.memo(({ 
  content, 
  isChatLoading 
}: { 
  content: string
  isChatLoading: boolean 
}) => {
  const markdownComponents = useMemo(() => ({
    table: (props: any) => (
      <div className="overflow-x-auto animate-in fade-in-0 duration-200">
        <table {...props} className="table-auto border-collapse w-full" />
      </div>
    ),
    th: (props: any) => <th {...props} className="border border-gray-300 bg-gray-50 px-2 py-1 text-left" />,
    td: (props: any) => <td {...props} className="border border-gray-200 px-2 py-1 align-top" />,
    h1: (props: any) => <h1 {...props} className="mt-6 mb-3 text-2xl font-semibold tracking-tight" />,
    h2: (props: any) => <h2 {...props} className="mt-6 mb-2 text-xl font-semibold tracking-tight" />,
    h3: (props: any) => <h3 {...props} className="mt-5 mb-2 text-lg font-semibold" />,
    p: (props: any) => <p {...props} className="leading-7 text-gray-800" />,
    blockquote: (props: any) => (
      <blockquote {...props} className="border-l-4 border-blue-200 bg-blue-50/40 text-blue-900 px-3 py-2 rounded-r-xl my-3" />
    ),
    code: (props: any) => {
      const { inline, className, children, ...p } = props as any
      return inline ? (
        <code className="bg-gray-100 rounded px-1 py-0.5 text-[0.9em]" {...p}>{children}</code>
      ) : (
        <pre className="bg-gray-900 text-gray-100 rounded-lg p-3 overflow-x-auto shadow-inner">
          <code className={className} {...p}>{children}</code>
        </pre>
      )
    },
    a: (props: any) => <a {...props} className="text-blue-600 underline underline-offset-4 hover:text-blue-700 transition-colors" target="_blank" rel="noreferrer" />,
    ul: (props: any) => <ul {...props} className="list-disc pl-5 space-y-1" />,
    ol: (props: any) => <ol {...props} className="list-decimal pl-5 space-y-1" />,
  }), [])

  return (
    <div className="prose prose-sm sm:prose max-w-none transition-all">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={markdownComponents}
      >
        {content}
      </ReactMarkdown>
      {isChatLoading && (
        <div className="mt-4 text-sm text-gray-500 flex items-center gap-2">
          <span className="inline-flex h-2 w-2 bg-gray-400 rounded-full animate-bounce"></span>
          <span className="inline-flex h-2 w-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></span>
          <span className="inline-flex h-2 w-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></span>
          <span>생성 중...</span>
        </div>
      )}
    </div>
  )
})

export default function ChatModal({ isOpen, onClose }: ChatModalProps) {
  // 채팅 관련 상태
  const [chatInput, setChatInput] = useState("")
  const [isChatListening, setIsChatListening] = useState(false)
  const [chatRecognition, setChatRecognition] = useState<any>(null)
  const [isChatLoading, setIsChatLoading] = useState(false)
  const [conversationId, setConversationId] = useState<string>("")
  const [reportQuery, setReportQuery] = useState("")
  const [reportContent, setReportContent] = useState("")
  const [isChatComposing, setIsChatComposing] = useState(false)
  const chatInputRef = useRef<HTMLTextAreaElement | null>(null)
  const chatScrollRef = useRef<HTMLDivElement | null>(null)

  // 모바일 슬라이드-다운 닫기 상태
  const [dragStartY, setDragStartY] = useState<number | null>(null)
  const [dragTranslateY, setDragTranslateY] = useState(0)
  const [isDraggingModal, setIsDraggingModal] = useState(false)

  // 채팅용 음성 인식 초기화
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
      if (SpeechRecognition) {
        const chatSpeechRecognition = new SpeechRecognition()
        chatSpeechRecognition.continuous = false
        chatSpeechRecognition.interimResults = false
        chatSpeechRecognition.lang = 'ko-KR'
        
        chatSpeechRecognition.onstart = () => {
          setIsChatListening(true)
        }
        
        chatSpeechRecognition.onresult = (event: any) => {
          const transcript = event.results[0][0].transcript
          setChatInput(transcript)
        }
        
        chatSpeechRecognition.onend = () => {
          setIsChatListening(false)
        }
        
        chatSpeechRecognition.onerror = () => {
          setIsChatListening(false)
        }
        
        setChatRecognition(chatSpeechRecognition)
      }
    }
  }, [])

  // 채팅 자동 스크롤: 보고서 스트리밍/변경 시 하단으로 이동
  useEffect(() => {
    const scroller = chatScrollRef.current
    if (!scroller) return
    scroller.scrollTo({ top: scroller.scrollHeight, behavior: 'smooth' })
  }, [reportContent, isChatLoading])

  const startChatListening = useCallback(() => {
    if (chatRecognition && !isChatListening) {
      chatRecognition.start()
    }
  }, [chatRecognition, isChatListening])

  const stopChatListening = useCallback(() => {
    if (chatRecognition && isChatListening) {
      chatRecognition.stop()
    }
  }, [chatRecognition, isChatListening])

  const sendChatMessage = useCallback(async (preset?: string) => {
    const source = preset ?? chatInput
    if (!source.trim() || isChatLoading || isChatComposing) return
    const currentQuery = source.trim()
    setReportQuery(currentQuery)
    setReportContent("")
    setChatInput("")
    if (chatInputRef.current) chatInputRef.current.value = ""
    setIsChatLoading(true)

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: currentQuery, conversationId, userId: 'user-001' }),
      })
      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`)
      const reader = response.body?.getReader()
      if (!reader) throw new Error('응답 스트림을 읽을 수 없습니다.')
      const decoder = new TextDecoder()
      let buffer = ''
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() || ''
        for (const line of lines) {
          if (!line.trim() || !line.startsWith('data: ')) continue
          const data = line.slice(6)
          if (data === '[DONE]') break
          try {
            const eventData = JSON.parse(data)
            if (eventData.conversation_id && !conversationId) setConversationId(eventData.conversation_id)
            if (eventData.event === 'agent_message' && typeof eventData.answer === 'string') {
              setReportContent(prev => prev + eventData.answer)
            } else if (eventData.event === 'message_replace' && typeof eventData.answer === 'string') {
              setReportContent(eventData.answer)
            }
          } catch (e) {
            console.error('스트림 파싱 오류', e)
          }
        }
      }
    } catch (error) {
      console.error('보고서 스트리밍 오류:', error)
      setReportContent(prev => prev + "\n\n> 오류가 발생했습니다. 잠시 후 다시 시도해주세요.")
    } finally {
      setIsChatLoading(false)
    }
  }, [chatInput, isChatLoading, isChatComposing, conversationId])

  const handleChatKeyPress = useCallback((e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (isChatComposing) return
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendChatMessage()
    }
  }, [isChatComposing, sendChatMessage])

  const handleClose = useCallback(() => {
    onClose()
  }, [onClose])

  const handleReset = useCallback(() => {
    setConversationId("")
    setReportQuery("")
    setReportContent("")
    setChatInput("")
  }, [])

  // 모바일: 아래로 드래그하면 닫기
  const handleModalTouchStart = useCallback((e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length !== 1) return
    setDragStartY(e.touches[0].clientY)
    setIsDraggingModal(true)
  }, [])

  const handleModalTouchMove = useCallback((e: React.TouchEvent<HTMLDivElement>) => {
    if (dragStartY == null) return
    const currentY = e.touches[0].clientY
    const delta = currentY - dragStartY
    if (delta > 0) {
      setDragTranslateY(delta)
    }
  }, [dragStartY])

  const handleModalTouchEnd = useCallback(() => {
    const CLOSE_THRESHOLD = 140
    if (dragTranslateY > CLOSE_THRESHOLD) {
      handleClose()
    }
    setDragStartY(null)
    setIsDraggingModal(false)
    setDragTranslateY(0)
  }, [dragTranslateY, handleClose])

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-end justify-end md:items-center md:justify-center animate-in fade-in-0 duration-200" onClick={handleClose}>
      <div
        className="bg-white rounded-tl-3xl rounded-tr-3xl sm:rounded-2xl md:rounded-3xl w-full sm:w-96 md:w-[720px] lg:w-[860px] h-[80vh] sm:h-[600px] md:h-[80vh] sm:m-6 md:m-0 flex flex-col animate-in zoom-in-95 md:zoom-in-90 slide-in-from-bottom-8 duration-300"
        style={{ transform: `translateY(${dragTranslateY}px)` }}
        onClick={(e) => e.stopPropagation()}
        onTouchStart={handleModalTouchStart}
        onTouchMove={handleModalTouchMove}
        onTouchEnd={handleModalTouchEnd}
      >
        {/* 채팅 헤더 */}
        <div className="p-4 sm:p-6 border-b border-gray-100">
          <div className="max-w-3xl md:max-w-4xl mx-auto w-full flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button
                onClick={handleClose}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors"
              >
                <ArrowLeft className="h-5 w-5 text-gray-500" />
              </button>
              <div>
                <h3 className="font-semibold text-gray-900 text-lg">
                  {reportQuery ? reportQuery : '미소 에이전트'}
                </h3>
                {!reportQuery && (
                  <p className="text-sm text-gray-600">GSPOGE FLOW Agent</p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleReset}
                className="p-2 rounded-full hover:bg-gray-100 text-gray-600"
                title="초기화"
              >
                <RotateCcw className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>

        {/* 보고서 영역 */}
        <div ref={chatScrollRef} className="flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="max-w-3xl md:max-w-4xl mx-auto w-full">
            {!reportQuery && reportContent.length === 0 && (
              <div className="py-12 text-center flex flex-col items-center justify-center">
                <div className="flex items-center justify-center mx-auto mb-4">
                  <img src="/images/chat-icon.png" alt="AI" className="h-20 w-20 drop-shadow-md" />
                </div>
                <h4 className="font-semibold text-gray-900 text-xl sm:text-2xl mb-5">무엇이든 물어보세요!</h4>
                <div className="flex flex-wrap gap-2 justify-center">
                  <button
                    onClick={() => sendChatMessage('최근 월간 사용량 요약해줘')}
                    className="px-3 py-1.5 text-sm rounded-full border border-gray-200 bg-white hover:bg-gray-50 text-gray-700"
                  >
                    최근 월간 사용량 요약해줘
                  </button>
                  <button
                    onClick={() => sendChatMessage('미납 위험이 높은 고객 알려줘')}
                    className="px-3 py-1.5 text-sm rounded-full border border-gray-200 bg-white hover:bg-gray-50 text-gray-700"
                  >
                    미납 위험이 높은 고객 알려줘
                  </button>
                  <button
                    onClick={() => sendChatMessage('장자/신평 권역별 TOP 5 비교해줘')}
                    className="px-3 py-1.5 text-sm rounded-full border border-gray-200 bg-white hover:bg-gray-50 text-gray-700"
                  >
                    장자/신평 권역별 TOP 5 비교해줘
                  </button>
                  <button
                    onClick={() => sendChatMessage('정기 점검이 있었던 수용가 있어?')}
                    className="px-3 py-1.5 text-sm rounded-full border border-gray-200 bg-white hover:bg-gray-50 text-gray-700"
                  >
                    정기 점검이 있었던 수용가 있어?
                  </button>
                </div>
              </div>
            )}
            <MarkdownContent content={reportContent} isChatLoading={isChatLoading} />
          </div>
        </div>

        {/* 채팅 입력 영역 */}
        <ChatInput
          chatInput={chatInput}
          setChatInput={setChatInput}
          handleChatKeyPress={handleChatKeyPress}
          setIsChatComposing={setIsChatComposing}
          isChatListening={isChatListening}
          startChatListening={startChatListening}
          stopChatListening={stopChatListening}
          sendChatMessage={sendChatMessage}
          isChatLoading={isChatLoading}
          chatInputRef={chatInputRef}
        />
      </div>
    </div>
  )
}