import { NextRequest, NextResponse } from 'next/server'
import { supabaseClient } from '@/lib/supabase-client'
import { InterviewRecord } from '@/lib/types'

export const dynamic = 'force-dynamic'

/**
 * 면담 기록 목록 조회 (GET)
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const customerId = searchParams.get('customer_id')

    if (!customerId) {
      return NextResponse.json(
        { error: 'customer_id가 필요합니다.' },
        { status: 400 }
      )
    }

    const { data, error } = await supabaseClient
      .from('interview_records')
      .select('*')
      .eq('customer_id', customerId)
      .order('date', { ascending: false })

    if (error) {
      console.error('면담 기록 조회 오류:', error)
      return NextResponse.json(
        { error: '면담 기록을 불러오는데 실패했습니다.' },
        { status: 500 }
      )
    }

    return NextResponse.json({ data })
  } catch (error) {
    console.error('면담 기록 API 오류:', error)
    return NextResponse.json(
      { error: '서버 오류가 발생했습니다.' },
      { status: 500 }
    )
  }
}

/**
 * 새 면담 기록 생성 (POST)
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      customer_id,
      date,
      title,
      importance = 'medium',
      owner_name,
      attendees = [],
      highlights = []
    }: Partial<InterviewRecord> = body

    // 필수 필드 검증
    if (!customer_id || !date || !title || !owner_name) {
      return NextResponse.json(
        { error: 'customer_id, date, title, owner_name은 필수 항목입니다.' },
        { status: 400 }
      )
    }

    // 새 기록 데이터
    const newRecord = {
      customer_id,
      date,
      title,
      importance,
      owner_name,
      attendees,
      highlights,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }

    const { data, error } = await supabaseClient
      .from('interview_records')
      .insert([newRecord])
      .select()
      .single()

    if (error) {
      console.error('면담 기록 생성 오류:', error)
      return NextResponse.json(
        { error: '면담 기록 생성에 실패했습니다.' },
        { status: 500 }
      )
    }

    return NextResponse.json({ data }, { status: 201 })
  } catch (error) {
    console.error('면담 기록 생성 API 오류:', error)
    return NextResponse.json(
      { error: '서버 오류가 발생했습니다.' },
      { status: 500 }
    )
  }
}