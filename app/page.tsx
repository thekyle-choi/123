"use client";

import { useState, useEffect, useRef } from "react"
import { Customer, DashboardStats, TopViewType, TopViewInfo } from "@/lib/types"
import { 
  getCustomers,
  getCustomerById, 
  getDailyUsageByCustomerId, 
  getMonthlyUsageByCustomerId,
  getDailyStats,
  getAvailableMonths,
  getAvailableDays,
  TOP_VIEW_INFO_LIST,
  getTopCustomersByType,
  getConsolidatedMonthlyUsage,
  getConsolidatedDailyUsage,
  getCustomerWithDetails,
  getInterviewRecordsByCustomerId,
  getCharacteristicByCustomerId,
  getIssuesByCustomerId
} from "@/lib/data"

// Web Speech API 타입 선언
declare global {
  interface Window {
    SpeechRecognition: any
    webkitSpeechRecognition: any
  }
}

import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  Search,
  ArrowLeft,
  Building2,
  BarChart3,
  FileText,
  Activity,
  TrendingUp,
  Calendar,
  ArrowUpRight,
  CheckCircle,
  AlertTriangle,
  Zap,
  AlertCircle,
  Mic,
  MicOff,
  User,
  CreditCard,
  ClipboardList,
  Droplet,
  ChevronDown,
  ChevronUp,
  TrendingDown,
  Minus,
  Clock,
  CalendarDays,
  Target,
  Info,
  Filter,
  ChevronRight,
  FlameKindling,
  Gauge,
  Flame,
  Trophy,
  Users,
  RotateCcw,
  List,
} from "lucide-react"
import { XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area, BarChart, Bar, LineChart, Line } from "recharts"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select"
import ReactMarkdown from "react-markdown"
import remarkGfm from "remark-gfm"

export default function Dashboard() {
  const [customers, setCustomers] = useState<Customer[]>([])
  const [filteredCustomers, setFilteredCustomers] = useState<Customer[]>([])
  const [topCustomers, setTopCustomers] = useState<Customer[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [loading, setLoading] = useState(true)
  const [currentView, setCurrentView] = useState<"list" | "menu" | "basic" | "usage" | "company" | "records">("list")
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null)
  const [isListening, setIsListening] = useState(false)
  const [recognition, setRecognition] = useState<any>(null)
  const [usageTab, setUsageTab] = useState<"daily" | "monthly" | "yearly">("daily")
  const [dashboardStats, setDashboardStats] = useState<DashboardStats | null>(null)
  
  // 채팅 관련 상태
  const [isChatOpen, setIsChatOpen] = useState(false)
  const [chatMessages, setChatMessages] = useState<Array<{id?: string, text: string, isUser: boolean, timestamp: Date}>>([])
  const [chatInput, setChatInput] = useState("")
  const [isChatListening, setIsChatListening] = useState(false)
  const [chatRecognition, setChatRecognition] = useState<any>(null)
  const [isChatLoading, setIsChatLoading] = useState(false)
  const [conversationId, setConversationId] = useState<string>("")
  // 보고서 모드 상태
  const [reportQuery, setReportQuery] = useState("")
  const [reportContent, setReportContent] = useState("")
  const [isChatComposing, setIsChatComposing] = useState(false)
  const chatInputRef = useRef<HTMLTextAreaElement | null>(null)
  // 모바일 슬라이드-다운 닫기 상태
  const [dragStartY, setDragStartY] = useState<number | null>(null)
  const [dragTranslateY, setDragTranslateY] = useState(0)
  const [isDraggingModal, setIsDraggingModal] = useState(false)
  // 면담 기록 중요도 상태 (id -> importance)
  const [interviewImportance, setInterviewImportance] = useState<Record<string, 'low' | 'medium' | 'high' | 'critical'>>({})
  
  // 기간 선택 관련 상태
  const [periodType, setPeriodType] = useState<'daily' | 'monthly'>('monthly')
  const [selectedMonth, setSelectedMonth] = useState<{year: number, month: number, label: string} | null>(null)
  // 주간 선택 제거됨
  const [selectedDay, setSelectedDay] = useState<{year: number, month: number, day: number, date: string, label: string} | null>(null)
  const [availableMonths, setAvailableMonths] = useState<{year: number, month: number, label: string}[]>([])
  // 주간 목록 제거됨
  const [availableDays, setAvailableDays] = useState<{year: number, month: number, day: number, date: string, label: string}[]>([])
  const [isPeriodDropdownOpen, setIsPeriodDropdownOpen] = useState(false)
  const [yearFilter, setYearFilter] = useState<number | null>(null)
  
  // TOP 10 뷰 타입 관련 상태
  const [currentTopViewType, setCurrentTopViewType] = useState<TopViewType>('monthly-top10')
  const [isTopViewDropdownOpen, setIsTopViewDropdownOpen] = useState(false)
  const chatScrollRef = useRef<HTMLDivElement | null>(null)
  const chatListRef = useRef<HTMLDivElement | null>(null)

  // 데이터 로딩
  useEffect(() => {
    const loadData = async () => {
      try {
        // 전체 고객 데이터 로드
        const allCustomers = getCustomers()
        setCustomers(allCustomers)
        
        // 사용 가능한 기간 데이터 로드
        const months = getAvailableMonths()
        const days = getAvailableDays()
        
        setAvailableMonths(months)
        setAvailableDays(days)
        
        // 기본값 설정 (월별이 기본)
        const defaultMonth = months[0] || { year: 2025, month: 7, label: "2025년 7월" }
        const defaultDay = days[0] || null
        
        setSelectedMonth(defaultMonth)
        setSelectedDay(defaultDay)
        if (months.length > 0) {
          setYearFilter(months[0].year)
        }
        
      } catch (error) {
        console.error("데이터 로딩 실패:", error)
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [])
  
  // TOP 10 뷰 타입이나 기간이 변경될 때 TOP 10 업데이트
  useEffect(() => {
    let nextTop: any[] = []
    if (
      currentTopViewType === 'monthly-top10' ||
      currentTopViewType === 'monthly-jangja-high' ||
      currentTopViewType === 'monthly-jangja-low' ||
      currentTopViewType === 'monthly-shinpyeong-high' ||
      currentTopViewType === 'monthly-shinpyeong-low' ||
      currentTopViewType === 'monthly-overdue'
    ) {
      if (selectedMonth) {
        nextTop = getTopCustomersByType(
          currentTopViewType,
          selectedMonth.year,
          selectedMonth.month,
          undefined,
          undefined,
          10
        )
      }
    }
    setTopCustomers(nextTop)
    // filteredCustomers는 별도 useEffect([searchTerm, customers, topCustomers])에서 갱신됨
  }, [currentTopViewType, selectedMonth])

  // 음성 인식 초기화 (검색용)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
      if (SpeechRecognition) {
        const speechRecognition = new SpeechRecognition()
        speechRecognition.continuous = false
        speechRecognition.interimResults = false
        speechRecognition.lang = 'ko-KR'
        
        speechRecognition.onstart = () => {
          setIsListening(true)
        }
        
        speechRecognition.onresult = (event: any) => {
          const transcript = event.results[0][0].transcript
          setSearchTerm(transcript)
        }
        
        speechRecognition.onend = () => {
          setIsListening(false)
        }
        
        speechRecognition.onerror = () => {
          setIsListening(false)
        }
        
        setRecognition(speechRecognition)
      }
    }
  }, [])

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

  // 검색 필터링
  useEffect(() => {
    if (searchTerm) {
      const filtered = customers.filter(
        (customer) =>
          customer.company_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          customer.customer_code.toLowerCase().includes(searchTerm.toLowerCase()),
      )
      setFilteredCustomers(filtered)
    } else {
      // 검색어가 없으면 TOP 10 표시
      setFilteredCustomers(topCustomers)
    }
  }, [searchTerm, customers, topCustomers])
  
  // 드롭다운 외부 클릭시 닫기
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Element
      const periodDropdown = document.querySelector('[data-dropdown="period-selector"]')
      const topViewDropdown = document.querySelector('[data-dropdown="topview-selector"]')
      
      if (isPeriodDropdownOpen && periodDropdown && !periodDropdown.contains(target)) {
        setIsPeriodDropdownOpen(false)
      }
      
      if (isTopViewDropdownOpen && topViewDropdown && !topViewDropdown.contains(target)) {
        setIsTopViewDropdownOpen(false)
      }
    }
    
    if (isPeriodDropdownOpen || isTopViewDropdownOpen) {
      document.addEventListener('click', handleClickOutside)
    }
    
    return () => {
      document.removeEventListener('click', handleClickOutside)
    }
  }, [isPeriodDropdownOpen, isTopViewDropdownOpen])

  const handleCustomerSelect = (customer: Customer) => {
    setSelectedCustomer(customer)
    setCurrentView("menu")
  }

  const handleBack = () => {
    if (currentView === "basic" || currentView === "usage" || currentView === "company" || currentView === "records") {
      setCurrentView("menu")
    } else if (currentView === "menu") {
      setCurrentView("list")
      setSelectedCustomer(null)
    }
  }

  const handleMenuSelect = (view: "basic" | "usage" | "company" | "records") => {
    setCurrentView(view)
  }

  const startListening = () => {
    if (recognition && !isListening) {
      recognition.start()
    }
  }

  const stopListening = () => {
    if (recognition && isListening) {
      recognition.stop()
    }
  }

  // 채팅 관련 함수들
  const startChatListening = () => {
    if (chatRecognition && !isChatListening) {
      chatRecognition.start()
    }
  }

  const stopChatListening = () => {
    if (chatRecognition && isChatListening) {
      chatRecognition.stop()
    }
  }

  const sendChatMessage = async (preset?: string) => {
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
              // 토큰 누적
              setReportContent(prev => prev + eventData.answer)
            } else if (eventData.event === 'message_replace' && typeof eventData.answer === 'string') {
              // 최종 전체 메시지로 교체
              setReportContent(eventData.answer)
            } // 기타 이벤트(agent_thought 등)는 무시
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
  }

  // 채팅 자동 스크롤: 보고서 스트리밍/변경 시 하단으로 이동
  useEffect(() => {
    const scroller = chatScrollRef.current
    if (!scroller) return
    // 스크롤 하단으로 이동
    scroller.scrollTo({ top: scroller.scrollHeight, behavior: 'smooth' })
  }, [reportContent, isChatLoading])

  const handleChatKeyPress = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (isChatComposing) return
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendChatMessage()
    }
  }

  // 모바일: 아래로 드래그하면 닫기
  const handleModalTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length !== 1) return
    setDragStartY(e.touches[0].clientY)
    setIsDraggingModal(true)
  }

  const handleModalTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (dragStartY == null) return
    const currentY = e.touches[0].clientY
    const delta = currentY - dragStartY
    if (delta > 0) {
      setDragTranslateY(delta)
    }
  }

  const handleModalTouchEnd = () => {
    const CLOSE_THRESHOLD = 140
    if (dragTranslateY > CLOSE_THRESHOLD) {
      setIsChatOpen(false)
    }
    setDragStartY(null)
    setIsDraggingModal(false)
    setDragTranslateY(0)
  }

  const getSteamTypeBadge = (steamType: string) => {
    if (steamType === 'both') {
      return (
        <div className="flex gap-1">
          <Badge className="bg-red-50 text-red-700 border-red-200 hover:bg-red-100">고압</Badge>
          <Badge className="bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100">저압</Badge>
        </div>
      )
    }
    
    return steamType === 'high' ? (
      <Badge className="bg-red-50 text-red-700 border-red-200 hover:bg-red-100">고압</Badge>
    ) : (
      <Badge className="bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100">저압</Badge>
    )
  }

  const getCustomerUsage = (customer: any) => {
    // topCustomers에서 이미 계산된 currentUsage 사용
    if ('currentUsage' in customer) {
      return customer.currentUsage
    }
    
    // 일반 검색 결과의 경우 실시간 계산
    if (periodType === 'monthly' && selectedMonth) {
      return getConsolidatedMonthlyUsage(customer.id, selectedMonth.year, selectedMonth.month)
    // 주간 제거됨
    } else if (periodType === 'daily' && selectedDay) {
      return getConsolidatedDailyUsage(customer.id, selectedDay.date)
    }
    
    return 0
  }
  
  const getCurrentPeriodLabel = () => {
    if (periodType === 'monthly' && selectedMonth) {
      return selectedMonth.label
    // 주간 제거됨
    } else if (periodType === 'daily' && selectedDay) {
      return selectedDay.label
    }
    return '로딩 중...'
  }
  
  const getCurrentTopViewInfo = () => {
    return TOP_VIEW_INFO_LIST.find(view => view.type === currentTopViewType) || TOP_VIEW_INFO_LIST[0]
  }
  
  const getCurrentTopViewLabelMobile = () => {
    const type = currentTopViewType
    const shortMap: { [key in TopViewType]: string } = {
      'monthly-top10': '월 상위 10',
      'monthly-jangja-low': '장자 저압 월간',
      'monthly-jangja-high': '장자 고압 월간',
      'monthly-shinpyeong-low': '신평 저압 월간',
      'monthly-shinpyeong-high': '신평 고압 월간',
      'monthly-overdue': '월별 미납사',
    }
    return shortMap[type] || '상위 10'
  }
  
  const getIconComponent = (iconName: string) => {
    const iconMap: { [key: string]: any } = {
      BarChart3,
      Zap,
      Droplet,
      Calendar,
      TrendingUp,
      Trophy,
      Users
    }
    return iconMap[iconName] || BarChart3
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center px-4">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-2 border-gray-900 border-t-transparent mx-auto mb-4"></div>
          <p className="text-gray-900 text-sm">Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {currentView === "list" ? (
        <>
          {/* 메인 화면 */}
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
            {/* 헤더 */}
            <div className="mb-8 sm:mb-12">
              <div className="mb-6 flex items-center gap-3">
                <img 
                  src="/images/gs-logo.png" 
                  alt="GS포천그린에너지" 
                  className="h-8 w-auto"
                />
                <span className="text-2xl font-semibold text-gray-800">BizHub</span>
              </div>
            </div>

            {/* 검색바 */}
            <div className="mb-8 sm:mb-12">
              <div className="relative">
                <Search className="absolute left-5 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
                <Input
                  placeholder="수용가명, 코드로 검색"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-12 pr-16 h-16 border border-gray-200 rounded-3xl bg-white focus:outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 text-lg placeholder:text-gray-500 toss-shadow-sm"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={isListening ? stopListening : startListening}
                  className={`absolute right-3 top-1/2 transform -translate-y-1/2 w-10 h-10 rounded-full flex items-center justify-center ${
                    isListening 
                      ? 'bg-primary text-white hover:bg-primary/90' 
                      : 'hover:bg-gray-100'
                  }`}
                >
                  {isListening ? (
                    <MicOff className="h-5 w-5" />
                  ) : (
                    <Mic className="h-5 w-5 text-gray-400" />
                  )}
                </Button>
              </div>
              {isListening && (
                <p className="text-sm text-primary mt-2">음성을 듣고 있습니다...</p>
              )}
            </div>

            {/* TOP 10 타이틀 또는 검색 결과 */}
            <div className="mb-6">
              {searchTerm ? (
                <>
                  <h2 className="text-xl font-semibold text-gray-900">검색 결과</h2>
                  <p className="text-sm text-gray-600 mt-1">"{searchTerm}" 검색 결과입니다</p>
                </>
              ) : (
                <>
                  <div className="flex items-center justify-between mb-4">
                      <div 
                        className="relative"
                        data-dropdown="topview-selector"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          onClick={() => setIsTopViewDropdownOpen(!isTopViewDropdownOpen)}
                        className="group inline-flex items-center gap-1 text-xl font-semibold text-gray-900"
                      >
                        <span>{getCurrentTopViewInfo().title}</span>
                        <ChevronDown className={`h-4 w-4 transition-transform ${isTopViewDropdownOpen ? 'rotate-180' : ''}`} />
                        </button>
                      <p className="text-sm text-gray-600 mt-1">{getCurrentPeriodLabel()} 기준</p>
                        
                        {isTopViewDropdownOpen && (
                        <div className="absolute top-full left-0 mt-2 w-80 bg-white border border-gray-200 rounded-xl shadow-xl z-20">
                            <div className="p-2">
                              {TOP_VIEW_INFO_LIST.map((viewInfo) => {
                                return (
                                  <button
                                    key={viewInfo.type}
                                    onClick={() => {
                                      setCurrentTopViewType(viewInfo.type)
                                      setIsTopViewDropdownOpen(false)
                                    }}
                                  className={`w-full flex items-center justify-between gap-3 px-3 py-3 rounded-lg text-left transition-colors ${
                                      currentTopViewType === viewInfo.type
                                        ? 'bg-blue-50 text-blue-700'
                                        : 'hover:bg-gray-50'
                                    }`}
                                  >
                                  <div className="flex-1 min-w-0 pr-2">
                                      <div className={`text-sm font-medium ${
                                        currentTopViewType === viewInfo.type ? 'text-blue-700' : 'text-gray-900'
                                      }`}>
                                        {viewInfo.title}
                                      </div>
                                      <div className={`text-xs mt-0.5 ${
                                        currentTopViewType === viewInfo.type ? 'text-blue-600' : 'text-gray-500'
                                      }`}>
                                        {viewInfo.description}
                                      </div>
                                    </div>
                                  <span className={`h-2.5 w-2.5 rounded-full border ${currentTopViewType === viewInfo.type ? 'bg-blue-600 border-blue-600' : 'border-gray-300'}`}></span>
                                  </button>
                                )
                              })}
                            </div>
                          </div>
                        )}
                    </div>
                    
                    {/* 기간 선택 드롭다운 */}
                    <div 
                      className="relative"
                      data-dropdown="period-selector"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center gap-3">
                      <button
                        onClick={() => setIsPeriodDropdownOpen(!isPeriodDropdownOpen)}
                          className="inline-flex items-center gap-1 text-sm text-gray-700 hover:text-gray-900 hover:underline underline-offset-4"
                      >
                        {getCurrentPeriodLabel()}
                          <ChevronDown className={`h-4 w-4 inline ml-1 transition-transform ${isPeriodDropdownOpen ? 'rotate-180' : ''}`} />
                      </button>
                      </div>
                      
                      {isPeriodDropdownOpen && (
                        <div className="absolute top-full right-0 mt-2 w-56 bg-white rounded-xl shadow-xl z-20 p-1">
                          <div className="max-h-64 overflow-y-auto">
                            {availableMonths.map((month) => (
                              <button
                                key={`${month.year}-${month.month}`}
                                onClick={() => {
                                  setSelectedMonth(month)
                                  setIsPeriodDropdownOpen(false)
                                }}
                                className={`w-full text-left px-3 py-2 rounded-lg text-sm ${
                                  selectedMonth?.year === month.year && selectedMonth?.month === month.month
                                    ? 'bg-blue-50 text-blue-700'
                                    : 'hover:bg-gray-50 text-gray-700'
                                }`}
                              >
                                {month.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* 리스트 */}
            <div className="space-y-3">
              {filteredCustomers.map((customer, index) => {
                const usage = getCustomerUsage(customer)
                return (
                  <div
                    key={customer.id}
                    className="group bg-white rounded-2xl p-5 sm:p-6 hover:toss-shadow-lg cursor-pointer"
                    onClick={() => handleCustomerSelect(customer)}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        {!searchTerm && (
                          <div className="flex-shrink-0 w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                            <span className="text-sm font-semibold text-primary">
                              {index + 1}
                            </span>
                          </div>
                        )}
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="text-lg font-semibold text-gray-900">
                              {customer.company_name}
                            </h3>
                          </div>
                          <div className="flex items-center gap-1">
                            {getSteamTypeBadge(customer.steam_type)}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        {usage > 0 && (
                          <div className="text-right">
                            <div className="flex items-baseline gap-1">
                              <p className="text-xl font-bold text-gray-900">{usage.toFixed(1)}</p>
                              <p className="text-sm text-gray-600">톤</p>
                            </div>
                          </div>
                        )}
                        <ArrowUpRight className="h-5 w-5 text-gray-400 opacity-0 group-hover:opacity-100 group-hover:text-primary" />
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>

            {filteredCustomers.length === 0 && (
              <div className="bg-white rounded-2xl p-12 text-center">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Search className="h-8 w-8 text-gray-400" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">검색 결과가 없습니다</h3>
                <p className="text-sm text-gray-600">다른 검색어로 다시 시도해보세요</p>
              </div>
            )}
          </div>
        </>
      ) : (
        <>
          <main className="bg-gray-50 min-h-screen">
            {/* 간소화된 네비게이션 */}
            <div className="sticky top-0 bg-white/95 backdrop-blur-sm border-b border-gray-200/50 z-10 px-4 py-3">
              <div className="flex items-center justify-between max-w-7xl mx-auto">
                <div className="flex items-center gap-3">
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={handleBack} 
                    className="p-2 hover:bg-gray-100 rounded-xl"
                  >
                    <ArrowLeft className="h-5 w-5 text-gray-700" />
                  </Button>
                  <h1 className="text-lg font-semibold text-gray-900">
                    {currentView === "menu" && selectedCustomer?.company_name}
                    {currentView === "basic" && "기본 정보"}
                    {currentView === "usage" && "사용량 현황"}
                    {currentView === "company" && "기업 정보"}
                    {currentView === "records" && "기록 관리"}
                  </h1>
                </div>
                
                {/* 실시간 표시 제거 */}
              </div>
              
              {currentView === "menu" && selectedCustomer && (
                <div className="flex items-center gap-2 mt-2 px-10">
                  <p className="text-sm text-gray-600">
                    {selectedCustomer.representative_name} · {selectedCustomer.customer_code}
                  </p>
                  {getSteamTypeBadge(selectedCustomer.steam_type)}
                </div>
              )}
            </div>

            <div className="px-4 py-6 max-w-7xl mx-auto">
            {currentView === "menu" && selectedCustomer && (
              <div className="space-y-3 max-w-2xl mx-auto">
                <div
                  className="bg-white rounded-2xl p-6 hover:toss-shadow-lg cursor-pointer group"
                  onClick={() => handleMenuSelect("basic")}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-14 h-14 bg-blue-100 rounded-2xl flex items-center justify-center group-hover:bg-blue-200">
                        <User className="h-7 w-7 text-blue-700" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-gray-900 text-lg mb-1">기본 정보</h3>
                        <p className="text-sm text-gray-600">수용가명, 대표자, 계약 정보</p>
                      </div>
                    </div>
                    <ArrowUpRight className="h-5 w-5 text-gray-400 group-hover:text-primary" />
                  </div>
                </div>

                <div
                  className="bg-white rounded-2xl p-6 hover:toss-shadow-lg cursor-pointer group"
                  onClick={() => handleMenuSelect("usage")}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-14 h-14 bg-teal-100 rounded-2xl flex items-center justify-center group-hover:bg-teal-200">
                        <BarChart3 className="h-7 w-7 text-teal-700" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-gray-900 text-lg mb-1">사용량 현황</h3>
                        <p className="text-sm text-gray-600">일별, 월별 스팀 사용량</p>
                      </div>
                    </div>
                    <ArrowUpRight className="h-5 w-5 text-gray-400 group-hover:text-primary" />
                  </div>
                </div>

                <div
                  className="bg-white rounded-2xl p-6 hover:toss-shadow-lg cursor-pointer group"
                  onClick={() => handleMenuSelect("company")}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-14 h-14 bg-green-100 rounded-2xl flex items-center justify-center group-hover:bg-green-200">
                        <CreditCard className="h-7 w-7 text-green-700" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-gray-900 text-lg mb-1">기업 정보</h3>
                        <p className="text-sm text-gray-600">기업 평가, 주소, 연락처 정보</p>
                      </div>
                    </div>
                    <ArrowUpRight className="h-5 w-5 text-gray-400 group-hover:text-primary" />
                  </div>
                </div>

                <div
                  className="bg-white rounded-2xl p-6 hover:toss-shadow-lg cursor-pointer group"
                  onClick={() => handleMenuSelect("records")}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-14 h-14 bg-purple-100 rounded-2xl flex items-center justify-center group-hover:bg-purple-200">
                        <ClipboardList className="h-7 w-7 text-purple-700" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-gray-900 text-lg mb-1">기록 관리</h3>
                        <p className="text-sm text-gray-600">면담 기록, 수용가 특성, 최근 이슈</p>
                      </div>
                    </div>
                    <ArrowUpRight className="h-5 w-5 text-gray-400 group-hover:text-primary" />
                  </div>
                </div>
              </div>
            )}

            {currentView === "basic" && selectedCustomer && (
              <div className="space-y-3 max-w-4xl mx-auto">
                <div className="bg-white rounded-2xl p-5 sm:p-6">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                      <User className="h-5 w-5 text-primary" />
                    </div>
                    <h2 className="text-xl font-semibold text-gray-900">기본 정보</h2>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    <div>
                      <p className="text-sm text-gray-600 mb-1">수용가명</p>
                      <p className="text-lg font-semibold text-gray-900">{selectedCustomer.company_name}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600 mb-1">고객코드</p>
                      <p className="text-base font-mono text-gray-900">{selectedCustomer.customer_code}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600 mb-1">대표자</p>
                      <p className="text-lg text-gray-900">{selectedCustomer.representative_name}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600 mb-1">사업자등록번호</p>
                      <p className="text-base font-mono text-gray-900">{selectedCustomer.business_number}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600 mb-1">계약일</p>
                      <p className="text-base text-gray-900">{new Date(selectedCustomer.contract_date).toLocaleDateString('ko-KR')}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600 mb-1">전화번호</p>
                      <p className="text-base text-gray-900">{selectedCustomer.phone_number || '-'}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600 mb-1">이메일</p>
                      <p className="text-base text-gray-900">{selectedCustomer.email || '-'}</p>
                    </div>
                    <div className="sm:col-span-2 lg:col-span-3">
                      <p className="text-sm text-gray-600 mb-1">주소</p>
                      <p className="text-base text-gray-900">{selectedCustomer.address}</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {currentView === "usage" && selectedCustomer && (
              <div className="space-y-3 max-w-6xl mx-auto">
                {(() => {
                  // 데이터 로딩 - consolidated ID 처리
                  const customerIds = selectedCustomer.id.includes(',') ? selectedCustomer.id.split(',') : [selectedCustomer.id]
                  
                  // 모든 ID에서 데이터를 가져와서 합산
                  const getAllDailyUsage = () => {
                    let allUsage: any[] = []
                    customerIds.forEach(id => {
                      const usage = getDailyUsageByCustomerId(id, '2025-08-01', '2025-08-31')
                      allUsage = allUsage.concat(usage)
                    })
                    
                    // 날짜별로 그룹화하고 합산
                    const groupedUsage = new Map()
                    allUsage.forEach(item => {
                      const existing = groupedUsage.get(item.usage_date)
                      if (existing) {
                        groupedUsage.set(item.usage_date, { ...existing, usage_amount: existing.usage_amount + item.usage_amount })
                      } else {
                        groupedUsage.set(item.usage_date, { ...item })
                      }
                    })
                    
                    return Array.from(groupedUsage.values()).sort((a, b) => new Date(a.usage_date).getTime() - new Date(b.usage_date).getTime())
                  }
                  
                  // 주간 집계 제거됨
                  
                  const getAllMonthlyUsage = () => {
                    let allUsage: any[] = []
                    customerIds.forEach(id => {
                      const usage = getMonthlyUsageByCustomerId(id)
                      allUsage = allUsage.concat(usage)
                    })
                    
                    // 월별로 그룹화하고 합산
                    const groupedUsage = new Map()
                    allUsage.forEach(item => {
                      const key = `${item.year}-${item.month}`
                      const existing = groupedUsage.get(key)
                      if (existing) {
                        groupedUsage.set(key, { ...existing, usage_amount: existing.usage_amount + item.usage_amount })
                      } else {
                        groupedUsage.set(key, { ...item })
                      }
                    })
                    
                    return Array.from(groupedUsage.values()).sort((a, b) => {
                      const dateA = a.year * 100 + a.month
                      const dateB = b.year * 100 + b.month
                      return dateA - dateB
                    })
                  }

                  const dailyUsage = getAllDailyUsage()
                  // 주간 데이터 제거됨
                  const monthlyUsage = getAllMonthlyUsage()
                  
                  return (
                    <>
                      {/* 사용량 현황 메인 */}
                      <div className="space-y-6">

                        <Tabs defaultValue="daily" className="w-full">
                          {/* 탭 네비게이션 */}
                          <div className="mb-6">
                            <TabsList className="grid w-full grid-cols-2 bg-gray-50 rounded-2xl p-2 h-12">
                              <TabsTrigger 
                                value="daily" 
                                className="data-[state=active]:bg-white data-[state=active]:text-gray-900 data-[state=active]:shadow-sm rounded-xl py-2 px-4 transition-all duration-200 text-gray-600 font-medium hover:text-gray-900"
                              >
                                일간
                              </TabsTrigger>
                              <TabsTrigger 
                                value="monthly" 
                                className="data-[state=active]:bg-white data-[state=active]:text-gray-900 data-[state=active]:shadow-sm rounded-xl py-2 px-4 transition-all duration-200 text-gray-600 font-medium hover:text-gray-900"
                              >
                                월간
                              </TabsTrigger>
                            </TabsList>
                          </div>

                          {/* 일간 탭 */}
                          <TabsContent value="daily" className="space-y-4">
                            {(() => {
                              const selected = selectedDay || availableDays[0]
                              const selectedUsage = selected ? (dailyUsage.find(u => u.usage_date === selected.date)?.usage_amount || 0) : 0
                              const monthLabel = selected ? `${selected.year}년 ${selected.month}월` : ''
                              const totalMonthly = dailyUsage.reduce((sum, u) => sum + u.usage_amount, 0)
                              const averageDaily = dailyUsage.length > 0 ? totalMonthly / dailyUsage.length : 0
                              const maxDailyUsage = dailyUsage.length > 0 ? Math.max(...dailyUsage.map(u => u.usage_amount)) : 0

                              const previousDayUsage = selected && dailyUsage.length > 1 
                                ? dailyUsage[dailyUsage.findIndex(u => u.usage_date === selected.date) - 1]?.usage_amount || 0
                                : 0
                              const dailyChange = previousDayUsage > 0 
                                ? ((selectedUsage - previousDayUsage) / previousDayUsage * 100)
                                : 0

                              return (
                                <>
                                  <div className="mb-3 -mx-1 overflow-x-auto">
                                    <div className="flex gap-2 px-1">
                                      {availableDays.map((d) => (
                                        <button
                                          key={d.date}
                                          onClick={() => setSelectedDay(d)}
                                          className={`whitespace-nowrap px-3 py-1.5 rounded-full text-sm border ${
                                            selected?.date === d.date
                                              ? 'bg-blue-50 text-blue-700 border-blue-200'
                                              : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                                          }`}
                                        >
                                          {d.label}
                                        </button>
                                      ))}
                                    </div>
                                  </div>

                                  <div className="grid grid-cols-2 gap-4 mb-6">
                                    <div className="bg-white rounded-2xl p-5 border border-gray-200">
                                      <div className="flex items-center justify-between mb-2">
                                        <p className="text-sm font-medium text-gray-600">일 사용량</p>
                                        {dailyChange !== 0 && (
                                          <div className={`flex items-center gap-1 text-xs px-2 py-0.5 rounded-full ${dailyChange > 0 ? 'text-red-600 bg-red-50' : 'text-green-600 bg-green-50'}`}>
                                            {dailyChange > 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                                            {Math.abs(dailyChange).toFixed(1)}%
                                          </div>
                                        )}
                                      </div>
                                      <p className="text-xs text-gray-500 mt-1">{selected ? `${selected.month}월 ${selected.day}일 기준` : ''}</p>
                                      <div className="flex items-baseline gap-1">
                                        <p className="text-3xl font-bold text-gray-900">{selectedUsage.toFixed(1)}</p>
                                        <p className="text-lg text-gray-600">톤</p>
                                      </div>
                                    </div>
                                    <div className="bg-white rounded-2xl p-5 border border-gray-200">
                                      <p className="text-sm font-medium text-gray-600 mb-2">일별 평균</p>
                                      <div className="flex items-baseline gap-1">
                                        <p className="text-3xl font-bold text-gray-900">{averageDaily.toFixed(1)}</p>
                                        <p className="text-lg text-gray-600">톤</p>
                                      </div>
                                      <p className="text-xs text-gray-500 mt-1">{monthLabel} 평균</p>
                                    </div>
                                    <div className="bg-white rounded-2xl p-5 border border-gray-200">
                                      <p className="text-sm font-medium text-gray-600 mb-2">최대 사용량</p>
                                      <div className="flex items-baseline gap-1">
                                        <p className="text-3xl font-bold text-gray-900">{maxDailyUsage.toFixed(1)}</p>
                                        <p className="text-lg text-gray-600">톤</p>
                                      </div>
                                      <p className="text-xs text-gray-500 mt-1">{monthLabel} 최고</p>
                                    </div>
                                    <div className="bg-white rounded-2xl p-5 border border-gray-200">
                                      <p className="text-sm font-medium text-gray-600 mb-2">월 누적</p>
                                      <div className="flex items-baseline gap-1">
                                        <p className="text-3xl font-bold text-gray-900">{totalMonthly.toFixed(1)}</p>
                                        <p className="text-lg text-gray-600">톤</p>
                                      </div>
                                      <p className="text-xs text-gray-500 mt-1">총 사용량</p>
                                    </div>
                                  </div>

                                  {dailyUsage.length > 0 ? (
                                    <div className="bg-white rounded-2xl p-5 border border-gray-200">
                                      <h3 className="text-lg font-semibold text-gray-900 mb-3">{monthLabel} 사용량 추이</h3>
                                      <ResponsiveContainer width="100%" height={250}>
                                        <AreaChart 
                                          data={dailyUsage.map(u => ({
                                            날짜: new Date(u.usage_date).getDate(),
                                            사용량: u.usage_amount
                                          }))} 
                                          margin={{ top: 5, right: 5, left: 5, bottom: 5 }}
                                        >
                                          <defs>
                                            <linearGradient id="colorUsage" x1="0" y1="0" x2="0" y2="1">
                                              <stop offset="5%" stopColor="#0891b2" stopOpacity={0.2}/>
                                              <stop offset="95%" stopColor="#0891b2" stopOpacity={0}/>
                                            </linearGradient>
                                          </defs>
                                          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                                          <XAxis dataKey="날짜" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                                          <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                                          <Tooltip contentStyle={{ backgroundColor: 'white', border: '1px solid #e2e8f0', borderRadius: '12px', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)' }} formatter={(value) => [`${value}톤`, '사용량']} labelFormatter={(label) => `${selected?.month}월 ${label}일`} />
                                          <Area type="monotone" dataKey="사용량" stroke="#0891b2" strokeWidth={2} fill="url(#colorUsage)" isAnimationActive={true} animationDuration={600} animationEasing="ease-out" />
                                        </AreaChart>
                                      </ResponsiveContainer>
                                    </div>
                                  ) : (
                                    <div className="bg-white rounded-2xl p-8 text-center border border-gray-200">
                                      <p className="text-gray-500">데이터를 불러올 수 없습니다</p>
                                    </div>
                                  )}

                                  {/* 일간 히스토리 */}
                                  {dailyUsage.length > 0 && (
                                    <div className="bg-white border border-gray-200 rounded-2xl p-6">
                                      <h3 className="text-lg font-semibold text-gray-900 mb-4">일별 사용량 상세</h3>
                                      <div className="space-y-2">
                                        {dailyUsage.map((item, index) => (
                                          <div key={index} className="flex justify-between items-center p-3 bg-gray-50 rounded-xl">
                                            <span className="text-sm font-medium text-gray-700">
                                              {new Date(item.usage_date).getFullYear()}년 {new Date(item.usage_date).getMonth()+1}월 {new Date(item.usage_date).getDate()}일
                                            </span>
                                            <span className="font-semibold text-gray-900">
                                              {item.usage_amount.toFixed(1)}톤
                                            </span>
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  )}
                                </>
                              )
                            })()}
                          </TabsContent>

                          {/* 주간 탭 제거됨 */}

                          {/* 월간 탭 */}
                          <TabsContent value="monthly" className="space-y-4">
                            {(() => {
                              const selMonth = selectedMonth || availableMonths[0]
                              const recentMonths = monthlyUsage.slice(-12)
                              const currentYear = selMonth ? selMonth.year : (recentMonths[recentMonths.length-1]?.year || 2025)
                              const currentYearUsage = monthlyUsage.filter(u => u.year === currentYear)
                              const prevYearUsage = monthlyUsage.filter(u => u.year === currentYear - 1)
                              const avgMonthlyUsage = recentMonths.length > 0 ? recentMonths.reduce((sum, u) => sum + u.usage_amount, 0) / recentMonths.length : 0
                              const maxMonthlyUsage = recentMonths.length > 0 ? Math.max(...recentMonths.map(u => u.usage_amount)) : 0
                              const totalCurrentYear = currentYearUsage.reduce((sum, u) => sum + u.usage_amount, 0)
                              const selectedMonthUsage = selMonth ? (monthlyUsage.find(u => u.year===selMonth.year && u.month===selMonth.month)?.usage_amount || 0) : 0

                              // 전월 대비 계산
                              const monthIndex = recentMonths.findIndex(m => m.year === selMonth?.year && m.month === selMonth?.month)
                              const previousMonthUsage = monthIndex > 0 ? recentMonths[monthIndex - 1]?.usage_amount || 0 : 0
                              const monthlyChange = previousMonthUsage > 0 
                                ? ((selectedMonthUsage - previousMonthUsage) / previousMonthUsage * 100)
                                : 0

                              return (
                                <>
                                  <div className="mb-3">
                                    <div className="flex gap-2 mb-2">
                                      {Array.from(new Set(availableMonths.map(m => m.year))).sort((a,b)=>b-a).map(y => (
                                        <button
                                          key={y}
                                          onClick={() => setYearFilter(y)}
                                          className={`px-3 py-1.5 rounded-full text-sm border ${
                                            yearFilter === y
                                              ? 'bg-blue-50 text-blue-700 border-blue-200'
                                              : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                                          }`}
                                        >
                                          {y}년
                                        </button>
                                      ))}
                                    </div>
                                    <div className="-mx-1 overflow-x-auto">
                                      <div className="flex gap-2 px-1">
                                        {availableMonths
                                          .filter(m => !yearFilter || m.year === yearFilter)
                                          .sort((a, b) => b.month - a.month)
                                          .map((m) => (
                                            <button
                                              key={`${m.year}-${m.month}`}
                                              onClick={() => setSelectedMonth(m)}
                                              className={`whitespace-nowrap px-3 py-1.5 rounded-full text-sm border ${
                                                selMonth?.year === m.year && selMonth?.month === m.month
                                                  ? 'bg-blue-50 text-blue-700 border-blue-200'
                                                  : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                                              }`}
                                            >
                                              {m.month}월
                                            </button>
                                          ))}
                                      </div>
                                    </div>
                                  </div>

                                  {/* 월간 통계 카드 */}
                                  <div className="grid grid-cols-2 gap-4 mb-8">
                                    <div className="bg-white rounded-2xl p-6 border border-gray-200">
                                      <div className="flex items-center justify-between mb-3">
                                        <p className="text-sm font-medium text-gray-600">월 사용량</p>
                                        {monthlyChange !== 0 && (
                                          <div className={`flex items-center gap-1 text-xs px-2 py-1 rounded-full ${monthlyChange > 0 ? 'text-red-600 bg-red-50' : 'text-green-600 bg-green-50'}`}>
                                            {monthlyChange > 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                                            {Math.abs(monthlyChange).toFixed(1)}%
                                          </div>
                                        )}
                                      </div>
                                      <div className="flex items-baseline gap-1">
                                        <p className="text-3xl font-bold text-gray-900">{selectedMonthUsage.toFixed(1)}</p>
                                        <p className="text-lg text-gray-600">톤</p>
                                      </div>
                                      <p className="text-xs text-gray-500 mt-1">{selMonth?.month}월 기준</p>
                                    </div>
                                    
                                    <div className="bg-white rounded-2xl p-6 border border-gray-200">
                                      <p className="text-sm font-medium text-gray-600 mb-1">월간 평균</p>
                                      <div className="flex items-baseline gap-1">
                                        <p className="text-3xl font-bold text-gray-900">{avgMonthlyUsage.toFixed(1)}</p>
                                        <p className="text-lg text-gray-600">톤</p>
                                      </div>
                                      <p className="text-xs text-gray-500 mt-1">최근 12개월 평균</p>
                                    </div>
                                    
                                    <div className="bg-white rounded-2xl p-6 border border-gray-200">
                                      <p className="text-sm font-medium text-gray-600 mb-1">최대 사용량</p>
                                      <div className="flex items-baseline gap-1">
                                        <p className="text-3xl font-bold text-gray-900">{maxMonthlyUsage.toFixed(1)}</p>
                                        <p className="text-lg text-gray-600">톤</p>
                                      </div>
                                      <p className="text-xs text-gray-500 mt-1">최근 12개월 최고</p>
                                    </div>
                                    
                                    <div className="bg-white rounded-2xl p-6 border border-gray-200">
                                      <p className="text-sm font-medium text-gray-600 mb-3">{currentYear}년 누적</p>
                                      <div className="flex items-baseline gap-1">
                                        <p className="text-3xl font-bold text-gray-900">{totalCurrentYear.toFixed(1)}</p>
                                        <p className="text-lg text-gray-600">톤</p>
                                      </div>
                                      <p className="text-xs text-gray-500 mt-1">연간 총 사용량</p>
                                    </div>
                                  </div>

                                  {/* 월간 차트 */}
                                  {recentMonths.length > 0 && (
                                    <div className="bg-white rounded-2xl p-5 border border-gray-200">
                                      <h3 className="text-lg font-semibold text-gray-900 mb-4">최근 12개월 사용량 추이</h3>
                                      <ResponsiveContainer width="100%" height={250}>
                                        <LineChart 
                                          data={recentMonths.map(u => ({
                                            월: `${u.year % 100}.${u.month.toString().padStart(2, '0')}`,
                                            사용량: u.usage_amount,
                                            isSelected: selMonth?.year === u.year && selMonth?.month === u.month
                                          }))} 
                                          margin={{ top: 5, right: 5, left: 5, bottom: 5 }}
                                        >
                                          <defs>
                                            <linearGradient id="colorMonthlyUsage" x1="0" y1="0" x2="0" y2="1">
                                              <stop offset="5%" stopColor="#0891b2" stopOpacity={0.2}/>
                                              <stop offset="95%" stopColor="#0891b2" stopOpacity={0}/>
                                            </linearGradient>
                                          </defs>
                                          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                                          <XAxis 
                                            dataKey="월" 
                                            tick={{ fontSize: 11, fill: "#64748b" }}
                                            axisLine={false}
                                            tickLine={false}
                                          />
                                          <YAxis 
                                            tick={{ fontSize: 11, fill: "#64748b" }}
                                            axisLine={false}
                                            tickLine={false}
                                          />
                                          <Tooltip
                                            contentStyle={{
                                              backgroundColor: "white",
                                              border: "1px solid #e2e8f0",
                                              borderRadius: "12px",
                                              boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1)",
                                            }}
                                            formatter={(value: any) => [`${value.toFixed(1)}톤`, '사용량']}
                                            labelFormatter={(label) => `20${label.split('.')[0]}년 ${label.split('.')[1]}월`}
                                          />
                                          <Line
                                            type="monotone"
                                            dataKey="사용량"
                                            stroke="#0891b2"
                                            strokeWidth={2}
                                            fill="url(#colorMonthlyUsage)"
                                            isAnimationActive={true}
                                            animationDuration={600}
                                            animationEasing="ease-out"
                                          />
                                        </LineChart>
                                      </ResponsiveContainer>
                                    </div>
                                  )}

                                  {/* 월별 히스토리 */}
                                  {recentMonths.length > 0 && (
                                    <div className="bg-white border border-gray-200 rounded-2xl p-6">
                                      <h3 className="text-lg font-semibold text-gray-900 mb-6">월별 사용량 상세</h3>
                                      <div className="space-y-2">
                                        {recentMonths.map((item, index) => (
                                          <div key={index} className="flex justify-between items-center p-3 bg-gray-50 rounded-xl">
                                            <span className="text-sm font-medium text-gray-700">
                                              {item.year}년 {item.month}월
                                            </span>
                                            <span className="font-semibold text-gray-900">
                                              {item.usage_amount.toFixed(1)}톤
                                            </span>
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  )}
                                </>
                              )
                            })()}
                          </TabsContent>
                        </Tabs>
                      </div>
                    </>
                  )
                })()}
              </div>
            )}

            {currentView === "company" && selectedCustomer && (
              <div className="space-y-6 max-w-6xl mx-auto">
                {/* 기본 기업 정보 */}
                <div className="bg-white rounded-2xl p-5 sm:p-6">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                      <Building2 className="h-5 w-5 text-green-700" />
                    </div>
                    <h2 className="text-xl font-semibold text-gray-900">기업 정보</h2>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div className="p-5 bg-gray-50 rounded-2xl">
                      <p className="text-sm text-gray-600 mb-3">증기 공급 타입</p>
                      <div className="mb-2">
                        {getSteamTypeBadge(selectedCustomer.steam_type)}
                      </div>
                      <p className="text-xs text-gray-500">
                        {selectedCustomer.steam_type === 'high' ? '고압 증기를 사용하는 업체입니다' : '저압 증기를 사용하는 업체입니다'}
                      </p>
                    </div>
                    <div className="p-5 bg-gray-50 rounded-2xl">
                      <p className="text-sm text-gray-600 mb-3">운영 상태</p>
                      <Badge className="bg-green-50 text-green-700 border-green-200 mb-2">
                        {selectedCustomer.status === 'active' ? '운영중' : '중단'}
                      </Badge>
                      <p className="text-xs text-gray-500">
                        정상적으로 운영 중입니다
                      </p>
                    </div>
                  </div>
                  
                  {(() => {
                    const details = getCustomerWithDetails(selectedCustomer.id)
                    const setting = details?.setting
                    if (!setting) return null

                    return (
                      <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="p-5 bg-gray-50 rounded-2xl">
                          <p className="text-sm text-gray-600 mb-2">보증형태</p>
                          <Badge className="bg-blue-50 text-blue-700 border-blue-200">
                            {setting.deposit_type || '미등록'}
                          </Badge>
                        </div>
                        <div className="p-5 bg-gray-50 rounded-2xl">
                          <p className="text-sm text-gray-600 mb-2">보증금</p>
                          <p className="text-base font-semibold text-gray-900">
                            {setting.deposit_amount != null ? setting.deposit_amount.toLocaleString() + '원' : '미등록'}
                          </p>
                        </div>
                        <div className="p-5 bg-gray-50 rounded-2xl">
                          <p className="text-sm text-gray-600 mb-2">열요금 미납여부</p>
                          <Badge className={setting.payment_overdue ? 'bg-red-50 text-red-700 border-red-200' : 'bg-green-50 text-green-700 border-green-200'}>
                            {setting.payment_overdue ? '미납' : '정상'}
                        </Badge>
                      </div>
                        </div>
                    )
                  })()}

                  <div className="mt-6 p-5 bg-gray-50 rounded-2xl">
                    <h4 className="font-semibold text-gray-900 mb-4">사업 정보</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <p className="text-sm text-gray-600 mb-1">업종</p>
                        <p className="text-base text-gray-900">{selectedCustomer.business_type}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600 mb-1">종목</p>
                        <p className="text-base text-gray-900">{selectedCustomer.business_category}</p>
                        </div>
                      <div>
                        <p className="text-sm text-gray-600 mb-1">조업형태</p>
                        <p className="text-base text-gray-900">{selectedCustomer.operation_type}</p>
                        </div>
                      <div>
                        <p className="text-sm text-gray-600 mb-1">조업위치</p>
                        <p className="text-base text-gray-900">{selectedCustomer.operation_location}</p>
                        </div>
                      <div>
                        <p className="text-sm text-gray-600 mb-1">텐터기 수</p>
                        <p className="text-base text-gray-900">{selectedCustomer.tenter_count}</p>
                    </div>
                      <div>
                        <p className="text-sm text-gray-600 mb-1">신용등급</p>
                        <div>
                          <Badge className={(selectedCustomer.credit_rating || '').includes('AAA') || (selectedCustomer.credit_rating || '').includes('AA') ? 'bg-green-50 text-green-700 border-green-200' 
                            : (selectedCustomer.credit_rating || '').includes('A') ? 'bg-blue-50 text-blue-700 border-blue-200' 
                            : (selectedCustomer.credit_rating || '').includes('BBB') ? 'bg-yellow-50 text-yellow-700 border-yellow-200' 
                            : (selectedCustomer.credit_rating || '').includes('BB') ? 'bg-orange-50 text-orange-700 border-orange-200' 
                            : (selectedCustomer.credit_rating || '').includes('B') ? 'bg-red-50 text-red-700 border-red-200' 
                            : 'bg-gray-50 text-gray-700 border-gray-200'}>
                            {selectedCustomer.credit_rating}
                          </Badge>
                        </div>
                        </div>
                        </div>
                        </div>
                    </div>

                {/* 부동산 정보: 현재 데이터 스키마에 없음 - 숨김 */}

                {/* 신용평가 정보: 현재 데이터 스키마에 없음 - 숨김 */}

                {/* 재무비율/비고: 현재 데이터 스키마에 없음 - 숨김 */}
              </div>
            )}

            {currentView === "records" && selectedCustomer && (
              <div className="max-w-6xl mx-auto">
                <Tabs defaultValue="interview" className="w-full">
                  <TabsList className="grid w-full grid-cols-3 bg-gray-50 rounded-2xl p-2 h-12">
                    <TabsTrigger 
                      value="interview" 
                      className="data-[state=active]:bg-white data-[state=active]:shadow-sm rounded-xl font-medium"
                    >
                      <Users className="h-4 w-4 mr-2" />
                      면담 기록
                    </TabsTrigger>
                    <TabsTrigger 
                      value="characteristics" 
                      className="data-[state=active]:bg-white data-[state=active]:shadow-sm rounded-xl font-medium"
                    >
                      <Building2 className="h-4 w-4 mr-2" />
                      수용가 특성
                    </TabsTrigger>
                    <TabsTrigger 
                      value="issues" 
                      className="data-[state=active]:bg-white data-[state=active]:shadow-sm rounded-xl font-medium"
                    >
                      <AlertTriangle className="h-4 w-4 mr-2" />
                      최근 이슈
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="interview" className="mt-6">
                    <div className="bg-white rounded-2xl p-6 border border-gray-200">
                      <div className="space-y-4">
                        {getInterviewRecordsByCustomerId(selectedCustomer.id).map((rec) => (
                          <div key={rec.id} className="bg-gray-50 rounded-xl p-5">
                            <div className="flex items-center justify-between mb-3">
                              <div className="flex items-center gap-3">
                                <h4 className="font-semibold text-gray-900">{rec.title}</h4>
                                {rec.importance === 'critical' && <Badge className="bg-red-50 text-red-700 border-red-200">중요도: 매우 높음</Badge>}
                                {rec.importance === 'high' && <Badge className="bg-orange-50 text-orange-700 border-orange-200">중요도: 높음</Badge>}
                                {rec.importance === 'medium' && <Badge className="bg-yellow-50 text-yellow-700 border-yellow-200">중요도: 보통</Badge>}
                                {rec.importance === 'low' && <Badge className="bg-gray-50 text-gray-700 border-gray-200">중요도: 낮음</Badge>}
                              </div>
                            </div>
                            <div className="mb-2 -mt-2 text-sm text-gray-500">{rec.date.replaceAll('-', '.')}</div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                              <div>
                                <p className="text-sm text-gray-600 mb-1">담당자</p>
                                <p className="text-sm font-medium text-gray-900">{rec.owner_name}</p>
                              </div>
                              <div>
                                <p className="text-sm text-gray-600 mb-1">참석자</p>
                                <p className="text-sm font-medium text-gray-900">{rec.attendees.join(', ')}</p>
                              </div>
                              <div className="md:col-span-2">
                                <p className="text-sm text-gray-600 mb-1">중요도</p>
                                <div className="w-48">
                                  <Select
                                    value={interviewImportance[rec.id] || rec.importance}
                                    onValueChange={(val) => setInterviewImportance((prev) => ({...prev, [rec.id]: val as any}))}
                                  >
                                    <SelectTrigger className="h-9">
                                      <SelectValue placeholder="중요도 선택" />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="low">낮음</SelectItem>
                                      <SelectItem value="medium">보통</SelectItem>
                                      <SelectItem value="high">높음</SelectItem>
                                      <SelectItem value="critical">매우 높음</SelectItem>
                                    </SelectContent>
                                  </Select>
                                </div>
                              </div>
                            </div>
                            <div>
                              <p className="text-sm text-gray-600 mb-2">주요 내용</p>
                              <p className="text-sm text-gray-800 leading-relaxed">
                                {rec.highlights.map((h, idx) => (
                                  <span key={idx}>
                                    • {h}
                                    <br/>
                                  </span>
                                ))}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </TabsContent>

                  <TabsContent value="characteristics" className="mt-6">
                    <div className="bg-white rounded-2xl p-6 border border-gray-200">
                      {(() => {
                        const ch = getCharacteristicByCustomerId(selectedCustomer.id)
                        if (!ch) {
                          return <div className="text-sm text-gray-500">등록된 특성 정보가 없습니다.</div>
                        }
                        return (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-4">
                              <div className="bg-gray-50 rounded-xl p-5">
                                <h4 className="font-semibold text-gray-900 mb-3">운영 패턴</h4>
                                <div className="space-y-3">
                                  <div>
                                    <p className="text-sm text-gray-600 mb-1">운영 시간</p>
                                    <p className="text-sm font-medium text-gray-900">{ch.operation.hours}</p>
                                  </div>
                                  <div>
                                    <p className="text-sm text-gray-600 mb-1">피크 시간대</p>
                                    <p className="text-sm font-medium text-gray-900">{ch.operation.peak_hours}</p>
                                  </div>
                                  <div>
                                    <p className="text-sm text-gray-600 mb-1">휴무일</p>
                                    <p className="text-sm font-medium text-gray-900">{ch.operation.holidays}</p>
                                  </div>
                                </div>
                              </div>
                              
                              <div className="bg-gray-50 rounded-xl p-5">
                                <h4 className="font-semibold text-gray-900 mb-3">업종 특성</h4>
                                <div className="space-y-2">
                                  {ch.business_traits.map((trait, idx) => (
                                    <div key={idx} className="flex items-center gap-2">
                                      <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                                      <p className="text-sm text-gray-800">{trait}</p>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </div>
                            
                            <div className="space-y-4">
                              <div className="bg-gray-50 rounded-xl p-5">
                                <h4 className="font-semibold text-gray-900 mb-3">관리 요점</h4>
                                <div className="space-y-3">
                                  <div>
                                    <p className="text-sm text-gray-600 mb-1">결제 이력</p>
                                    <div className={`flex items-center gap-2`}>
                                      <CheckCircle className={`h-4 w-4 ${ch.management_points.payment_history === 'good' ? 'text-green-500' : ch.management_points.payment_history === 'average' ? 'text-yellow-500' : 'text-red-500'}`} />
                                      <p className={`text-sm font-medium ${ch.management_points.payment_history === 'good' ? 'text-green-800' : ch.management_points.payment_history === 'average' ? 'text-yellow-800' : 'text-red-800'}`}>
                                        {ch.management_points.payment_history === 'good' ? '양호 (정시 결제)' : ch.management_points.payment_history === 'average' ? '보통' : '지연' }
                                      </p>
                                    </div>
                                  </div>
                                  <div>
                                    <p className="text-sm text-gray-600 mb-1">소통 선호도</p>
                                    <p className="text-sm font-medium text-gray-900">{ch.management_points.communication_preference}</p>
                                  </div>
                                  <div>
                                    <p className="text-sm text-gray-600 mb-1">특이사항</p>
                                    <p className="text-sm font-medium text-gray-900">{ch.management_points.special_notes}</p>
                                  </div>
                                </div>
                              </div>
                              
                              <div className="bg-gray-50 rounded-xl p-5">
                                <h4 className="font-semibold text-gray-900 mb-3">서비스 만족도</h4>
                                <div className="space-y-3">
                                  <div className="flex items-center justify-between">
                                    <span className="text-sm text-gray-600">공급 안정성</span>
                                    <div className="flex items-center gap-1">
                                      {[...Array(5)].map((_, i) => (
                                        <div key={i} className={`w-3 h-3 rounded-full ${i < Math.round(ch.satisfaction_scores.supply_stability) ? 'bg-yellow-400' : 'bg-gray-200'}`}></div>
                                      ))}
                                      <span className="text-sm font-medium text-gray-900 ml-2">{ch.satisfaction_scores.supply_stability.toFixed(1)}</span>
                                    </div>
                                  </div>
                                  <div className="flex items-center justify-between">
                                    <span className="text-sm text-gray-600">서비스 품질</span>
                                    <div className="flex items-center gap-1">
                                      {[...Array(5)].map((_, i) => (
                                        <div key={i} className={`w-3 h-3 rounded-full ${i < Math.round(ch.satisfaction_scores.service_quality) ? 'bg-yellow-400' : 'bg-gray-200'}`}></div>
                                      ))}
                                      <span className="text-sm font-medium text-gray-900 ml-2">{ch.satisfaction_scores.service_quality.toFixed(1)}</span>
                                    </div>
                                  </div>
                                  <div className="flex items-center justify-between">
                                    <span className="text-sm text-gray-600">고객 응대</span>
                                    <div className="flex items-center gap-1">
                                      {[...Array(5)].map((_, i) => (
                                        <div key={i} className={`w-3 h-3 rounded-full ${i < Math.round(ch.satisfaction_scores.customer_support) ? 'bg-yellow-400' : 'bg-gray-200'}`}></div>
                                      ))}
                                      <span className="text-sm font-medium text-gray-900 ml-2">{ch.satisfaction_scores.customer_support.toFixed(1)}</span>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        )
                      })()}
                    </div>
                  </TabsContent>

                  <TabsContent value="issues" className="mt-6">
                    <div className="bg-white rounded-2xl p-6 border border-gray-200">
                      <div className="space-y-4">
                        {getIssuesByCustomerId(selectedCustomer.id).map((issue) => (
                          <div key={issue.id} className="bg-gray-50 rounded-xl p-5">
                            <div className="flex items-center justify-between mb-3">
                              <div className="flex items-center gap-3">
                                <h4 className="font-semibold text-gray-900">{issue.title}</h4>
                                {issue.status === 'in_review' && <Badge className="bg-blue-50 text-blue-700 border-blue-200">검토중</Badge>}
                                {issue.status === 'open' && <Badge className="bg-yellow-50 text-yellow-700 border-yellow-200">진행예정</Badge>}
                                {issue.status === 'resolved' && <Badge className="bg-green-50 text-green-700 border-green-200">해결완료</Badge>}
                              </div>
                              <span className="text-sm text-gray-500">{issue.date.replaceAll('-', '.')}</span>
                            </div>
                            <div className="mb-4">
                              <p className="text-sm text-gray-600 mb-2">내용</p>
                              <p className="text-sm text-gray-800 leading-relaxed">{issue.description}</p>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              {issue.owner_name && (
                                <div>
                                  <p className="text-sm text-gray-600 mb-1">담당자</p>
                                  <p className="text-sm font-medium text-gray-900">{issue.owner_name}</p>
                                </div>
                              )}
                              {issue.expected_resolution_date && (
                                <div>
                                  <p className="text-sm text-gray-600 mb-1">예상 해결일</p>
                                  <p className="text-sm font-medium text-gray-900">{issue.expected_resolution_date.replaceAll('-', '.')}</p>
                                </div>
                              )}
                              {issue.resolution && (
                                <div>
                                  <p className="text-sm text-gray-600 mb-1">해결 방법</p>
                                  <p className="text-sm font-medium text-gray-900">{issue.resolution}</p>
                                </div>
                              )}
                              {issue.resolved_date && (
                                <div>
                                  <p className="text-sm text-gray-600 mb-1">해결일</p>
                                  <p className="text-sm font-medium text-gray-900">{issue.resolved_date.replaceAll('-', '.')}</p>
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </TabsContent>
                </Tabs>
              </div>
            )}
            </div>
          </main>
        </>
      )}
      
      {/* 플로팅 채팅 버튼 */}
      <div className="fixed bottom-6 right-6 z-50">
        <button 
          onClick={() => setIsChatOpen(true)}
          className="w-16 h-16 bg-white rounded-full shadow-2xl hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex items-center justify-center group border border-black"
        >
          <img 
            src="/images/chat-icon.png" 
            alt="채팅 문의" 
            className="w-12 h-12 group-hover:scale-110 transition-transform duration-200"
          />
        </button>
        <div className="mt-2 text-[10px] sm:text-xs text-gray-800 text-center select-none">AI 에이전트</div>
      </div>

      {/* 채팅 모달 */}
      {isChatOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-end justify-end md:items-center md:justify-center animate-in fade-in-0 duration-200" onClick={() => setIsChatOpen(false)}>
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
                    onClick={() => {
                      setIsChatOpen(false)
                      // 대화 초기화 (선택사항)
                      // setChatMessages([])
                      // setConversationId("")
                    }}
                    className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                  >
                    <ArrowLeft className="h-5 w-5 text-gray-500" />
                  </button>
                  <div>
                    <h3 className="font-semibold text-gray-900 text-lg">
                      {reportQuery ? reportQuery : '수용가 정보 검색'}
                    </h3>
                    {!reportQuery && (
                      <p className="text-sm text-gray-600">GS포천그린에너지</p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      setChatMessages([])
                      setConversationId("")
                      setReportQuery("")
                      setReportContent("")
                    }}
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
                      onClick={() => sendChatMessage('미납 위험이 높은 수용가 알려줘')}
                      className="px-3 py-1.5 text-sm rounded-full border border-gray-200 bg-white hover:bg-gray-50 text-gray-700"
                    >
                      미납 위험이 높은 수용가 알려줘
                    </button>
                    <button
                      onClick={() => sendChatMessage('장자/신평 권역별 TOP 5 비교해줘')}
                      className="px-3 py-1.5 text-sm rounded-full border border-gray-200 bg-white hover:bg-gray-50 text-gray-700"
                    >
                      장자/신평 권역별 TOP 5 비교해줘
                    </button>
                    <button
                      onClick={() => sendChatMessage('지난 7일 일간 변동을 분석해줘')}
                      className="px-3 py-1.5 text-sm rounded-full border border-gray-200 bg-white hover:bg-gray-50 text-gray-700"
                    >
                      지난 7일 일간 변동 분석해줘
                    </button>
                  </div>
                </div>
              )}
              {/* Query 표시 제거 */}
              <div className="prose prose-sm sm:prose max-w-none transition-all">
                <ReactMarkdown
                  remarkPlugins={[remarkGfm]}
                  components={{
                    table: (props) => (
                      <div className="overflow-x-auto animate-in fade-in-0 duration-200"><table {...props} className="table-auto border-collapse w-full" /></div>
                    ),
                    th: (props) => <th {...props} className="border border-gray-300 bg-gray-50 px-2 py-1 text-left" />,
                    td: (props) => <td {...props} className="border border-gray-200 px-2 py-1 align-top" />,
                    h1: (props) => <h1 {...props} className="mt-6 mb-3 text-2xl font-semibold tracking-tight" />,
                    h2: (props) => <h2 {...props} className="mt-6 mb-2 text-xl font-semibold tracking-tight" />,
                    h3: (props) => <h3 {...props} className="mt-5 mb-2 text-lg font-semibold" />,
                    p: (props) => <p {...props} className="leading-7 text-gray-800" />,
                    blockquote: (props) => (
                      <blockquote {...props} className="border-l-4 border-blue-200 bg-blue-50/40 text-blue-900 px-3 py-2 rounded-r-xl my-3" />
                    ),
                    code: (props) => {
                      const { inline, className, children, ...p } = props as any
                      return inline ? (
                        <code className="bg-gray-100 rounded px-1 py-0.5 text-[0.9em]" {...p}>{children}</code>
                      ) : (
                        <pre className="bg-gray-900 text-gray-100 rounded-lg p-3 overflow-x-auto shadow-inner"><code className={className} {...p}>{children}</code></pre>
                      )
                    },
                    a: (props) => <a {...props} className="text-blue-600 underline underline-offset-4 hover:text-blue-700 transition-colors" target="_blank" rel="noreferrer" />,
                    ul: (props) => <ul {...props} className="list-disc pl-5 space-y-1" />,
                    ol: (props) => <ol {...props} className="list-decimal pl-5 space-y-1" />,
                  }}
                >
                  {reportContent}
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
              </div>
            </div>

            {/* 채팅 입력 영역 */}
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
                  onClick={() => sendChatMessage()}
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
          </div>
        </div>
      )}
    </div>
  )
}