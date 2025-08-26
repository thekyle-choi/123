import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Building2, MapPin, User, CreditCard, TrendingUp, Zap, Droplet, BarChart3, Shield } from "lucide-react"
import { Customer, UsageDaily, UsageMonthly } from "@/lib/types"
import { getDailyUsageByCustomerId, getMonthlyUsageByCustomerId } from "@/lib/data"
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts"

interface CustomerDetailModalProps {
  customer: Customer
  onClose: () => void
}

export function CustomerDetailModal({ customer, onClose }: CustomerDetailModalProps) {
  const dailyUsage = getDailyUsageByCustomerId(customer.id, '2025-08-01', '2025-08-24')
  const monthlyUsage = getMonthlyUsageByCustomerId(customer.id)
  
  const todayUsage = dailyUsage.find(u => u.usage_date === '2025-08-24')?.usage_amount || 0
  const totalMonthlyUsage = dailyUsage.reduce((sum, u) => sum + u.usage_amount, 0)
  const averageDailyUsage = dailyUsage.length > 0 ? totalMonthlyUsage / dailyUsage.length : 0

  const getSteamTypeBadge = (steamType: string) => {
    return steamType === 'high' ? (
      <Badge className="bg-red-50 text-red-700 border-red-200 hover:bg-red-100">
        <Zap className="h-3 w-3 mr-1" />
        고압
      </Badge>
    ) : (
      <Badge className="bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100">
        <Droplet className="h-3 w-3 mr-1" />
        저압
      </Badge>
    )
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return <Badge className="bg-green-50 text-green-700 border-green-200">운영중</Badge>
      case 'inactive':
        return <Badge className="bg-yellow-50 text-yellow-700 border-yellow-200">일시중단</Badge>
      case 'closed':
        return <Badge className="bg-red-50 text-red-700 border-red-200">운영중단</Badge>
      default:
        return <Badge variant="outline">{status}</Badge>
    }
  }

  const getCreditRatingBadge = (rating?: string) => {
    if (!rating) return <Badge variant="outline">-</Badge>
    
    const getColorClass = (rating: string) => {
      if (rating.includes('AAA') || rating.includes('AA')) return "bg-green-50 text-green-700 border-green-200"
      if (rating.includes('A')) return "bg-blue-50 text-blue-700 border-blue-200"
      if (rating.includes('BBB')) return "bg-yellow-50 text-yellow-700 border-yellow-200"
      if (rating.includes('BB')) return "bg-orange-50 text-orange-700 border-orange-200"
      if (rating.includes('B')) return "bg-red-50 text-red-700 border-red-200"
      return "bg-gray-50 text-gray-700 border-gray-200"
    }
    
    return <Badge className={getColorClass(rating)}>{rating}</Badge>
  }


  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="max-w-6xl max-h-[90vh] bg-white border-0 shadow-2xl p-0">
        <div className="max-h-[85vh] overflow-y-auto scrollbar-thin scrollbar-track-gray-100 scrollbar-thumb-gray-300 hover:scrollbar-thumb-gray-400 scrollbar-thumb-rounded-full px-6 py-0">
          <DialogHeader className="pb-4 border-b border-gray-100 sticky top-0 bg-white z-10 pt-6">
            <DialogTitle className="flex items-center gap-3 text-xl font-normal text-gray-900">
              <div className="p-2 bg-blue-50 rounded-lg">
                <Building2 className="h-5 w-5 text-blue-600" />
              </div>
              <div className="flex flex-col gap-1">
                <span className="font-semibold">{customer.company_name}</span>
                <span className="text-sm text-gray-500 font-normal">{customer.customer_code}</span>
              </div>
              <div className="flex items-center gap-2 ml-auto">
                {getSteamTypeBadge(customer.steam_type)}
                {getStatusBadge(customer.status)}
              </div>
            </DialogTitle>
          </DialogHeader>

          <div className="py-4 space-y-6 pb-6">
            {/* 기본 정보 */}
            <section>
              <div className="flex items-center gap-2 mb-4">
                <div className="p-1.5 bg-gray-50 rounded-lg">
                  <User className="h-4 w-4 text-gray-600" />
                </div>
                <h3 className="text-base font-semibold text-gray-900">기본 정보</h3>
              </div>

              <div className="bg-gray-50 rounded-lg p-4 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-medium text-gray-500 mb-1 block">대표자</label>
                    <p className="text-gray-900 font-medium text-sm">{customer.representative_name}</p>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-gray-500 mb-1 block">사업자등록번호</label>
                    <p className="text-gray-900 font-medium text-sm font-mono">{customer.business_number}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-medium text-gray-500 mb-1 block">업태</label>
                    <p className="text-gray-900 font-medium text-sm">{customer.business_type}</p>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-gray-500 mb-1 block">계약일</label>
                    <p className="text-gray-900 font-medium text-sm">
                      {new Date(customer.contract_date).toLocaleDateString('ko-KR')}
                    </p>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-medium text-gray-500 mb-1 flex items-center gap-1">
                    <MapPin className="h-3 w-3" />
                    주소
                  </label>
                  <p className="text-gray-700 text-sm">{customer.address}</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-medium text-gray-500 mb-1 block">전화번호</label>
                    <p className="text-gray-900 font-medium text-sm">{customer.phone_number || '-'}</p>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-gray-500 mb-1 block">이메일</label>
                    <p className="text-gray-900 font-medium text-sm">{customer.email || '-'}</p>
                  </div>
                </div>

              </div>
            </section>


            {/* 신용 정보 */}
            {customer.credit_rating && (
              <section>
                <div className="flex items-center gap-2 mb-4">
                  <div className="p-1.5 bg-gray-50 rounded-lg">
                    <Shield className="h-4 w-4 text-gray-600" />
                  </div>
                  <h3 className="text-base font-semibold text-gray-900">신용평가 정보</h3>
                </div>

                <div className="grid grid-cols-1 gap-4">
                  <div className="bg-white border border-gray-200 rounded-lg p-4 text-center">
                    <label className="text-xs font-medium text-gray-500 mb-2 block">기업평가등급</label>
                    <div className="flex justify-center mb-2">
                      {getCreditRatingBadge(customer.credit_rating)}
                    </div>
                    <p className="text-xs text-gray-500">신용도 평가 등급</p>
                  </div>
                </div>
              </section>
            )}


            {/* 증기 공급 정보 */}
            <section>
              <div className="flex items-center gap-2 mb-4">
                <div className="p-1.5 bg-gray-50 rounded-lg">
                  <CreditCard className="h-4 w-4 text-gray-600" />
                </div>
                <h3 className="text-base font-semibold text-gray-900">증기 공급 정보</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-white border border-gray-200 rounded-lg p-4 text-center">
                  <label className="text-xs font-medium text-gray-500 mb-2 block">공급 타입</label>
                  <div className="flex justify-center">
                    {getSteamTypeBadge(customer.steam_type)}
                  </div>
                  <p className="text-xs text-gray-500 mt-2">
                    {customer.steam_type === 'high' ? '고압 증기 공급' : '저압 증기 공급'}
                  </p>
                </div>
                <div className="bg-white border border-gray-200 rounded-lg p-4 text-center">
                  <label className="text-xs font-medium text-gray-500 mb-2 block">운영 상태</label>
                  <div className="flex justify-center">
                    {getStatusBadge(customer.status)}
                  </div>
                  <p className="text-xs text-gray-500 mt-2">
                    {customer.status === 'active' ? '정상 운영 중' : '운영 중단'}
                  </p>
                </div>
              </div>
            </section>

            {/* 사용량 현황 */}
            <section>
              <div className="flex items-center gap-2 mb-4">
                <div className="p-1.5 bg-gray-50 rounded-lg">
                  <BarChart3 className="h-4 w-4 text-gray-600" />
                </div>
                <h3 className="text-base font-semibold text-gray-900">8월 사용량 현황</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                <div className="bg-blue-50 rounded-lg p-4 text-center">
                  <label className="text-xs font-medium text-blue-600 mb-1 block">금일 사용량</label>
                  <p className="text-2xl font-bold text-blue-900">
                    {todayUsage.toFixed(1)}
                    <span className="text-sm font-normal ml-1">톤</span>
                  </p>
                </div>
                <div className="bg-green-50 rounded-lg p-4 text-center">
                  <label className="text-xs font-medium text-green-600 mb-1 block">8월 총 사용량</label>
                  <p className="text-2xl font-bold text-green-900">
                    {totalMonthlyUsage.toFixed(1)}
                    <span className="text-sm font-normal ml-1">톤</span>
                  </p>
                </div>
                <div className="bg-gray-50 rounded-lg p-4 text-center">
                  <label className="text-xs font-medium text-gray-600 mb-1 block">일 평균</label>
                  <p className="text-2xl font-bold text-gray-900">
                    {averageDailyUsage.toFixed(1)}
                    <span className="text-sm font-normal ml-1">톤</span>
                  </p>
                </div>
              </div>

              {/* 사용량 차트 */}
              {dailyUsage.length > 0 && (
                <div className="bg-white border border-gray-200 rounded-lg p-4">
                  <h4 className="text-sm font-semibold text-gray-900 mb-4">8월 일별 사용량 추이</h4>
                  <ResponsiveContainer width="100%" height={200}>
                    <AreaChart data={dailyUsage.map(u => ({
                      날짜: new Date(u.usage_date).getDate(),
                      사용량: u.usage_amount
                    }))}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                      <XAxis 
                        dataKey="날짜"
                        tick={{ fontSize: 10, fill: "#6b7280" }} 
                      />
                      <YAxis tick={{ fontSize: 10, fill: "#6b7280" }} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "white",
                          border: "1px solid #e5e7eb",
                          borderRadius: "8px",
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
                </div>
              )}
            </section>

            {/* 월별 사용량 히스토리 */}
            {monthlyUsage.length > 0 && (
              <section>
                <div className="flex items-center gap-2 mb-4">
                  <div className="p-1.5 bg-gray-50 rounded-lg">
                    <TrendingUp className="h-4 w-4 text-gray-600" />
                  </div>
                  <h3 className="text-base font-semibold text-gray-900">월별 사용량 히스토리</h3>
                </div>

                <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
                  <div className="max-h-60 overflow-y-auto">
                    {monthlyUsage.slice(-12).map((item, index) => (
                      <div
                        key={index}
                        className={`p-3 flex items-center justify-between ${
                          index !== Math.min(monthlyUsage.length, 12) - 1 ? "border-b border-gray-100" : ""
                        }`}
                      >
                        <span className="text-sm font-medium text-gray-700">
                          {item.year}년 {item.month}월
                        </span>
                        <span className="text-lg font-bold text-gray-900">
                          {item.usage_amount.toFixed(1)}
                          <span className="text-xs font-normal ml-1">톤</span>
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}