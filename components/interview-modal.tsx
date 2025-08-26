"use client"

import { useState, useEffect } from "react"
import { InterviewRecord } from "@/lib/types"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select"
import { ArrowLeft, Save, Trash2 } from "lucide-react"

interface InterviewModalProps {
  isOpen: boolean
  onClose: () => void
  onRefresh: () => Promise<void>
  customerId: string
  editingRecord: InterviewRecord | null
  isEdit: boolean
}

export default function InterviewModal({
  isOpen,
  onClose,
  onRefresh,
  customerId,
  editingRecord,
  isEdit
}: InterviewModalProps) {
  const [formData, setFormData] = useState({
    title: '',
    date: new Date().toISOString().split('T')[0],
    importance: 'medium' as 'low' | 'medium' | 'high' | 'critical',
    owner_name: '',
    attendees: '',
    highlights: ''
  })
  
  const [loading, setLoading] = useState(false)

  // 편집 모드일 때 기존 데이터 로드
  useEffect(() => {
    if (isEdit && editingRecord) {
      setFormData({
        title: editingRecord.title,
        date: editingRecord.date,
        importance: editingRecord.importance,
        owner_name: editingRecord.owner_name,
        attendees: Array.isArray(editingRecord.attendees) ? editingRecord.attendees.join(', ') : '',
        highlights: Array.isArray(editingRecord.highlights) ? editingRecord.highlights.join('\n') : ''
      })
    } else {
      // 새 기록 모드일 때 초기화
      setFormData({
        title: '',
        date: new Date().toISOString().split('T')[0],
        importance: 'medium',
        owner_name: '',
        attendees: '',
        highlights: ''
      })
    }
  }, [isEdit, editingRecord, isOpen])

  const handleSave = async () => {
    if (!formData.title.trim() || !formData.owner_name.trim()) {
      alert('제목과 담당자는 필수 항목입니다.')
      return
    }

    setLoading(true)
    try {
      const data = {
        customer_id: customerId,
        title: formData.title.trim(),
        date: formData.date,
        importance: formData.importance,
        owner_name: formData.owner_name.trim(),
        attendees: formData.attendees.split(',').map(a => a.trim()).filter(a => a),
        highlights: formData.highlights.split('\n').map(h => h.trim()).filter(h => h)
      }

      let response
      if (isEdit && editingRecord) {
        // 수정
        response = await fetch(`/api/records/interviews/${editingRecord.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data)
        })
      } else {
        // 새로 생성
        response = await fetch('/api/records/interviews', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data)
        })
      }

      if (!response.ok) throw new Error('저장 실패')

      await onRefresh()
      onClose()
    } catch (error) {
      console.error('면담 기록 저장 오류:', error)
      alert('저장 중 오류가 발생했습니다.')
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async () => {
    if (!isEdit || !editingRecord) return
    if (!confirm('정말로 삭제하시겠습니까?')) return

    setLoading(true)
    try {
      const response = await fetch(`/api/records/interviews/${editingRecord.id}`, {
        method: 'DELETE'
      })

      if (!response.ok) throw new Error('삭제 실패')

      await onRefresh()
      onClose()
    } catch (error) {
      console.error('면담 기록 삭제 오류:', error)
      alert('삭제 중 오류가 발생했습니다.')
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
        className="bg-white rounded-tl-3xl rounded-tr-3xl md:rounded-2xl w-full md:max-w-2xl h-[90vh] md:h-auto md:max-h-[85vh] md:m-6 flex flex-col animate-in slide-in-from-bottom-8 md:zoom-in-95 duration-200"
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
                  {isEdit ? '면담 기록 수정' : '새 면담 기록'}
                </h3>
                <p className="text-sm text-gray-500">고객 면담 정보를 관리합니다</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {isEdit && (
                <button
                  onClick={handleDelete}
                  disabled={loading}
                  className="p-2 rounded-full hover:bg-red-50 text-red-600 transition-colors"
                  title="삭제"
                >
                  <Trash2 className="h-5 w-5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* 스크롤 가능한 콘텐츠 */}
        <div className="flex-1 overflow-y-auto p-4 md:p-6">
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="title" className="text-sm font-medium text-gray-700 mb-2 block">
                  제목 *
                </Label>
                <Input
                  id="title"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="면담 제목을 입력하세요"
                  className="border-gray-200 focus:border-blue-500 focus:ring-blue-500"
                />
              </div>
              <div>
                <Label htmlFor="date" className="text-sm font-medium text-gray-700 mb-2 block">
                  날짜 *
                </Label>
                <Input
                  id="date"
                  type="date"
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  className="border-gray-200 focus:border-blue-500 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="owner" className="text-sm font-medium text-gray-700 mb-2 block">
                  담당자 *
                </Label>
                <Input
                  id="owner"
                  value={formData.owner_name}
                  onChange={(e) => setFormData({ ...formData, owner_name: e.target.value })}
                  placeholder="담당자명을 입력하세요"
                  className="border-gray-200 focus:border-blue-500 focus:ring-blue-500"
                />
              </div>
              <div>
                <Label htmlFor="importance" className="text-sm font-medium text-gray-700 mb-2 block">
                  중요도
                </Label>
                <Select value={formData.importance} onValueChange={(value: any) => setFormData({ ...formData, importance: value })}>
                  <SelectTrigger className="border-gray-200 focus:border-blue-500 focus:ring-blue-500">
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

            <div>
              <Label htmlFor="attendees" className="text-sm font-medium text-gray-700 mb-2 block">
                참석자
              </Label>
              <Input
                id="attendees"
                value={formData.attendees}
                onChange={(e) => setFormData({ ...formData, attendees: e.target.value })}
                placeholder="참석자를 쉼표로 구분하여 입력하세요 (예: 김철수, 이영희)"
                className="border-gray-200 focus:border-blue-500 focus:ring-blue-500"
              />
            </div>

            <div>
              <Label htmlFor="highlights" className="text-sm font-medium text-gray-700 mb-2 block">
                주요 내용
              </Label>
              <Textarea
                id="highlights"
                value={formData.highlights}
                onChange={(e) => setFormData({ ...formData, highlights: e.target.value })}
                placeholder="주요 내용을 한 줄씩 입력하세요"
                rows={6}
                className="border-gray-200 focus:border-blue-500 focus:ring-blue-500 resize-none"
              />
              <p className="text-xs text-gray-500 mt-1">한 줄당 하나의 항목으로 처리됩니다.</p>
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
              className="min-w-[80px] bg-blue-600 hover:bg-blue-700"
            >
              <Save className="h-4 w-4 mr-2" />
              {loading ? '저장 중...' : (isEdit ? '수정' : '저장')}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}