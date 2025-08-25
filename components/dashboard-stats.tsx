import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { TrendingUp, AlertTriangle, CheckCircle } from "lucide-react"

interface Customer {
  기업평가등급: string
  Watch등급: string
  현금흐름등급: string
  자기자본비율_결과: string
  부채비율_결과: string
  총자본순이익율_결과: string
}

interface DashboardStatsProps {
  customers: Customer[]
}

export function DashboardStats({ customers }: DashboardStatsProps) {
  const gradeStats = customers.reduce(
    (acc, customer) => {
      const grade = customer.기업평가등급
      acc[grade] = (acc[grade] || 0) + 1
      return acc
    },
    {} as Record<string, number>,
  )

  const watchStats = customers.reduce(
    (acc, customer) => {
      const watch = customer["Watch등급"]
      acc[watch] = (acc[watch] || 0) + 1
      return acc
    },
    {} as Record<string, number>,
  )

  const excellentRatios = customers.filter((c) => c["자기자본비율_결과"] === "우수").length
  const poorDebtRatios = customers.filter((c) => c["부채비율_결과"] === "열위").length
  const excellentProfitability = customers.filter((c) => c["총자본순이익율_결과"] === "우수").length

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">우수 기업평가등급</CardTitle>
          <TrendingUp className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">
            {(gradeStats["AAA"] || 0) + (gradeStats["AA"] || 0) + (gradeStats["A"] || 0)}
          </div>
          <p className="text-xs text-muted-foreground">전체 {customers.length}개 중 AAA~A 등급</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">정상 Watch 등급</CardTitle>
          <CheckCircle className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-green-600">{watchStats["정상"] || 0}</div>
          <p className="text-xs text-muted-foreground">전체 {customers.length}개 중 정상 등급</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">우수 자기자본비율</CardTitle>
          <TrendingUp className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-blue-600">{excellentRatios}</div>
          <p className="text-xs text-muted-foreground">산업평균 대비 우수한 업체</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">주의 필요 업체</CardTitle>
          <AlertTriangle className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-amber-600">
            {(watchStats["주의"] || 0) + (watchStats["위험"] || 0) + poorDebtRatios}
          </div>
          <p className="text-xs text-muted-foreground">Watch 주의/위험 + 부채비율 열위</p>
        </CardContent>
      </Card>
    </div>
  )
}
