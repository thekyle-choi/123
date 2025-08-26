import { NextRequest, NextResponse } from 'next/server'
import { supabaseClient } from '@/lib/supabase-client'
import { InterviewRecord } from '@/lib/types'

export const dynamic = 'force-dynamic'

/**
 * 특정 면담 기록 조회 (GET)
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    const { data, error } = await supabaseClient
      .from('interview_records')
      .select('*')
      .eq('id', id)
      .single()

    if (error) {
      console.error('면담 기록 조회 오류:', error)
      return NextResponse.json(
        { error: '면담 기록을 찾을 수 없습니다.' },
        { status: 404 }
      )
    }

    return NextResponse.json({ data })
  } catch (error) {
    console.error('면담 기록 조회 API 오류:', error)
    return NextResponse.json(
      { error: '서버 오류가 발생했습니다.' },
      { status: 500 }
    )
  }
}

/**
 * 면담 기록 수정 (PUT)
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const {
      date,
      title,
      importance,
      owner_name,
      attendees,
      highlights
    }: Partial<InterviewRecord> = body

    // 업데이트할 데이터
    const updateData = {
      ...(date && { date }),
      ...(title && { title }),
      ...(importance && { importance }),
      ...(owner_name && { owner_name }),
      ...(attendees !== undefined && { attendees }),
      ...(highlights !== undefined && { highlights }),
      updated_at: new Date().toISOString()
    }

    const { data, error } = await supabaseClient
      .from('interview_records')
      .update(updateData)
      .eq('id', id)
      .select()
      .single()

    if (error) {
      console.error('면담 기록 수정 오류:', error)
      return NextResponse.json(
        { error: '면담 기록 수정에 실패했습니다.' },
        { status: 500 }
      )
    }

    return NextResponse.json({ data })
  } catch (error) {
    console.error('면담 기록 수정 API 오류:', error)
    return NextResponse.json(
      { error: '서버 오류가 발생했습니다.' },
      { status: 500 }
    )
  }
}

/**
 * 면담 기록 삭제 (DELETE)
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    const { error } = await supabaseClient
      .from('interview_records')
      .delete()
      .eq('id', id)

    if (error) {
      console.error('면담 기록 삭제 오류:', error)
      return NextResponse.json(
        { error: '면담 기록 삭제에 실패했습니다.' },
        { status: 500 }
      )
    }

    return NextResponse.json({ message: '면담 기록이 삭제되었습니다.' })
  } catch (error) {
    console.error('면담 기록 삭제 API 오류:', error)
    return NextResponse.json(
      { error: '서버 오류가 발생했습니다.' },
      { status: 500 }
    )
  }
}