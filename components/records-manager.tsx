"use client"

import { useState } from "react"
import { InterviewRecord, CustomerCharacteristic, CustomerIssue } from "@/lib/types"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import InterviewModal from "./interview-modal"
import CharacteristicModal from "./characteristic-modal"
import IssueModal from "./issue-modal"
 
import {
  Users,
  Building2,
  AlertTriangle,
  Plus,
  Edit,
  Trash2,
  CheckCircle,
  Calendar,
  Clock
} from "lucide-react"

interface RecordsManagerProps {
  customerId: string
  interviewList: InterviewRecord[]
  characteristic: CustomerCharacteristic | null
  issuesList: CustomerIssue[]
  onRefresh: () => Promise<void>
}

export default function RecordsManager({
  customerId,
  interviewList,
  characteristic,
  issuesList,
  onRefresh
}: RecordsManagerProps) {
  // 모달 상태
  const [modals, setModals] = useState({
    interviewCreate: false,
    interviewEdit: false,
    characteristicEdit: false,
    issueCreate: false,
    issueEdit: false
  })
  
  const [editingRecord, setEditingRecord] = useState<any>(null)
  const [loading, setLoading] = useState(false)

  // 단순 목록 사용: 필터/정렬/검색 제거

  // 모달 관리
  const openModal = (type: keyof typeof modals, record?: any) => {
    setEditingRecord(record || null)
    setModals(prev => ({ ...prev, [type]: true }))
  }

  const closeModal = (type: keyof typeof modals) => {
    setModals(prev => ({ ...prev, [type]: false }))
    setEditingRecord(null)
  }

  // 삭제 처리
  const handleDelete = async (type: 'interview' | 'issue', id: string) => {
    if (!confirm('정말로 삭제하시겠습니까?')) return
    
    setLoading(true)
    try {
      const response = await fetch(`/api/records/${type === 'interview' ? 'interviews' : 'issues'}/${id}`, {
        method: 'DELETE'
      })
      
      if (!response.ok) throw new Error('삭제 실패')
      
      await onRefresh()
    } catch (error) {
      console.error('삭제 오류:', error)
      alert('삭제 중 오류가 발생했습니다.')
    } finally {
      setLoading(false)
    }
  }

  // 중요도/내보내기/정렬 기능 제거

  return (
    <div className="max-w-7xl mx-auto space-y-6">

      <Tabs defaultValue="interview" className="w-full">
        <TabsList className="grid w-full grid-cols-3 bg-gray-50 rounded-2xl p-2 h-12">
          <TabsTrigger 
            value="interview" 
            className="data-[state=active]:bg-white data-[state=active]:shadow-sm rounded-xl font-medium"
          >
            <Users className="h-4 w-4 mr-2" />
            면담 기록 ({interviewList.length})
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
            최근 이슈 ({issuesList.length})
          </TabsTrigger>
        </TabsList>

        {/* 면담 기록 탭 */}
        <TabsContent value="interview" className="mt-6">
          <Card className="border border-gray-200">
            <CardHeader className="pb-3">
              <div className="flex justify-between items-center">
                <CardTitle className="text-base font-semibold text-gray-900">면담 기록</CardTitle>
                <Button 
                  onClick={() => openModal('interviewCreate')}
                  className="h-9 px-3 bg-gray-900 hover:bg-gray-800 text-white"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  추가
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {interviewList.length === 0 ? (
                <div className="text-center py-10">
                  <Users className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                  <div className="text-sm text-gray-500">등록된 면담 기록이 없습니다.</div>
                  <Button onClick={() => openModal('interviewCreate')} className="mt-4 h-9" variant="outline">
                    <Plus className="h-4 w-4 mr-2" /> 추가
                  </Button>
                </div>
              ) : (
                <div className="space-y-3">
                  {interviewList.map((rec) => (
                    <Card key={rec.id} className="border border-gray-200 hover:shadow-sm transition-shadow">
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <h4 className="font-medium text-gray-900 text-base">{rec.title}</h4>
                              <Badge variant="secondary" className="text-[11px] bg-gray-100 text-gray-700 border-gray-200">
                                {rec.importance === 'critical' ? '매우 높음' : rec.importance === 'high' ? '높음' : rec.importance === 'medium' ? '보통' : '낮음'}
                              </Badge>
                            </div>
                            <div className="flex items-center gap-4 text-xs text-gray-600 mb-2">
                              <div className="flex items-center gap-1">
                                <Calendar className="h-3.5 w-3.5" />
                                {rec.date.replaceAll('-', '.')}
                              </div>
                              <div className="flex items-center gap-1">
                                <Users className="h-3.5 w-3.5" />
                                {rec.owner_name}
                              </div>
                            </div>
                          </div>
                          <div className="flex gap-1">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => openModal('interviewEdit', rec)}
                              className="h-8 w-8 p-0"
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleDelete('interview', rec.id)}
                              className="h-8 w-8 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                        <div className="grid grid-cols-1">
                          <div className="bg-gray-50 rounded-lg p-3">
                            <p className="text-[11px] text-gray-600 mb-1 font-medium">참석자</p>
                            <p className="text-sm text-gray-900">{Array.isArray(rec.attendees) && rec.attendees.length > 0 ? rec.attendees.join(', ') : '정보 없음'}</p>
                          </div>
                        </div>
                        <div className="mt-3 border border-gray-200 rounded-lg p-3">
                          <p className="text-sm font-medium text-gray-900 mb-2">주요 내용</p>
                          <div className="space-y-1.5">
                            {(Array.isArray(rec.highlights) ? rec.highlights : []).map((highlight, idx) => (
                              <div key={idx} className="flex items-start gap-2">
                                <div className="w-1 h-1 bg-gray-400 rounded-full mt-2 flex-shrink-0"></div>
                                <p className="text-sm text-gray-800 leading-relaxed">{highlight}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* 수용가 특성 탭 */}
        <TabsContent value="characteristics" className="mt-6">
          <Card className="border border-gray-200">
            <CardHeader className="pb-3">
              <div className="flex justify-between items-center">
                <CardTitle className="text-base font-semibold text-gray-900">수용가 특성</CardTitle>
                <Button 
                  onClick={() => openModal('characteristicEdit', characteristic)}
                  className="h-9 px-3 bg-gray-900 hover:bg-gray-800 text-white"
                >
                  <Edit className="h-4 w-4 mr-2" />
                  {characteristic ? '편집' : '등록'}
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {!characteristic ? (
                <div className="text-center py-10">
                  <Building2 className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                  <div className="text-sm text-gray-500 mb-4">등록된 특성 정보가 없습니다.</div>
                  <Button onClick={() => openModal('characteristicEdit', characteristic)} variant="outline" className="h-9">
                    <Plus className="h-4 w-4 mr-2" /> 등록
                  </Button>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="space-y-6">
                    <Card className="border border-gray-200">
                      <CardHeader className="pb-3">
                        <CardTitle className="text-base font-semibold text-blue-900 flex items-center gap-2">
                          <Clock className="h-4 w-4" />
                          운영 패턴
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-blue-700">운영 시간</span>
                          <span className="text-sm font-medium text-blue-900">{characteristic.operation.hours}</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-blue-700">피크 시간대</span>
                          <span className="text-sm font-medium text-blue-900">{characteristic.operation.peak_hours}</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-blue-700">휴무일</span>
                          <span className="text-sm font-medium text-blue-900">{characteristic.operation.holidays}</span>
                        </div>
                      </CardContent>
                    </Card>
                    
                    <Card className="border border-gray-200">
                      <CardHeader className="pb-3">
                        <CardTitle className="text-base font-semibold text-purple-900 flex items-center gap-2">
                          <Building2 className="h-4 w-4" />
                          업종 특성
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-2">
                          {characteristic.business_traits.map((trait, idx) => (
                            <div key={idx} className="flex items-start gap-2">
                              <div className="w-1.5 h-1.5 bg-purple-500 rounded-full mt-2 flex-shrink-0"></div>
                              <p className="text-sm text-purple-800">{trait}</p>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                  
                  <div className="space-y-6">
                    <Card className="border border-gray-200">
                      <CardHeader className="pb-3">
                        <CardTitle className="text-base font-semibold text-green-900">
                          관리 요점
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        <div>
                          <p className="text-sm text-green-700 mb-1">결제 이력</p>
                          <div className="flex items-center gap-2">
                            <CheckCircle className={`h-4 w-4 ${characteristic.management_points.payment_history === 'good' ? 'text-green-500' : characteristic.management_points.payment_history === 'average' ? 'text-yellow-500' : 'text-red-500'}`} />
                            <Badge className={
                              characteristic.management_points.payment_history === 'good' 
                                ? 'bg-green-100 text-green-800 border-green-300' 
                                : characteristic.management_points.payment_history === 'average' 
                                ? 'bg-yellow-100 text-yellow-800 border-yellow-300' 
                                : 'bg-red-100 text-red-800 border-red-300'
                            }>
                              {characteristic.management_points.payment_history === 'good' ? '양호 (정시 결제)' : characteristic.management_points.payment_history === 'average' ? '보통' : '지연' }
                            </Badge>
                          </div>
                        </div>
                        <div>
                          <p className="text-sm text-green-700 mb-1">소통 선호도</p>
                          <p className="text-sm font-medium text-green-900">{characteristic.management_points.communication_preference}</p>
                        </div>
                        <div>
                          <p className="text-sm text-green-700 mb-1">특이사항</p>
                          <p className="text-sm font-medium text-green-900">{characteristic.management_points.special_notes}</p>
                        </div>
                      </CardContent>
                    </Card>
                    
                    <Card className="border border-gray-200">
                      <CardHeader className="pb-3">
                        <CardTitle className="text-base font-semibold text-yellow-900">
                          서비스 만족도
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div>
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-sm text-yellow-700">공급 안정성</span>
                            <span className="text-sm font-medium text-yellow-900">{characteristic.satisfaction_scores.supply_stability.toFixed(1)}/5.0</span>
                          </div>
                          <div className="flex items-center gap-1">
                            {[...Array(5)].map((_, i) => (
                              <div key={i} className={`w-4 h-2 rounded-full ${i < Math.round(characteristic.satisfaction_scores.supply_stability) ? 'bg-yellow-400' : 'bg-yellow-200'}`}></div>
                            ))}
                          </div>
                        </div>
                        <div>
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-sm text-yellow-700">서비스 품질</span>
                            <span className="text-sm font-medium text-yellow-900">{characteristic.satisfaction_scores.service_quality.toFixed(1)}/5.0</span>
                          </div>
                          <div className="flex items-center gap-1">
                            {[...Array(5)].map((_, i) => (
                              <div key={i} className={`w-4 h-2 rounded-full ${i < Math.round(characteristic.satisfaction_scores.service_quality) ? 'bg-yellow-400' : 'bg-yellow-200'}`}></div>
                            ))}
                          </div>
                        </div>
                        <div>
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-sm text-yellow-700">고객 응대</span>
                            <span className="text-sm font-medium text-yellow-900">{characteristic.satisfaction_scores.customer_support.toFixed(1)}/5.0</span>
                          </div>
                          <div className="flex items-center gap-1">
                            {[...Array(5)].map((_, i) => (
                              <div key={i} className={`w-4 h-2 rounded-full ${i < Math.round(characteristic.satisfaction_scores.customer_support) ? 'bg-yellow-400' : 'bg-yellow-200'}`}></div>
                            ))}
                          </div>
                        </div>
                        
                      </CardContent>
                    </Card>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* 최근 이슈 탭 */}
        <TabsContent value="issues" className="mt-6">
          <Card className="border border-gray-200">
            <CardHeader className="pb-3">
              <div className="flex justify-between items-center">
                <CardTitle className="text-base font-semibold text-gray-900">최근 이슈</CardTitle>
                <Button 
                  onClick={() => openModal('issueCreate')}
                  className="h-9 px-3 bg-gray-900 hover:bg-gray-800 text-white"
                >
                  <Plus className="h-4 w-4 mr-2" /> 등록
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {issuesList.length === 0 ? (
                <div className="text-center py-10">
                  <AlertTriangle className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                  <div className="text-sm text-gray-500">등록된 이슈가 없습니다.</div>
                  <Button onClick={() => openModal('issueCreate')} className="mt-4 h-9" variant="outline">
                    <Plus className="h-4 w-4 mr-2" /> 등록
                  </Button>
                </div>
              ) : (
                <div className="space-y-3">
                  {issuesList.map((issue) => (
                    <Card key={issue.id} className="border border-gray-200 hover:shadow-sm transition-shadow">
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <h4 className="font-medium text-gray-900 text-base">{issue.title}</h4>
                              <Badge variant="secondary" className="text-[11px] bg-gray-100 text-gray-700 border-gray-200">
                                {issue.status === 'resolved' ? '해결됨' : issue.status === 'in_review' ? '검토중' : '미해결'}
                              </Badge>
                            </div>
                            <div className="flex items-center gap-4 text-xs text-gray-600 mb-2">
                              <div className="flex items-center gap-1">
                                <Calendar className="h-3.5 w-3.5" />
                                {issue.date.replaceAll('-', '.')}
                              </div>
                              {issue.owner_name && (
                                <div className="flex items-center gap-1">
                                  <Users className="h-3.5 w-3.5" />
                                  {issue.owner_name}
                                </div>
                              )}
                              
                            </div>
                          </div>
                          <div className="flex gap-1">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => openModal('issueEdit', issue)}
                              className="h-8 w-8 p-0"
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleDelete('issue', issue.id)}
                              className="h-8 w-8 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                        <div className="border border-gray-200 rounded-lg p-3 mb-3">
                          <p className="text-sm font-medium text-gray-900 mb-1.5">상세 내용</p>
                          <p className="text-sm text-gray-700 leading-relaxed">{issue.description}</p>
                        </div>
                        
                        {issue.resolution && (
                          <div className="border border-gray-200 rounded-lg p-3">
                            <div className="flex items-center gap-2 mb-1.5">
                              <CheckCircle className="h-4 w-4 text-gray-600" />
                              <p className="text-sm font-medium text-gray-900">해결 방안</p>
                            </div>
                            <p className="text-sm text-gray-800 leading-relaxed mb-1.5">{issue.resolution}</p>
                            {issue.resolved_date && (
                              <div className="flex items-center gap-1 text-xs text-green-700">
                                <Calendar className="h-3 w-3" />
                                해결일: {issue.resolved_date.replaceAll('-', '.')}
                              </div>
                            )}
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        
      </Tabs>

      {/* 모달들 */}
      <InterviewModal
        isOpen={modals.interviewCreate}
        onClose={() => closeModal('interviewCreate')}
        onRefresh={onRefresh}
        customerId={customerId}
        editingRecord={null}
        isEdit={false}
      />
      
      <InterviewModal
        isOpen={modals.interviewEdit}
        onClose={() => closeModal('interviewEdit')}
        onRefresh={onRefresh}
        customerId={customerId}
        editingRecord={editingRecord}
        isEdit={true}
      />
      
      <CharacteristicModal
        isOpen={modals.characteristicEdit}
        onClose={() => closeModal('characteristicEdit')}
        onRefresh={onRefresh}
        customerId={customerId}
        editingRecord={editingRecord}
      />
      
      <IssueModal
        isOpen={modals.issueCreate}
        onClose={() => closeModal('issueCreate')}
        onRefresh={onRefresh}
        customerId={customerId}
        editingRecord={null}
        isEdit={false}
      />
      
      <IssueModal
        isOpen={modals.issueEdit}
        onClose={() => closeModal('issueEdit')}
        onRefresh={onRefresh}
        customerId={customerId}
        editingRecord={editingRecord}
        isEdit={true}
      />
    </div>
  )
}