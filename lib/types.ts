// 새로운 관계형 데이터 구조 (Supabase 마이그레이션 준비)

// 고객 기본 정보
export interface Customer {
  id: string;
  customer_code: string;
  company_name: string;
  contract_date: string;
  representative_name: string;
  business_type: string; // 업종 (염색, 기타 등)
  business_category: string; // 종목 (사염, 날염, 의료기관 세탁물 처리업 등)
  credit_rating: string; // 신용등급 (A, B, BB, BBB, C 등)
  phone_number: string;
  steam_type: 'high' | 'low'; // 증기 타입 (고압/저압)
  operation_type: string; // 조업형태 (자가/임차)
  operation_location: string; // 조업위치 (장자, 신평, 기타)
  tenter_count: number; // 텐터기 개수
  status: 'active' | 'inactive' | 'closed';
  email: string;
  address: string;
  business_number: string; // 사업자등록번호 (목업)
  created_at: string;
  updated_at: string;
}

// 회사 설정 정보 (보증금, 보증형태 등)
export interface CompanySetting {
  id: string;
  customer_id: string;
  deposit_amount?: number; // 보증금
  deposit_type?: string; // 보증형태 (보증보험, 현금 등)
  payment_overdue: boolean; // 열요금 미납여부
  created_at: string;
  updated_at: string;
}

// 연도별 사용량
export interface UsageYearly {
  id: string;
  customer_id: string;
  year: number;
  usage_amount: number;
  created_at: string;
  updated_at: string;
}

// 월별 사용량
export interface UsageMonthly {
  id: string;
  customer_id: string;
  year: number;
  month: number;
  usage_amount: number;
  created_at: string;
  updated_at: string;
}

// 일별 사용량
export interface UsageDaily {
  id: string;
  customer_id: string;
  usage_date: string; // YYYY-MM-DD 형식
  usage_amount: number;
  created_at: string;
  updated_at: string;
}

// 대시보드 통계
export interface DashboardStats {
  totalCustomers: number;
  activeCustomers: number;
  totalDailyUsage: number;
  totalMonthlyUsage: number;
  averageDailyUsage: number;
  peakUsageTime?: string;
  usageEfficiency?: number;
}

// API 응답 타입
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
  };
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
  };
}

// 검색/필터 파라미터
export interface SearchParams {
  query?: string;
  customer_code?: string;
  company_name?: string;
  representative_name?: string;
  status?: Customer['status'];
  steam_type?: Customer['steam_type'];
  business_type?: string;
  credit_rating?: string;
  start_date?: string;
  end_date?: string;
  sortBy?: 'company_name' | 'customer_code' | 'usage_amount' | 'contract_date';
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

// TOP 10 뷰 타입 (월 선택만 사용)
export type TopViewType =
  | 'monthly-top10'            // 선택 월 상위 10개사
  | 'monthly-jangja-low'       // 월별 장자 저압증기
  | 'monthly-jangja-high'      // 월별 장자 고압증기
  | 'monthly-shinpyeong-low'   // 월별 신평 저압증기
  | 'monthly-shinpyeong-high'  // 월별 신평 고압증기
  | 'monthly-overdue';         // 월별 미납사 현황

// TOP 10 뷰 정보
export interface TopViewInfo {
  type: TopViewType;
  title: string;
  description: string;
  icon?: string;
}

// 조인된 고객 데이터 (UI용)
export interface CustomerWithDetails extends Customer {
  setting?: CompanySetting;
  yearly_usage?: UsageYearly[];
  monthly_usage?: UsageMonthly[];
  daily_usage?: UsageDaily[];
  current_usage?: number; // 현재 선택된 기간의 사용량
}

// 기록 관리 - 면담 기록
export interface InterviewRecord {
  id: string;
  customer_id: string;
  date: string; // ISO 날짜 (YYYY-MM-DD)
  title: string;
  importance: 'low' | 'medium' | 'high' | 'critical';
  owner_name: string; // 담당자
  attendees: string[]; // 참석자 목록
  highlights: string[]; // 주요 내용 (bullet)
  created_at: string;
  updated_at: string;
}

// 기록 관리 - 수용가 특성
export interface CustomerCharacteristic {
  id: string;
  customer_id: string;
  operation: {
    hours: string; // 예: 주간 운영 (08:00~18:00)
    peak_hours: string; // 예: 10:00~16:00
    holidays: string; // 예: 주말, 공휴일
  };
  business_traits: string[]; // 업종 특성 요약 bullet
  management_points: {
    payment_history: 'good' | 'average' | 'bad'; // 결제 이력 평가
    communication_preference: string; // 소통 선호도
    special_notes: string; // 특이사항
  };
  satisfaction_scores: {
    supply_stability: number; // 0~5
    service_quality: number; // 0~5
    customer_support: number; // 0~5
  };
  created_at: string;
  updated_at: string;
}

// 기록 관리 - 최근 이슈
export interface CustomerIssue {
  id: string;
  customer_id: string;
  title: string;
  status: 'in_review' | 'resolved' | 'open';
  date: string; // ISO 날짜 (YYYY-MM-DD)
  description: string;
  owner_name?: string;
  expected_resolution_date?: string; // ISO 날짜
  resolution?: string;
  resolved_date?: string; // ISO 날짜
  created_at: string;
  updated_at: string;
}

