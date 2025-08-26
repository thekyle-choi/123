import { NextRequest, NextResponse } from 'next/server'
import { supabaseClient } from '@/lib/supabase-client'
import { CustomerIssue } from '@/lib/types'

export const dynamic = 'force-dynamic'

/**
 * 고객 이슈 목록 조회 (GET)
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
      .from('customer_issues')
      .select('*')
      .eq('customer_id', customerId)
      .order('date', { ascending: false })

    if (error) {
      console.error('고객 이슈 조회 오류:', error)
      return NextResponse.json(
        { error: '고객 이슈를 불러오는데 실패했습니다.' },
        { status: 500 }
      )
    }

    return NextResponse.json({ data })
  } catch (error) {
    console.error('고객 이슈 API 오류:', error)
    return NextResponse.json(
      { error: '서버 오류가 발생했습니다.' },
      { status: 500 }
    )
  }
}

/**
 * 새 고객 이슈 생성 (POST)
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      customer_id,
      title,
      status = 'open',
      date,
      description,
      owner_name,
      expected_resolution_date
    }: Partial<CustomerIssue> = body

    // 필수 필드 검증
    if (!customer_id || !title || !date || !description) {
      return NextResponse.json(
        { error: 'customer_id, title, date, description은 필수 항목입니다.' },
        { status: 400 }
      )
    }

    // 새 이슈 데이터
    const newIssue = {
      customer_id,
      title,
      status,
      date,
      description,
      owner_name,
      expected_resolution_date,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }

    const { data, error } = await supabaseClient
      .from('customer_issues')
      .insert([newIssue])
      .select()
      .single()

    if (error) {
      console.error('고객 이슈 생성 오류:', error)
      return NextResponse.json(
        { error: '고객 이슈 생성에 실패했습니다.' },
        { status: 500 }
      )
    }

    return NextResponse.json({ data }, { status: 201 })
  } catch (error) {
    console.error('고객 이슈 생성 API 오류:', error)
    return NextResponse.json(
      { error: '서버 오류가 발생했습니다.' },
      { status: 500 }
    )
  }
}