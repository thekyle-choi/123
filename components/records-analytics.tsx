"use client"

import { useMemo } from "react"
import { InterviewRecord, CustomerIssue, CustomerCharacteristic } from "@/lib/types"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { 
  BarChart3, 
  TrendingUp, 
  TrendingDown, 
  Calendar,
  Clock,
  AlertTriangle,
  CheckCircle,
  Users,
  Target
} from "lucide-react"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from "recharts"

interface RecordsAnalyticsProps {
  interviewList: InterviewRecord[]
  issuesList: CustomerIssue[]
  characteristic: CustomerCharacteristic | null
}

const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6']

export default function RecordsAnalytics({
  interviewList,
  issuesList,
  characteristic
}: RecordsAnalyticsProps) {
  // 통계 데이터 계산
  const analytics = useMemo(() => {
    // 면담 기록 통계
    const interviewsByImportance = interviewList.reduce((acc, item) => {
      acc[item.importance] = (acc[item.importance] || 0) + 1
      return acc
    }, {} as Record<string, number>)

    // 이슈 통계
    const issuesByStatus = issuesList.reduce((acc, item) => {
      acc[item.status] = (acc[item.status] || 0) + 1
      return acc
    }, {} as Record<string, number>)

    // 월별 활동 통계
    const monthlyActivity = []
    const last6Months = []
    for (let i = 5; i >= 0; i--) {
      const date = new Date()
      date.setMonth(date.getMonth() - i)
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
      const monthLabel = `${date.getMonth() + 1}월`
      
      const interviews = interviewList.filter(item => item.date.startsWith(monthKey)).length
      const issues = issuesList.filter(item => item.date.startsWith(monthKey)).length
      
      monthlyActivity.push({
        month: monthLabel,
        interviews,
        issues,
        total: interviews + issues
      })
      last6Months.push(monthKey)
    }

    // 해결 시간 통계 (이슈)
    const resolvedIssues = issuesList.filter(issue => issue.status === 'resolved' && issue.resolved_date)
    const avgResolutionTime = resolvedIssues.length > 0 
      ? resolvedIssues.reduce((total, issue) => {
          const startDate = new Date(issue.date)
          const resolveDate = new Date(issue.resolved_date!)
          const daysDiff = Math.ceil((resolveDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24))
          return total + daysDiff
        }, 0) / resolvedIssues.length
      : 0

    // 담당자별 활동 통계
    const ownerStats = [...interviewList, ...issuesList]
      .filter(item => 'owner_name' in item && item.owner_name)
      .reduce((acc, item) => {
        const ownerName = item.owner_name!
        if (!acc[ownerName]) {
          acc[ownerName] = { interviews: 0, issues: 0, total: 0 }
        }
        if ('importance' in item) {
          acc[ownerName].interviews++
        } else {
          acc[ownerName].issues++
        }
        acc[ownerName].total++
        return acc
      }, {} as Record<string, { interviews: number; issues: number; total: number }>)

    return {
      interviewsByImportance,
      issuesByStatus,
      monthlyActivity,
      avgResolutionTime,
      ownerStats,
      totalRecords: interviewList.length + issuesList.length,
      criticalInterviews: interviewList.filter(item => item.importance === 'critical').length,
      openIssues: issuesList.filter(item => item.status === 'open').length,
      resolutionRate: issuesList.length > 0 ? Math.round((issuesList.filter(item => item.status === 'resolved').length / issuesList.length) * 100) : 0
    }
  }, [interviewList, issuesList])

  // 차트 데이터 변환
  const importanceChartData = Object.entries(analytics.interviewsByImportance).map(([key, value]) => ({
    name: key === 'critical' ? '매우높음' : key === 'high' ? '높음' : key === 'medium' ? '보통' : '낮음',
    value
  }))

  const statusChartData = Object.entries(analytics.issuesByStatus).map(([key, value]) => ({
    name: key === 'open' ? '미해결' : key === 'in_review' ? '검토중' : '해결됨',
    value
  }))

  const ownerChartData = Object.entries(analytics.ownerStats)
    .sort(([,a], [,b]) => b.total - a.total)
    .slice(0, 5)
    .map(([name, stats]) => ({
      name,
      면담: stats.interviews,
      이슈: stats.issues
    }))

  return (
    <div className="space-y-6">
      {/* 핵심 지표 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-blue-200 bg-blue-50/50">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-blue-700">총 기록</p>
                <p className="text-2xl font-bold text-blue-900">{analytics.totalRecords}</p>
              </div>
              <BarChart3 className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-red-200 bg-red-50/50">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-red-700">긴급 면담</p>
                <p className="text-2xl font-bold text-red-900">{analytics.criticalInterviews}</p>
              </div>
              <AlertTriangle className="h-8 w-8 text-red-600" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-orange-200 bg-orange-50/50">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-orange-700">미해결 이슈</p>
                <p className="text-2xl font-bold text-orange-900">{analytics.openIssues}</p>
              </div>
              <Clock className="h-8 w-8 text-orange-600" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-green-200 bg-green-50/50">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-green-700">해결률</p>
                <p className="text-2xl font-bold text-green-900">{analytics.resolutionRate}%</p>
              </div>
              <Target className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 차트 영역 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 월별 활동 추이 */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <TrendingUp className="h-4 w-4" />
              월별 활동 추이
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={analytics.monthlyActivity}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'white', 
                    border: '1px solid #e2e8f0', 
                    borderRadius: '8px' 
                  }} 
                />
                <Line 
                  type="monotone" 
                  dataKey="interviews" 
                  stroke="#3B82F6" 
                  strokeWidth={2}
                  name="면담"
                />
                <Line 
                  type="monotone" 
                  dataKey="issues" 
                  stroke="#EF4444" 
                  strokeWidth={2}
                  name="이슈"
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* 면담 중요도 분포 */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <AlertTriangle className="h-4 w-4" />
              면담 중요도 분포
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={importanceChartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {importanceChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex flex-wrap gap-2 mt-4 justify-center">
              {importanceChartData.map((entry, index) => (
                <div key={entry.name} className="flex items-center gap-1">
                  <div 
                    className="w-3 h-3 rounded-full" 
                    style={{ backgroundColor: COLORS[index % COLORS.length] }}
                  />
                  <span className="text-xs text-gray-600">{entry.name}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* 이슈 상태 분포 */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <CheckCircle className="h-4 w-4" />
              이슈 상태 분포
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={statusChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'white', 
                    border: '1px solid #e2e8f0', 
                    borderRadius: '8px' 
                  }} 
                />
                <Bar dataKey="value" fill="#10B981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* 담당자별 활동 */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <Users className="h-4 w-4" />
              담당자별 활동 (상위 5명)
            </CardTitle>
          </CardHeader>
          <CardContent>
            {ownerChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={ownerChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748b' }} />
                  <YAxis tick={{ fontSize: 12, fill: '#64748b' }} />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'white', 
                      border: '1px solid #e2e8f0', 
                      borderRadius: '8px' 
                    }} 
                  />
                  <Bar dataKey="면담" stackId="a" fill="#3B82F6" radius={[0, 0, 0, 0]} />
                  <Bar dataKey="이슈" stackId="a" fill="#EF4444" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-64 text-gray-500">
                담당자 정보가 있는 기록이 없습니다.
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* 추가 인사이트 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <Card className="border-purple-200 bg-purple-50/50">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <Clock className="h-8 w-8 text-purple-600" />
              <div>
                <p className="text-sm font-medium text-purple-700">평균 해결 시간</p>
                <p className="text-xl font-bold text-purple-900">
                  {analytics.avgResolutionTime > 0 ? `${analytics.avgResolutionTime.toFixed(1)}일` : '데이터 없음'}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {characteristic && (
          <Card className="border-yellow-200 bg-yellow-50/50">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <Target className="h-8 w-8 text-yellow-600" />
                <div>
                  <p className="text-sm font-medium text-yellow-700">평균 만족도</p>
                  <p className="text-xl font-bold text-yellow-900">
                    {((characteristic.satisfaction_scores.supply_stability + 
                       characteristic.satisfaction_scores.service_quality + 
                       characteristic.satisfaction_scores.customer_support) / 3).toFixed(1)}/5.0
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        <Card className="border-indigo-200 bg-indigo-50/50">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <Users className="h-8 w-8 text-indigo-600" />
              <div>
                <p className="text-sm font-medium text-indigo-700">활성 담당자</p>
                <p className="text-xl font-bold text-indigo-900">
                  {Object.keys(analytics.ownerStats).length}명
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
