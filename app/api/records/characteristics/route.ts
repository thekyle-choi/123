import { NextRequest, NextResponse } from 'next/server'
import { supabaseClient } from '@/lib/supabase-client'
import { CustomerCharacteristic } from '@/lib/types'

export const dynamic = 'force-dynamic'

/**
 * 수용가 특성 조회 (GET)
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
      .from('customer_characteristics')
      .select('*')
      .eq('customer_id', customerId)
      .maybeSingle()

    if (error) {
      console.error('수용가 특성 조회 오류:', error)
      return NextResponse.json(
        { error: '수용가 특성을 불러오는데 실패했습니다.' },
        { status: 500 }
      )
    }

    return NextResponse.json({ data })
  } catch (error) {
    console.error('수용가 특성 API 오류:', error)
    return NextResponse.json(
      { error: '서버 오류가 발생했습니다.' },
      { status: 500 }
    )
  }
}

/**
 * 수용가 특성 생성/업데이트 (POST)
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      customer_id,
      operation,
      business_traits = [],
      management_points,
      satisfaction_scores
    }: Partial<CustomerCharacteristic> = body

    // 필수 필드 검증
    if (!customer_id || !operation || !management_points || !satisfaction_scores) {
      return NextResponse.json(
        { error: 'customer_id, operation, management_points, satisfaction_scores는 필수 항목입니다.' },
        { status: 400 }
      )
    }

    // 기존 데이터 확인
    const { data: existing } = await supabaseClient
      .from('customer_characteristics')
      .select('*')
      .eq('customer_id', customer_id)
      .maybeSingle()

    const characteristicData = {
      customer_id,
      operation,
      business_traits,
      management_points,
      satisfaction_scores,
      updated_at: new Date().toISOString()
    }

    let result

    if (existing) {
      // 업데이트
      result = await supabaseClient
        .from('customer_characteristics')
        .update(characteristicData)
        .eq('customer_id', customer_id)
        .select()
        .single()
    } else {
      // 새로 생성
      result = await supabaseClient
        .from('customer_characteristics')
        .insert([{
          ...characteristicData,
          created_at: new Date().toISOString()
        }])
        .select()
        .single()
    }

    if (result.error) {
      console.error('수용가 특성 저장 오류:', result.error)
      return NextResponse.json(
        { error: '수용가 특성 저장에 실패했습니다.' },
        { status: 500 }
      )
    }

    return NextResponse.json({ data: result.data }, { status: existing ? 200 : 201 })
  } catch (error) {
    console.error('수용가 특성 저장 API 오류:', error)
    return NextResponse.json(
      { error: '서버 오류가 발생했습니다.' },
      { status: 500 }
    )
  }
}