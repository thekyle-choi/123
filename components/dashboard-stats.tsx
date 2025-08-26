import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { TrendingUp, AlertTriangle, CheckCircle, Droplet, Zap } from "lucide-react"
import { Customer, DashboardStats as StatsType } from "@/lib/types"
import { fetchDailyStatsLight } from "@/lib/data"
import { useEffect, useState } from "react"

interface DashboardStatsProps {
  customers: Customer[]
}

export function DashboardStats({ customers }: DashboardStatsProps) {
  const [stats, setStats] = useState<StatsType>({ totalCustomers: 0, activeCustomers: 0, totalDailyUsage: 0, totalMonthlyUsage: 0, averageDailyUsage: 0 })
  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const today = new Date().toISOString().slice(0,10)
      const result = await fetchDailyStatsLight(today)
      if (!cancelled) setStats(result)
    })()
    return () => { cancelled = true }
  }, [])
  
  const highPressureCount = customers.filter(c => c.steam_type === 'high').length
  const lowPressureCount = customers.filter(c => c.steam_type === 'low').length
  const activeCustomers = customers.filter(c => c.status === 'active').length
  
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">총 고객사</CardTitle>
          <TrendingUp className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{stats.totalCustomers}</div>
          <p className="text-xs text-muted-foreground">전체 등록된 고객사 수</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">고압 증기 업체</CardTitle>
          <Zap className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-red-600">{highPressureCount}</div>
          <p className="text-xs text-muted-foreground">고압 증기 공급 받는 업체</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">저압 증기 업체</CardTitle>
          <Droplet className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-blue-600">{lowPressureCount}</div>
          <p className="text-xs text-muted-foreground">저압 증기 공급 받는 업체</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">일일 총 사용량</CardTitle>
          <CheckCircle className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-green-600">{stats.totalDailyUsage.toFixed(1)}</div>
          <p className="text-xs text-muted-foreground">오늘 총 스팀 사용량 (톤)</p>
        </CardContent>
      </Card>
    </div>
  )
}