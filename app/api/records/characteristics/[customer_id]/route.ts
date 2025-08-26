import { NextRequest, NextResponse } from 'next/server'
import { supabaseClient } from '@/lib/supabase-client'

export const dynamic = 'force-dynamic'

/**
 * 특정 고객의 수용가 특성 삭제 (DELETE)
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ customer_id: string }> }
) {
  try {
    const { customer_id } = await params

    const { error } = await supabaseClient
      .from('customer_characteristics')
      .delete()
      .eq('customer_id', customer_id)

    if (error) {
      console.error('수용가 특성 삭제 오류:', error)
      return NextResponse.json(
        { error: '수용가 특성 삭제에 실패했습니다.' },
        { status: 500 }
      )
    }

    return NextResponse.json({ message: '수용가 특성이 삭제되었습니다.' })
  } catch (error) {
    console.error('수용가 특성 삭제 API 오류:', error)
    return NextResponse.json(
      { error: '서버 오류가 발생했습니다.' },
      { status: 500 }
    )
  }
}