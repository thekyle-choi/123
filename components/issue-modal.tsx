"use client"

import { useState, useEffect } from "react"
import { CustomerIssue } from "@/lib/types"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select"
import { ArrowLeft, Save, Trash2 } from "lucide-react"

interface IssueModalProps {
  isOpen: boolean
  onClose: () => void
  onRefresh: () => Promise<void>
  customerId: string
  editingRecord: CustomerIssue | null
  isEdit: boolean
}

export default function IssueModal({
  isOpen,
  onClose,
  onRefresh,
  customerId,
  editingRecord,
  isEdit
}: IssueModalProps) {
  const [formData, setFormData] = useState({
    title: '',
    status: 'open' as 'open' | 'in_review' | 'resolved',
    date: new Date().toISOString().split('T')[0],
    description: '',
    owner_name: '',
    expected_resolution_date: '',
    resolution: '',
    resolved_date: ''
  })
  
  const [loading, setLoading] = useState(false)

  // 편집 모드일 때 기존 데이터 로드
  useEffect(() => {
    if (isEdit && editingRecord) {
      setFormData({
        title: editingRecord.title,
        status: editingRecord.status,
        date: editingRecord.date,
        description: editingRecord.description,
        owner_name: editingRecord.owner_name || '',
        expected_resolution_date: editingRecord.expected_resolution_date || '',
        resolution: editingRecord.resolution || '',
        resolved_date: editingRecord.resolved_date || ''
      })
    } else {
      // 새 이슈 모드일 때 초기화
      setFormData({
        title: '',
        status: 'open',
        date: new Date().toISOString().split('T')[0],
        description: '',
        owner_name: '',
        expected_resolution_date: '',
        resolution: '',
        resolved_date: ''
      })
    }
  }, [isEdit, editingRecord, isOpen])

  // 상태가 해결됨으로 변경될 때 자동으로 해결일 설정
  useEffect(() => {
    if (formData.status === 'resolved' && !formData.resolved_date) {
      setFormData(prev => ({
        ...prev,
        resolved_date: new Date().toISOString().split('T')[0]
      }))
    }
  }, [formData.status])

  const handleSave = async () => {
    if (!formData.title.trim() || !formData.description.trim()) {
      alert('제목과 상세 내용은 필수 항목입니다.')
      return
    }

    setLoading(true)
    try {
      const data = {
        customer_id: customerId,
        title: formData.title.trim(),
        status: formData.status,
        date: formData.date,
        description: formData.description.trim(),
        owner_name: formData.owner_name.trim() || undefined,
        expected_resolution_date: formData.expected_resolution_date || undefined,
        resolution: formData.resolution.trim() || undefined,
        resolved_date: formData.status === 'resolved' ? (formData.resolved_date || new Date().toISOString().split('T')[0]) : undefined
      }

      let response
      if (isEdit && editingRecord) {
        // 수정
        response = await fetch(`/api/records/issues/${editingRecord.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data)
        })
      } else {
        // 새로 생성
        response = await fetch('/api/records/issues', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data)
        })
      }

      if (!response.ok) throw new Error('저장 실패')

      await onRefresh()
      onClose()
    } catch (error) {
      console.error('이슈 저장 오류:', error)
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
      const response = await fetch(`/api/records/issues/${editingRecord.id}`, {
        method: 'DELETE'
      })

      if (!response.ok) throw new Error('삭제 실패')

      await onRefresh()
      onClose()
    } catch (error) {
      console.error('이슈 삭제 오류:', error)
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
                  {isEdit ? '이슈 수정' : '새 이슈 등록'}
                </h3>
                <p className="text-sm text-gray-500">고객 이슈 및 해결 과정을 관리합니다</p>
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
                  placeholder="이슈 제목을 입력하세요"
                  className="border-gray-200 focus:border-orange-500 focus:ring-orange-500"
                />
              </div>
              <div>
                <Label htmlFor="status" className="text-sm font-medium text-gray-700 mb-2 block">
                  상태
                </Label>
                <Select value={formData.status} onValueChange={(value: any) => setFormData({ ...formData, status: value })}>
                  <SelectTrigger className="border-gray-200 focus:border-orange-500 focus:ring-orange-500">
                    <SelectValue placeholder="상태 선택" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="open">미해결</SelectItem>
                    <SelectItem value="in_review">검토중</SelectItem>
                    <SelectItem value="resolved">해결됨</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="date" className="text-sm font-medium text-gray-700 mb-2 block">
                  발생일 *
                </Label>
                <Input
                  id="date"
                  type="date"
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  className="border-gray-200 focus:border-orange-500 focus:ring-orange-500"
                />
              </div>
              <div>
                <Label htmlFor="owner" className="text-sm font-medium text-gray-700 mb-2 block">
                  담당자
                </Label>
                <Input
                  id="owner"
                  value={formData.owner_name}
                  onChange={(e) => setFormData({ ...formData, owner_name: e.target.value })}
                  placeholder="담당자명을 입력하세요"
                  className="border-gray-200 focus:border-orange-500 focus:ring-orange-500"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="expected_date" className="text-sm font-medium text-gray-700 mb-2 block">
                예상 해결일
              </Label>
              <Input
                id="expected_date"
                type="date"
                value={formData.expected_resolution_date}
                onChange={(e) => setFormData({ ...formData, expected_resolution_date: e.target.value })}
                className="border-gray-200 focus:border-orange-500 focus:ring-orange-500"
              />
            </div>

            <div>
              <Label htmlFor="description" className="text-sm font-medium text-gray-700 mb-2 block">
                상세 내용 *
              </Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="이슈의 상세 내용을 입력하세요"
                rows={4}
                className="border-gray-200 focus:border-orange-500 focus:ring-orange-500 resize-none"
              />
            </div>

            {/* 해결 관련 필드 */}
            {(formData.status === 'resolved' || formData.status === 'in_review') && (
              <div className="bg-gray-50 rounded-lg p-4 space-y-4">
                <h5 className="font-medium text-gray-900">해결 정보</h5>
                
                <div>
                  <Label htmlFor="resolution" className="text-sm font-medium text-gray-700 mb-2 block">
                    해결 방안
                  </Label>
                  <Textarea
                    id="resolution"
                    value={formData.resolution}
                    onChange={(e) => setFormData({ ...formData, resolution: e.target.value })}
                    placeholder="해결 방안이나 조치 사항을 입력하세요"
                    rows={3}
                    className="border-gray-200 focus:border-orange-500 focus:ring-orange-500 resize-none"
                  />
                </div>

                {formData.status === 'resolved' && (
                  <div>
                    <Label htmlFor="resolved_date" className="text-sm font-medium text-gray-700 mb-2 block">
                      해결일
                    </Label>
                    <Input
                      id="resolved_date"
                      type="date"
                      value={formData.resolved_date}
                      onChange={(e) => setFormData({ ...formData, resolved_date: e.target.value })}
                      className="border-gray-200 focus:border-orange-500 focus:ring-orange-500"
                    />
                  </div>
                )}
              </div>
            )}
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
              className="min-w-[80px] bg-orange-600 hover:bg-orange-700"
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