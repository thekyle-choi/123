"use client"

import { useState, useEffect } from "react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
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
} from "lucide-react"
import { XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from "recharts"

interface Customer {
  코드: string
  수용가: string
  대표자: string
  사업자등록번호: string
  주소: string
  "임대/자가": string
  토지주: string
  근저당권: string
  채권최고액: string
  기업평가등급: string
  Watch등급: string
  현금흐름등급: string
  자기자본비율_수용가: string
  자기자본비율_산업평균: number
  자기자본비율_결과: string
  부채비율_수용가: string
  부채비율_산업평균: string
  부채비율_결과: string
  순영업자본회전율_수용가: string
  순영업자본회전율_산업평균: string
  순영업자본회전율_결과: string
  유동비율_수용가: string
  유동비율_산업평균: string
  유동비율_결과: string
  총자본순이익율_수용가: string
  총자본순이익율_산업평균: string
  총자본순이익율_결과: string
  금융비용대매출_수용가: string
  금융비용대매출_산업평균: string
  금융비용대매출_결과: string
  매출액증가율_수용가: string
  매출액증가율_산업평균: string
  매출액증가율_결과: string
  총자산증가율_수용가: string
  총자산증가율_산업평균: string
  총자산증가율_결과: string
  총자산회전율_수용가: string
  총자산회전율_산업평균: string
  총자산회전율_결과: string
  매출채권회전율_수용가: string
  매출채권회전율_산업평균: string
  매출채권회전율_결과: string
  비고: string | null
  사용량?: number
}

export default function Dashboard() {
  const [customers, setCustomers] = useState<Customer[]>([])
  const [filteredCustomers, setFilteredCustomers] = useState<Customer[]>([])
  const [topCustomers, setTopCustomers] = useState<Customer[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [loading, setLoading] = useState(true)
  const [currentView, setCurrentView] = useState<"list" | "menu" | "detail" | "supply">("list")
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null)

  const todayStats = {
    totalSupply: 195.5,
    totalUsage: 187.2,
    efficiency: 95.8,
    activeCustomers: 6,
    alerts: 2,
    yesterdaySupply: 182.3,
    yesterdayUsage: 175.8,
  }

  const hourlyData = [
    { hour: "00:00", 공급량: 6.2, 사용량: 5.8 },
    { hour: "01:00", 공급량: 5.8, 사용량: 5.5 },
    { hour: "02:00", 공급량: 5.5, 사용량: 5.2 },
    { hour: "03:00", 공급량: 5.3, 사용량: 5.0 },
    { hour: "04:00", 공급량: 5.1, 사용량: 4.8 },
    { hour: "05:00", 공급량: 5.0, 사용량: 4.7 },
    { hour: "06:00", 공급량: 6.8, 사용량: 6.5 },
    { hour: "07:00", 공급량: 8.5, 사용량: 8.2 },
    { hour: "08:00", 공급량: 10.2, 사용량: 9.8 },
    { hour: "09:00", 공급량: 12.5, 사용량: 12.0 },
    { hour: "10:00", 공급량: 14.8, 사용량: 14.2 },
    { hour: "11:00", 공급량: 16.2, 사용량: 15.5 },
    { hour: "12:00", 공급량: 15.8, 사용량: 15.1 },
    { hour: "13:00", 공급량: 16.5, 사용량: 15.8 },
    { hour: "14:00", 공급량: 17.2, 사용량: 16.5 },
    { hour: "15:00", 공급량: 16.8, 사용량: 16.1 },
    { hour: "16:00", 공급량: 15.5, 사용량: 14.8 },
    { hour: "17:00", 공급량: 13.2, 사용량: 12.6 },
    { hour: "18:00", 공급량: 10.8, 사용량: 10.3 },
    { hour: "19:00", 공급량: 9.2, 사용량: 8.8 },
    { hour: "20:00", 공급량: 8.5, 사용량: 8.1 },
    { hour: "21:00", 공급량: 7.8, 사용량: 7.4 },
    { hour: "22:00", 공급량: 7.2, 사용량: 6.9 },
    { hour: "23:00", 공급량: 6.8, 사용량: 6.5 },
  ]

  const todayTopUsers = [
    { name: "대성화학", usage: 42.5, supply: 44.2, status: "정상", change: "+5.2%" },
    { name: "신한섬유", usage: 38.8, supply: 40.1, status: "정상", change: "+2.1%" },
    { name: "한결산전", usage: 35.2, supply: 36.8, status: "주의", change: "-1.5%" },
    { name: "포천제지", usage: 32.1, supply: 33.5, status: "정상", change: "+3.8%" },
    { name: "그린텍", usage: 28.4, supply: 29.2, status: "정상", change: "+1.2%" },
    { name: "에코플라스틱", usage: 24.8, supply: 25.6, status: "정상", change: "+0.8%" },
  ]

  const alerts = [
    { id: 1, type: "warning", message: "한결산전 - 사용량이 공급량 대비 95% 초과", time: "14:32" },
    { id: 2, type: "info", message: "대성화학 - 오늘 사용량이 전일 대비 5.2% 증가", time: "13:15" },
  ]

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await fetch(
          "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/%E1%84%86%E1%85%A9%E1%86%A8%E1%84%8B%E1%85%A5%E1%86%B8%20%E1%84%83%E1%85%A6%E1%84%8B%E1%85%B5%E1%84%90%E1%85%A5-3A4atuRSYtD8LiSTJOBa5XCUQclQY7.csv",
        )
        const csvText = await response.text()

        const lines = csvText.split("\n")
        const headers = lines[0].split(",")
        const data = lines
          .slice(1)
          .filter((line) => line.trim())
          .map((line) => {
            const values = line.split(",")
            const customer: any = {}
            headers.forEach((header, index) => {
              customer[header.trim()] = values[index]?.trim() || ""
            })
            // 랜덤 사용량 데이터 추가 (20-100 범위)
            customer.사용량 = Math.floor(Math.random() * 80) + 20
            return customer as Customer
          })

        setCustomers(data)
        
        // 사용량 기준 TOP 10 추출
        const sortedByUsage = [...data].sort((a, b) => (b.사용량 || 0) - (a.사용량 || 0))
        setTopCustomers(sortedByUsage.slice(0, 10))
        setFilteredCustomers(sortedByUsage.slice(0, 10))
      } catch (error) {
        console.error("데이터 로딩 실패:", error)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [])

  useEffect(() => {
    if (searchTerm) {
      const filtered = customers.filter(
        (customer) =>
          customer.수용가.toLowerCase().includes(searchTerm.toLowerCase()) ||
          customer.대표자.toLowerCase().includes(searchTerm.toLowerCase()) ||
          customer.코드.toLowerCase().includes(searchTerm.toLowerCase()),
      )
      setFilteredCustomers(filtered)
    } else {
      // 검색어가 없으면 TOP 10 표시
      setFilteredCustomers(topCustomers)
    }
  }, [searchTerm, customers, topCustomers])

  const handleCustomerSelect = (customer: Customer) => {
    setSelectedCustomer(customer)
    setCurrentView("menu")
  }

  const handleBackToList = () => {
    setCurrentView("list")
    setSelectedCustomer(null)
  }

  const handleMenuSelect = (view: "detail" | "supply") => {
    setCurrentView(view)
  }

  const getGradeBadgeColor = (grade: string) => {
    switch (grade) {
      case "AAA":
      case "AA":
      case "A":
        return "bg-green-50 text-green-700 border-green-200"
      case "BBB":
      case "BB":
        return "bg-yellow-50 text-yellow-700 border-yellow-200"
      case "B":
      case "CCC":
        return "bg-red-50 text-red-700 border-red-200"
      default:
        return "bg-gray-50 text-gray-700 border-gray-200"
    }
  }

  const getWatchGradeIcon = (grade: string) => {
    switch (grade) {
      case "정상":
        return <CheckCircle className="h-4 w-4 text-green-500" />
      case "주의":
        return <AlertTriangle className="h-4 w-4 text-yellow-500" />
      case "위험":
        return <AlertTriangle className="h-4 w-4 text-red-500" />
      default:
        return <AlertTriangle className="h-4 w-4 text-gray-500" />
    }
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
    <div className="min-h-screen bg-white">
      {currentView === "list" ? (
        <>
          {/* Medium 스타일 메인 화면 */}
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-16">
            {/* 헤더 */}
            <div className="mb-12 sm:mb-16">
              <h1 className="text-4xl sm:text-5xl font-light text-gray-900 mb-4">수용가 관리</h1>
              <p className="text-lg sm:text-xl text-gray-600 font-light">
                GS포천그린에너지 스팀 공급 시스템
              </p>
            </div>

            {/* 검색바 */}
            <div className="mb-12 sm:mb-16">
              <div className="relative max-w-2xl">
                <Search className="absolute left-0 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
                <Input
                  placeholder="수용가, 대표자, 코드로 검색"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-8 pr-4 h-14 border-0 border-b border-gray-300 rounded-none bg-transparent focus:border-gray-900 transition-all text-lg placeholder:text-gray-400 font-light"
                />
              </div>
            </div>

            {/* TOP 10 타이틀 또는 검색 결과 */}
            <div className="mb-8">
              <h2 className="text-2xl font-light text-gray-900">
                {searchTerm ? "검색 결과" : "사용량 상위 10개 수용가"}
              </h2>
            </div>

            {/* 리스트 */}
            <div className="space-y-1">
              {filteredCustomers.map((customer, index) => (
                <div
                  key={customer.코드}
                  className="group border-b border-gray-100 py-6 hover:bg-gray-50 transition-colors cursor-pointer"
                  onClick={() => handleCustomerSelect(customer)}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex items-center gap-4">
                          {!searchTerm && (
                            <span className="text-3xl font-light text-gray-400 w-10">
                              {(index + 1).toString().padStart(2, '0')}
                            </span>
                          )}
                          <div>
                            <h3 className="text-xl font-normal text-gray-900 mb-1">
                              {customer.수용가}
                            </h3>
                            <p className="text-sm text-gray-500 font-light">
                              {customer.대표자} · {customer.코드}
                            </p>
                          </div>
                        </div>
                        {customer.사용량 && (
                          <div className="text-right">
                            <p className="text-2xl font-light text-gray-900">{customer.사용량}</p>
                            <p className="text-xs text-gray-500 font-light">TON/일</p>
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-6 mt-3">
                        <span className="text-sm text-gray-600 font-light">
                          기업평가 <span className="font-normal text-gray-900">{customer.기업평가등급}</span>
                        </span>
                        <span className="text-sm text-gray-600 font-light">
                          Watch <span className="font-normal text-gray-900">{customer["Watch등급"]}</span>
                        </span>
                        <span className="text-sm text-gray-600 font-light">
                          자기자본비율 <span className="font-normal text-gray-900">{customer["자기자본비율_수용가"]}%</span>
                        </span>
                      </div>
                    </div>
                    <ArrowUpRight className="h-5 w-5 text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity ml-4" />
                  </div>
                </div>
              ))}
            </div>

            {filteredCustomers.length === 0 && (
              <div className="text-center py-16">
                <p className="text-lg text-gray-500 font-light">검색 결과가 없습니다</p>
              </div>
            )}
          </div>
        </>
      ) : (
        <>
          {/* 기존 상세 페이지 헤더 */}
          <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
            <div className="px-4 sm:px-6 py-4">
              <div className="flex items-center gap-4">
                <Button variant="ghost" size="sm" onClick={handleBackToList} className="p-2 hover:bg-gray-100 rounded-full">
                  <ArrowLeft className="h-5 w-5" />
                </Button>
                <div>
                  <h1 className="text-lg sm:text-xl font-normal text-gray-900">
                    {currentView === "menu" && selectedCustomer?.수용가}
                    {currentView === "detail" && "상세 정보"}
                    {currentView === "supply" && "공급 현황"}
                  </h1>
                  {currentView === "menu" && selectedCustomer && (
                    <p className="text-sm text-gray-600 font-light">
                      {selectedCustomer.대표자} · {selectedCustomer.코드}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </header>

          <main className="px-4 sm:px-6 py-6">
            {currentView === "menu" && selectedCustomer && (
          <div className="space-y-4">
            <Card
              className="border-0 shadow-sm bg-white hover:shadow-md transition-all duration-200 cursor-pointer active:scale-[0.98]"
              onClick={() => handleMenuSelect("detail")}
            >
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="p-3 bg-blue-50 rounded-xl">
                      <FileText className="h-6 w-6 text-blue-600" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900 text-lg">상세 정보</h3>
                      <p className="text-sm text-gray-600">재무지표 및 기업 정보</p>
                    </div>
                  </div>
                  <ChevronRight className="h-5 w-5 text-gray-400" />
                </div>
              </CardContent>
            </Card>

            <Card
              className="border-0 shadow-sm bg-white hover:shadow-md transition-all duration-200 cursor-pointer active:scale-[0.98]"
              onClick={() => handleMenuSelect("supply")}
            >
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="p-3 bg-teal-50 rounded-xl">
                      <BarChart3 className="h-6 w-6 text-teal-600" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900 text-lg">공급 현황</h3>
                      <p className="text-sm text-gray-600">실시간 스팀 공급 및 사용량</p>
                    </div>
                  </div>
                  <ChevronRight className="h-5 w-5 text-gray-400" />
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {currentView === "detail" && selectedCustomer && (
          <div className="space-y-6">
            <Card className="border-0 shadow-sm bg-white">
              <CardHeader className="pb-4">
                <CardTitle className="text-xl font-semibold text-gray-900 flex items-center gap-3">
                  <div className="p-2 bg-blue-50 rounded-lg">
                    <Building2 className="h-5 w-5 text-blue-600" />
                  </div>
                  기본 정보
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-gray-600">업체명</label>
                    <p className="text-base font-semibold text-gray-900 mt-1">{selectedCustomer.수용가}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-600">대표자</label>
                    <p className="text-base text-gray-900 mt-1">{selectedCustomer.대표자}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-600">사업자등록번호</label>
                    <p className="text-base font-mono text-gray-900 mt-1">{selectedCustomer.사업자등록번호}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-600">임대/자가</label>
                    <p className="text-base text-gray-900 mt-1">{selectedCustomer["임대/자가"]}</p>
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-600">주소</label>
                  <p className="text-base text-gray-900 mt-1">{selectedCustomer.주소}</p>
                </div>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-sm bg-white">
              <CardHeader className="pb-4">
                <CardTitle className="text-xl font-semibold text-gray-900">신용 평가</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="text-center p-4 bg-gray-50 rounded-xl">
                    <p className="text-sm font-medium text-gray-600 mb-2">기업평가등급</p>
                    <Badge className={`text-lg font-bold ${getGradeBadgeColor(selectedCustomer.기업평가등급)}`}>
                      {selectedCustomer.기업평가등급}
                    </Badge>
                  </div>
                  <div className="text-center p-4 bg-gray-50 rounded-xl">
                    <p className="text-sm font-medium text-gray-600 mb-2">Watch등급</p>
                    <div className="flex items-center justify-center gap-2">
                      {getWatchGradeIcon(selectedCustomer["Watch등급"])}
                      <span className="font-semibold text-gray-900">{selectedCustomer["Watch등급"]}</span>
                    </div>
                  </div>
                  <div className="text-center p-4 bg-gray-50 rounded-xl">
                    <p className="text-sm font-medium text-gray-600 mb-2">현금흐름등급</p>
                    <span className="font-semibold text-gray-900 bg-white px-3 py-1.5 rounded-lg">
                      {selectedCustomer.현금흐름등급}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-sm bg-white">
              <CardHeader className="pb-4">
                <CardTitle className="text-xl font-semibold text-gray-900">주요 재무지표</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-4">
                  <div className="flex justify-between items-center p-4 bg-gray-50 rounded-xl">
                    <div>
                      <p className="font-medium text-gray-900">자기자본비율</p>
                      <p className="text-sm text-gray-600">산업평균: {selectedCustomer.자기자본비율_산업평균}%</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xl font-bold text-gray-900">{selectedCustomer.자기자본비율_수용가}%</p>
                      <Badge
                        className={`text-xs ${selectedCustomer.자기자본비율_결과 === "우수" ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}
                      >
                        {selectedCustomer.자기자본비율_결과}
                      </Badge>
                    </div>
                  </div>
                  <div className="flex justify-between items-center p-4 bg-gray-50 rounded-xl">
                    <div>
                      <p className="font-medium text-gray-900">부채비율</p>
                      <p className="text-sm text-gray-600">산업평균: {selectedCustomer.부채비율_산업평균}%</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xl font-bold text-gray-900">{selectedCustomer.부채비율_수용가}%</p>
                      <Badge
                        className={`text-xs ${selectedCustomer.부채비율_결과 === "우수" ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}
                      >
                        {selectedCustomer.부채비율_결과}
                      </Badge>
                    </div>
                  </div>
                  <div className="flex justify-between items-center p-4 bg-gray-50 rounded-xl">
                    <div>
                      <p className="font-medium text-gray-900">총자본순이익율</p>
                      <p className="text-sm text-gray-600">산업평균: {selectedCustomer.총자본순이익율_산업평균}%</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xl font-bold text-gray-900">{selectedCustomer.총자본순이익율_수용가}%</p>
                      <Badge
                        className={`text-xs ${selectedCustomer.총자본순이익율_결과 === "우수" ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}
                      >
                        {selectedCustomer.총자본순이익율_결과}
                      </Badge>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {currentView === "supply" && selectedCustomer && (
          <div className="space-y-6">
            <div className="text-center mb-6">
              <p className="text-gray-600 flex items-center justify-center gap-2 text-sm">
                <Calendar className="h-4 w-4" />
                {new Date().toLocaleDateString("ko-KR", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                  weekday: "long",
                })}
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <Card className="border-0 shadow-sm bg-white">
                <CardContent className="p-4 text-center">
                  <div className="p-2 bg-blue-50 rounded-lg w-fit mx-auto mb-3">
                    <Activity className="h-5 w-5 text-blue-600" />
                  </div>
                  <p className="text-2xl font-bold text-gray-900 mb-1">42.5</p>
                  <p className="text-xs text-gray-600">오늘 공급량</p>
                </CardContent>
              </Card>

              <Card className="border-0 shadow-sm bg-white">
                <CardContent className="p-4 text-center">
                  <div className="p-2 bg-teal-50 rounded-lg w-fit mx-auto mb-3">
                    <TrendingUp className="h-5 w-5 text-teal-600" />
                  </div>
                  <p className="text-2xl font-bold text-gray-900 mb-1">40.1</p>
                  <p className="text-xs text-gray-600">오늘 사용량</p>
                </CardContent>
              </Card>

              <Card className="border-0 shadow-sm bg-white">
                <CardContent className="p-4 text-center">
                  <div className="p-2 bg-orange-50 rounded-lg w-fit mx-auto mb-3">
                    <Zap className="h-5 w-5 text-orange-600" />
                  </div>
                  <p className="text-2xl font-bold text-gray-900 mb-1">94.3%</p>
                  <p className="text-xs text-gray-600">효율</p>
                </CardContent>
              </Card>

              <Card className="border-0 shadow-sm bg-white">
                <CardContent className="p-4 text-center">
                  <div className="p-2 bg-yellow-50 rounded-lg w-fit mx-auto mb-3">
                    <AlertCircle className="h-5 w-5 text-yellow-600" />
                  </div>
                  <p className="text-2xl font-bold text-gray-900 mb-1">정상</p>
                  <p className="text-xs text-gray-600">상태</p>
                </CardContent>
              </Card>
            </div>

            <Card className="border-0 shadow-sm bg-white">
              <CardHeader className="pb-4">
                <CardTitle className="text-lg font-semibold text-gray-900">시간대별 사용량</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={250}>
                  <AreaChart data={hourlyData.slice(6, 18)}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                    <XAxis dataKey="hour" tick={{ fontSize: 10, fill: "#6b7280" }} />
                    <YAxis tick={{ fontSize: 10, fill: "#6b7280" }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "white",
                        border: "1px solid #e5e7eb",
                        borderRadius: "12px",
                        boxShadow: "0 10px 15px -3px rgba(0, 0, 0, 0.1)",
                        fontSize: "12px",
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="사용량"
                      stroke="#0891b2"
                      fill="#0891b2"
                      fillOpacity={0.2}
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-sm bg-white">
              <CardHeader className="pb-4">
                <CardTitle className="text-lg font-semibold text-gray-900">주간 사용량 추이</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {["월", "화", "수", "목", "금", "토", "일"].map((day, index) => {
                    const usage = 35 + Math.random() * 15
                    const maxUsage = 50
                    return (
                      <div key={day} className="flex items-center gap-4">
                        <div className="w-8 text-sm font-medium text-gray-700">{day}</div>
                        <div className="flex-1 bg-gray-200 rounded-full h-3">
                          <div
                            className="bg-gradient-to-r from-teal-500 to-blue-500 h-3 rounded-full transition-all duration-500"
                            style={{ width: `${(usage / maxUsage) * 100}%` }}
                          ></div>
                        </div>
                        <div className="w-12 text-sm font-semibold text-gray-900 text-right">{usage.toFixed(1)}</div>
                      </div>
                    )
                  })}
                </div>
              </CardContent>
            </Card>
          </div>
        )}
          </main>
        </>
      )}
    </div>
  )
}
