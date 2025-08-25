import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Building2, MapPin, User, CreditCard, TrendingUp, TrendingDown, Minus } from "lucide-react"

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
}

interface CustomerDetailModalProps {
  customer: Customer
  onClose: () => void
}

export function CustomerDetailModal({ customer, onClose }: CustomerDetailModalProps) {
  const getResultIcon = (result: string) => {
    switch (result) {
      case "우수":
        return <TrendingUp className="h-4 w-4 text-emerald-600" />
      case "열위":
        return <TrendingDown className="h-4 w-4 text-red-500" />
      default:
        return <Minus className="h-4 w-4 text-gray-400" />
    }
  }

  const getResultBadge = (result: string) => {
    switch (result) {
      case "우수":
        return <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100">우수</Badge>
      case "열위":
        return <Badge className="bg-red-50 text-red-700 border-red-200 hover:bg-red-100">열위</Badge>
      default:
        return (
          <Badge variant="outline" className="text-gray-600">
            {result}
          </Badge>
        )
    }
  }

  const financialMetrics = [
    {
      name: "자기자본비율",
      company: customer["자기자본비율_수용가"],
      industry: customer["자기자본비율_산업평균"],
      result: customer["자기자본비율_결과"],
      unit: "%",
    },
    {
      name: "부채비율",
      company: customer["부채비율_수용가"],
      industry: customer["부채비율_산업평균"],
      result: customer["부채비율_결과"],
      unit: "%",
    },
    {
      name: "순영업자본회전율",
      company: customer["순영업자본회전율_수용가"],
      industry: customer["순영업자본회전율_산업평균"],
      result: customer["순영업자본회전율_결과"],
      unit: "회",
    },
    {
      name: "유동비율",
      company: customer["유동비율_수용가"],
      industry: customer["유동비율_산업평균"],
      result: customer["유동비율_결과"],
      unit: "%",
    },
    {
      name: "총자본순이익율",
      company: customer["총자본순이익율_수용가"],
      industry: customer["총자본순이익율_산업평균"],
      result: customer["총자본순이익율_결과"],
      unit: "%",
    },
    {
      name: "금융비용대매출",
      company: customer["금융비용대매출_수용가"],
      industry: customer["금융비용대매출_산업평균"],
      result: customer["금융비용대매출_결과"],
      unit: "%",
    },
    {
      name: "매출액증가율",
      company: customer["매출액증가율_수용가"],
      industry: customer["매출액증가율_산업평균"],
      result: customer["매출액증가율_결과"],
      unit: "%",
    },
    {
      name: "총자산증가율",
      company: customer["총자산증가율_수용가"],
      industry: customer["총자산증가율_산업평균"],
      result: customer["총자산증가율_결과"],
      unit: "%",
    },
    {
      name: "총자산회전율",
      company: customer["총자산회전율_수용가"],
      industry: customer["총자산회전율_산업평균"],
      result: customer["총자산회전율_결과"],
      unit: "회",
    },
    {
      name: "매출채권회전율",
      company: customer["매출채권회전율_수용가"],
      industry: customer["매출채권회전율_산업평균"],
      result: customer["매출채권회전율_결과"],
      unit: "회",
    },
  ]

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
                <span className="font-semibold">{customer.수용가}</span>
                <span className="text-sm text-gray-500 font-normal">{customer.코드}</span>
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
                    <p className="text-gray-900 font-medium text-sm">{customer.대표자}</p>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-gray-500 mb-1 block">사업자등록번호</label>
                    <p className="text-gray-900 font-medium text-sm">{customer.사업자등록번호}</p>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-medium text-gray-500 mb-1 flex items-center gap-1">
                    <MapPin className="h-3 w-3" />
                    주소
                  </label>
                  <p className="text-gray-700 text-sm">{customer.주소}</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="text-xs font-medium text-gray-500 mb-1 block">임대/자가</label>
                    <p className="text-gray-900 font-medium text-sm">{customer["임대/자가"]}</p>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-gray-500 mb-1 block">토지주</label>
                    <p className="text-gray-900 font-medium text-sm">{customer.토지주}</p>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-gray-500 mb-1 block">근저당권</label>
                    <Badge
                      className={`text-xs ${
                        customer.근저당권 === "O"
                          ? "bg-red-50 text-red-700 border-red-200"
                          : "bg-green-50 text-green-700 border-green-200"
                      }`}
                    >
                      {customer.근저당권 === "O" ? "설정됨" : "없음"}
                    </Badge>
                  </div>
                </div>

                {customer.채권최고액 && (
                  <div>
                    <label className="text-xs font-medium text-gray-500 mb-1 block">채권최고액</label>
                    <p className="text-red-600 font-semibold text-sm">{customer.채권최고액}</p>
                  </div>
                )}
              </div>
            </section>

            {/* 신용 평가 */}
            <section>
              <div className="flex items-center gap-2 mb-4">
                <div className="p-1.5 bg-gray-50 rounded-lg">
                  <CreditCard className="h-4 w-4 text-gray-600" />
                </div>
                <h3 className="text-base font-semibold text-gray-900">신용 평가</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-white border border-gray-200 rounded-lg p-4 text-center">
                  <label className="text-xs font-medium text-gray-500 mb-2 block">기업평가등급</label>
                  <div className="text-xl font-bold text-gray-900">{customer.기업평가등급}</div>
                </div>
                <div className="bg-white border border-gray-200 rounded-lg p-4 text-center">
                  <label className="text-xs font-medium text-gray-500 mb-2 block">Watch등급</label>
                  <div
                    className={`text-xl font-bold ${customer["Watch등급"] === "정상" ? "text-green-600" : "text-red-600"}`}
                  >
                    {customer["Watch등급"]}
                  </div>
                </div>
                <div className="bg-white border border-gray-200 rounded-lg p-4 text-center">
                  <label className="text-xs font-medium text-gray-500 mb-2 block">현금흐름등급</label>
                  <div className="text-xl font-bold text-gray-900">{customer.현금흐름등급}</div>
                </div>
              </div>
            </section>

            {/* 재무 지표 */}
            <section>
              <div className="flex items-center gap-2 mb-4">
                <div className="p-1.5 bg-gray-50 rounded-lg">
                  <TrendingUp className="h-4 w-4 text-gray-600" />
                </div>
                <h3 className="text-base font-semibold text-gray-900">재무 지표</h3>
              </div>

              <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
                {financialMetrics.map((metric, index) => (
                  <div
                    key={index}
                    className={`p-4 ${index !== financialMetrics.length - 1 ? "border-b border-gray-100" : ""}`}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="font-semibold text-gray-900 text-sm">{metric.name}</h4>
                      <div className="flex items-center gap-2">
                        {getResultIcon(metric.result)}
                        {getResultBadge(metric.result)}
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="bg-blue-50 rounded-lg p-3">
                        <label className="text-xs font-medium text-blue-600 mb-1 block">수용가</label>
                        <p className="text-lg font-bold text-blue-900">
                          {metric.company}
                          <span className="text-xs font-normal ml-1">{metric.unit}</span>
                        </p>
                      </div>
                      <div className="bg-gray-50 rounded-lg p-3">
                        <label className="text-xs font-medium text-gray-600 mb-1 block">산업평균</label>
                        <p className="text-lg font-bold text-gray-900">
                          {metric.industry}
                          <span className="text-xs font-normal ml-1">{metric.unit}</span>
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
