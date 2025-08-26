// 고객 정보 타입 정의
export interface Customer {
  id: string;
  customerCode: string; // 업체코드 (예: A1104)
  companyName: string; // 업체명
  previousName?: string; // 이전 업체명 (변경 이력이 있는 경우)
  contractDate: string; // 계약일 (ISO 8601 형식)
  representative: string; // 대표자
  address: string; // 주소
  businessNumber: string; // 사업자등록번호
  businessType: string; // 업태
  phoneNumber: string; // 전화번호
  email: string; // 메일주소
  status: 'active' | 'inactive' | 'closed'; // 운영 상태
  steamType: 'high' | 'low' | 'both'; // 증기 공급 타입 (고압/저압/둘다)
  createdAt: string;
  updatedAt: string;
  
  // 부동산 정보
  propertyType?: 'lease' | 'owned'; // 임대/자가
  landOwner?: 'individual' | 'corporation'; // 개인/법인
  mortgage?: boolean; // 근저당권
  maxBondAmount?: string; // 채권최고액
  
  // 신용 정보
  creditRating?: string; // 기업평가등급 (AAA, AA, A, BBB, BB, B 등)
  watchGrade?: string; // Watch등급 (정상, 보통, 유보, 주의)
  cashFlowGrade?: string; // 현금흐름등급 (CF1~CF6)
  
  // 재무 비율 정보
  financialRatios?: FinancialRatios;
  
  // 비고
  notes?: string;
}

// 재무 비율 타입
export interface FinancialRatios {
  // 안정성 분석
  equityRatio?: {
    value: number;
    industryAverage: number;
    evaluation: 'excellent' | 'good' | 'average' | 'poor' | 'critical';
  };
  debtRatio?: {
    value: number;
    industryAverage: number;
    evaluation: 'excellent' | 'good' | 'average' | 'poor' | 'critical';
  };
  
  // 유동성 분석
  workingCapitalTurnover?: {
    value: number;
    industryAverage: number;
    evaluation: 'excellent' | 'good' | 'average' | 'poor' | 'critical';
  };
  currentRatio?: {
    value: number;
    industryAverage: number;
    evaluation: 'excellent' | 'good' | 'average' | 'poor' | 'critical';
  };
  
  // 수익성 분석
  returnOnAssets?: {
    value: number;
    industryAverage: number;
    evaluation: 'excellent' | 'good' | 'average' | 'poor' | 'critical';
  };
  interestCoverageRatio?: {
    value: number;
    industryAverage: number;
    evaluation: 'excellent' | 'good' | 'average' | 'poor' | 'critical';
  };
  
  // 성장성 분석
  salesGrowthRate?: {
    value: number;
    industryAverage: number;
    evaluation: 'excellent' | 'good' | 'average' | 'poor' | 'critical';
  };
  assetGrowthRate?: {
    value: number;
    industryAverage: number;
    evaluation: 'excellent' | 'good' | 'average' | 'poor' | 'critical';
  };
  
  // 활동성 분석
  assetTurnover?: {
    value: number;
    industryAverage: number;
    evaluation: 'excellent' | 'good' | 'average' | 'poor' | 'critical';
  };
  receivablesTurnover?: {
    value: number;
    industryAverage: number;
    evaluation: 'excellent' | 'good' | 'average' | 'poor' | 'critical';
  };
}

// 일별 사용량 타입
export interface DailyUsage {
  id: string;
  customerId: string;
  customerCode: string;
  date: string; // ISO 8601 형식 (YYYY-MM-DD)
  usage: number; // 사용량 (단위: 톤)
  createdAt: string;
  updatedAt: string;
}

// 주별 사용량 타입
export interface WeeklyUsage {
  id: string;
  customerId: string;
  customerCode: string;
  year: number;
  month: number;
  week: number;
  usage: number; // 주 사용량 (단위: 톤)
  createdAt: string;
  updatedAt: string;
}

// 월별 사용량 타입
export interface MonthlyUsage {
  id: string;
  customerId: string;
  customerCode: string;
  year: number;
  month: number;
  usage: number; // 월 사용량 (단위: 톤)
  createdAt: string;
  updatedAt: string;
}

// 재무 정보 타입 (추후 확장 가능)
export interface FinancialInfo {
  id: string;
  customerId: string;
  equityRatio?: number; // 자기자본비율
  debtRatio?: number; // 부채비율
  returnOnCapital?: number; // 총자본순이익율
  creditRating?: string; // 기업평가등급
  watchRating?: string; // Watch등급
  cashFlowRating?: string; // 현금흐름등급
  evaluationDate?: string; // 평가일
  createdAt: string;
  updatedAt: string;
}

// 대시보드 통계 타입
export interface DashboardStats {
  totalCustomers: number;
  activeCustomers: number;
  totalDailyUsage: number; // 일 총 사용량
  totalMonthlyUsage: number; // 월 총 사용량
  averageDailyUsage: number; // 일 평균 사용량
  peakUsageTime?: string; // 피크 사용 시간대
  usageEfficiency?: number; // 사용 효율성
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
  customerCode?: string;
  companyName?: string;
  representative?: string;
  status?: Customer['status'];
  steamType?: Customer['steamType'];
  startDate?: string;
  endDate?: string;
  sortBy?: 'companyName' | 'customerCode' | 'usage' | 'contractDate';
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

// TOP 10 뷰 타입
export type TopViewType = 
  | 'monthly-total'      // 월별 총 사용량
  | 'monthly-high'       // 월별 고압증기 사용량  
  | 'monthly-low'        // 월별 저압증기 사용량
  | 'daily-total'        // 일별 총 사용량
  | 'weekly-total'       // 주별 총 사용량
  | 'yearly-total'       // 연간 누적 사용량
  | 'active-customers';  // 최근 활성 고객

// TOP 10 뷰 정보
export interface TopViewInfo {
  type: TopViewType;
  title: string;
  description: string;
  icon?: string;
}