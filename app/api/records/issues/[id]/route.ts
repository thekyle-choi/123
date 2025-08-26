import { NextRequest, NextResponse } from 'next/server'
import { supabaseClient } from '@/lib/supabase-client'
import { CustomerIssue } from '@/lib/types'

export const dynamic = 'force-dynamic'

/**
 * 특정 고객 이슈 조회 (GET)
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    const { data, error } = await supabaseClient
      .from('customer_issues')
      .select('*')
      .eq('id', id)
      .single()

    if (error) {
      console.error('고객 이슈 조회 오류:', error)
      return NextResponse.json(
        { error: '고객 이슈를 찾을 수 없습니다.' },
        { status: 404 }
      )
    }

    return NextResponse.json({ data })
  } catch (error) {
    console.error('고객 이슈 조회 API 오류:', error)
    return NextResponse.json(
      { error: '서버 오류가 발생했습니다.' },
      { status: 500 }
    )
  }
}

/**
 * 고객 이슈 수정 (PUT)
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const {
      title,
      status,
      date,
      description,
      owner_name,
      expected_resolution_date,
      resolution,
      resolved_date
    }: Partial<CustomerIssue> = body

    // 업데이트할 데이터
    const updateData = {
      ...(title && { title }),
      ...(status && { status }),
      ...(date && { date }),
      ...(description && { description }),
      ...(owner_name !== undefined && { owner_name }),
      ...(expected_resolution_date !== undefined && { expected_resolution_date }),
      ...(resolution !== undefined && { resolution }),
      ...(resolved_date !== undefined && { resolved_date }),
      updated_at: new Date().toISOString()
    }

    // 해결됨 상태로 변경 시 resolved_date 자동 설정
    if (status === 'resolved' && !resolved_date) {
      updateData.resolved_date = new Date().toISOString().split('T')[0] // YYYY-MM-DD 형식
    }

    const { data, error } = await supabaseClient
      .from('customer_issues')
      .update(updateData)
      .eq('id', id)
      .select()
      .single()

    if (error) {
      console.error('고객 이슈 수정 오류:', error)
      return NextResponse.json(
        { error: '고객 이슈 수정에 실패했습니다.' },
        { status: 500 }
      )
    }

    return NextResponse.json({ data })
  } catch (error) {
    console.error('고객 이슈 수정 API 오류:', error)
    return NextResponse.json(
      { error: '서버 오류가 발생했습니다.' },
      { status: 500 }
    )
  }
}

/**
 * 고객 이슈 삭제 (DELETE)
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    const { error } = await supabaseClient
      .from('customer_issues')
      .delete()
      .eq('id', id)

    if (error) {
      console.error('고객 이슈 삭제 오류:', error)
      return NextResponse.json(
        { error: '고객 이슈 삭제에 실패했습니다.' },
        { status: 500 }
      )
    }

    return NextResponse.json({ message: '고객 이슈가 삭제되었습니다.' })
  } catch (error) {
    console.error('고객 이슈 삭제 API 오류:', error)
    return NextResponse.json(
      { error: '서버 오류가 발생했습니다.' },
      { status: 500 }
    )
  }
}