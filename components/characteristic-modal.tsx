"use client"

import { useState, useEffect } from "react"
import { CustomerCharacteristic } from "@/lib/types"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select"
import { Slider } from "@/components/ui/slider"
import { ArrowLeft, Save } from "lucide-react"

interface CharacteristicModalProps {
  isOpen: boolean
  onClose: () => void
  onRefresh: () => Promise<void>
  customerId: string
  editingRecord: CustomerCharacteristic | null
}

export default function CharacteristicModal({
  isOpen,
  onClose,
  onRefresh,
  customerId,
  editingRecord
}: CharacteristicModalProps) {
  const [formData, setFormData] = useState({
    operation_hours: '',
    peak_hours: '',
    holidays: '',
    business_traits: '',
    payment_history: 'good' as 'good' | 'average' | 'bad',
    communication_preference: '',
    special_notes: '',
    supply_stability: 4,
    service_quality: 4,
    customer_support: 4
  })
  
  const [loading, setLoading] = useState(false)

  // 기존 데이터 로드
  useEffect(() => {
    if (editingRecord) {
      setFormData({
        operation_hours: editingRecord.operation?.hours ?? '',
        peak_hours: editingRecord.operation?.peak_hours ?? '',
        holidays: editingRecord.operation?.holidays ?? '',
        business_traits: Array.isArray(editingRecord.business_traits) ? editingRecord.business_traits.join('\n') : '',
        payment_history: (editingRecord.management_points?.payment_history as any) ?? 'good',
        communication_preference: editingRecord.management_points?.communication_preference ?? '',
        special_notes: editingRecord.management_points?.special_notes ?? '',
        supply_stability: Number(editingRecord.satisfaction_scores?.supply_stability ?? 4),
        service_quality: Number(editingRecord.satisfaction_scores?.service_quality ?? 4),
        customer_support: Number(editingRecord.satisfaction_scores?.customer_support ?? 4)
      })
    } else {
      // 새로 생성시 초기값
      setFormData({
        operation_hours: '',
        peak_hours: '',
        holidays: '',
        business_traits: '',
        payment_history: 'good',
        communication_preference: '',
        special_notes: '',
        supply_stability: 4,
        service_quality: 4,
        customer_support: 4
      })
    }
  }, [editingRecord, isOpen])

  const handleSave = async () => {
    if (!formData.operation_hours.trim() || !formData.peak_hours.trim()) {
      alert('운영 시간과 피크 시간대는 필수 항목입니다.')
      return
    }

    setLoading(true)
    try {
      const data = {
        customer_id: customerId,
        operation: {
          hours: formData.operation_hours.trim(),
          peak_hours: formData.peak_hours.trim(),
          holidays: formData.holidays.trim()
        },
        business_traits: formData.business_traits.split('\n').map(t => t.trim()).filter(t => t),
        management_points: {
          payment_history: formData.payment_history,
          communication_preference: formData.communication_preference.trim(),
          special_notes: formData.special_notes.trim()
        },
        satisfaction_scores: {
          supply_stability: formData.supply_stability,
          service_quality: formData.service_quality,
          customer_support: formData.customer_support
        }
      }

      const response = await fetch('/api/records/characteristics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      })

      if (!response.ok) throw new Error('저장 실패')

      await onRefresh()
      onClose()
    } catch (error) {
      console.error('고객 특성 저장 오류:', error)
      alert('저장 중 오류가 발생했습니다.')
    } finally {
      setLoading(false)
    }
  }

  if (!isOpen) return null

  return (
    <div 
      className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-end md:items-center md:justify-center" 
      onClick={onClose}
    >
      <div
        className="bg-white rounded-tl-3xl rounded-tr-3xl md:rounded-2xl w-full md:max-w-4xl h-[90vh] md:h-auto md:max-h-[85vh] md:m-6 flex flex-col animate-in slide-in-from-bottom-8 md:zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 헤더 */}
        <div className="flex-shrink-0 p-4 md:p-6 border-b border-gray-100">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button
                onClick={onClose}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors"
              >
                <ArrowLeft className="h-5 w-5 text-gray-600" />
              </button>
              <div>
                <h3 className="font-semibold text-gray-900 text-lg">
                  {editingRecord ? '고객 특성 수정' : '고객 특성 등록'}
                </h3>
                <p className="text-sm text-gray-500">고객의 운영 패턴과 특성을 관리합니다</p>
              </div>
            </div>
          </div>
        </div>

        {/* 스크롤 가능한 콘텐츠 */}
        <div className="flex-1 overflow-y-auto p-4 md:p-6">
          <div className="space-y-8">
            {/* 운영 패턴 */}
            <div>
              <h4 className="text-lg font-semibold mb-4 text-gray-900 border-b border-gray-100 pb-2">운영 패턴</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="operation_hours" className="text-sm font-medium text-gray-700 mb-2 block">
                    운영 시간 *
                  </Label>
                  <Input
                    id="operation_hours"
                    value={formData.operation_hours}
                    onChange={(e) => setFormData({ ...formData, operation_hours: e.target.value })}
                    placeholder="예: 주간 운영 (08:00~18:00)"
                    className="border-gray-200 focus:border-green-500 focus:ring-green-500"
                  />
                </div>
                <div>
                  <Label htmlFor="peak_hours" className="text-sm font-medium text-gray-700 mb-2 block">
                    피크 시간대 *
                  </Label>
                  <Input
                    id="peak_hours"
                    value={formData.peak_hours}
                    onChange={(e) => setFormData({ ...formData, peak_hours: e.target.value })}
                    placeholder="예: 10:00~16:00"
                    className="border-gray-200 focus:border-green-500 focus:ring-green-500"
                  />
                </div>
                <div className="md:col-span-2">
                  <Label htmlFor="holidays" className="text-sm font-medium text-gray-700 mb-2 block">
                    휴무일
                  </Label>
                  <Input
                    id="holidays"
                    value={formData.holidays}
                    onChange={(e) => setFormData({ ...formData, holidays: e.target.value })}
                    placeholder="예: 주말, 공휴일"
                    className="border-gray-200 focus:border-green-500 focus:ring-green-500"
                  />
                </div>
              </div>
            </div>

            {/* 업종 특성 */}
            <div>
              <h4 className="text-lg font-semibold mb-4 text-gray-900 border-b border-gray-100 pb-2">업종 특성</h4>
              <div>
                <Label htmlFor="business_traits" className="text-sm font-medium text-gray-700 mb-2 block">
                  업종 특성 요약
                </Label>
                <Textarea
                  id="business_traits"
                  value={formData.business_traits}
                  onChange={(e) => setFormData({ ...formData, business_traits: e.target.value })}
                  placeholder="업종별 특성을 한 줄씩 입력하세요"
                  rows={4}
                  className="border-gray-200 focus:border-green-500 focus:ring-green-500 resize-none"
                />
                <p className="text-xs text-gray-500 mt-1">한 줄당 하나의 특성으로 처리됩니다.</p>
              </div>
            </div>

            {/* 관리 요점 */}
            <div>
              <h4 className="text-lg font-semibold mb-4 text-gray-900 border-b border-gray-100 pb-2">관리 요점</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="payment_history" className="text-sm font-medium text-gray-700 mb-2 block">
                    결제 이력
                  </Label>
                  <Select value={formData.payment_history} onValueChange={(value: any) => setFormData({ ...formData, payment_history: value })}>
                    <SelectTrigger className="border-gray-200 focus:border-green-500 focus:ring-green-500">
                      <SelectValue placeholder="결제 이력 선택" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="good">양호 (정시 결제)</SelectItem>
                      <SelectItem value="average">보통</SelectItem>
                      <SelectItem value="bad">지연</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="communication_preference" className="text-sm font-medium text-gray-700 mb-2 block">
                    소통 선호도
                  </Label>
                  <Input
                    id="communication_preference"
                    value={formData.communication_preference}
                    onChange={(e) => setFormData({ ...formData, communication_preference: e.target.value })}
                    placeholder="예: 전화 선호, 이메일 응답 빠름"
                    className="border-gray-200 focus:border-green-500 focus:ring-green-500"
                  />
                </div>
                <div className="md:col-span-2">
                  <Label htmlFor="special_notes" className="text-sm font-medium text-gray-700 mb-2 block">
                    특이사항
                  </Label>
                  <Textarea
                    id="special_notes"
                    value={formData.special_notes}
                    onChange={(e) => setFormData({ ...formData, special_notes: e.target.value })}
                    placeholder="특별히 주의할 점이나 관리 방안을 입력하세요"
                    rows={3}
                    className="border-gray-200 focus:border-green-500 focus:ring-green-500 resize-none"
                  />
                </div>
              </div>
            </div>

            {/* 서비스 만족도 */}
            <div>
              <h4 className="text-lg font-semibold mb-4 text-gray-900 border-b border-gray-100 pb-2">서비스 만족도</h4>
              <div className="space-y-6">
                <div className="bg-gray-50 rounded-lg p-4">
                  <Label className="text-sm font-medium text-gray-700 mb-3 block">
                    공급 안정성: {formData.supply_stability.toFixed(1)}
                  </Label>
                  <Slider
                    value={[formData.supply_stability]}
                    onValueChange={(value) => setFormData({ ...formData, supply_stability: value[0] })}
                    max={5}
                    min={0}
                    step={0.1}
                    className="w-full"
                  />
                </div>
                <div className="bg-gray-50 rounded-lg p-4">
                  <Label className="text-sm font-medium text-gray-700 mb-3 block">
                    서비스 품질: {formData.service_quality.toFixed(1)}
                  </Label>
                  <Slider
                    value={[formData.service_quality]}
                    onValueChange={(value) => setFormData({ ...formData, service_quality: value[0] })}
                    max={5}
                    min={0}
                    step={0.1}
                    className="w-full"
                  />
                </div>
                <div className="bg-gray-50 rounded-lg p-4">
                  <Label className="text-sm font-medium text-gray-700 mb-3 block">
                    고객 응대: {formData.customer_support.toFixed(1)}
                  </Label>
                  <Slider
                    value={[formData.customer_support]}
                    onValueChange={(value) => setFormData({ ...formData, customer_support: value[0] })}
                    max={5}
                    min={0}
                    step={0.1}
                    className="w-full"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 하단 액션 버튼 */}
        <div className="flex-shrink-0 p-4 md:p-6 border-t border-gray-100">
          <div className="flex gap-3 justify-end">
            <Button 
              variant="outline" 
              onClick={onClose}
              disabled={loading}
              className="min-w-[80px]"
            >
              취소
            </Button>
            <Button 
              onClick={handleSave} 
              disabled={loading}
              className="min-w-[80px] bg-green-600 hover:bg-green-700"
            >
              <Save className="h-4 w-4 mr-2" />
              {loading ? '저장 중...' : '저장'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}