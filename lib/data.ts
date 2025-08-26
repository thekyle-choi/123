import { 
  Customer, 
  CompanySetting, 
  UsageYearly, 
  UsageMonthly, 
  UsageDaily,
  CustomerWithDetails,
  SearchParams,
  DashboardStats,
  TopViewType,
  TopViewInfo,
  InterviewRecord,
  CustomerCharacteristic,
  CustomerIssue
} from './types';

// JSON 데이터 import
import customersData from '../data/customers.json';
import companySettingsData from '../data/company_settings.json';
import usageYearlyData from '../data/usage_yearly.json';
import usageMonthlyData from '../data/usage_monthly.json';
import usageDailyData from '../data/usage_daily.json';
import interviewsData from '../data/records_interviews.json';
import characteristicsData from '../data/records_characteristics.json';
import issuesData from '../data/records_issues.json';

// 타입 캐스팅
const customers = customersData as Customer[];
const companySettings = companySettingsData as CompanySetting[];
const usageYearly = usageYearlyData as UsageYearly[];
const usageMonthly = usageMonthlyData as UsageMonthly[];
const usageDaily = usageDailyData as UsageDaily[];
const interviewRecords = interviewsData as InterviewRecord[];
const customerCharacteristics = characteristicsData as CustomerCharacteristic[];
const customerIssues = issuesData as CustomerIssue[];

// =============================================================================
// 기본 데이터 조회 함수들
// =============================================================================

// 모든 고객 조회
export function getCustomers(params?: SearchParams): Customer[] {
  let filteredCustomers = [...customers];

  if (params) {
    // 검색 필터링
    if (params.query) {
      const query = params.query.toLowerCase();
      filteredCustomers = filteredCustomers.filter(customer =>
        customer.company_name.toLowerCase().includes(query) ||
        customer.customer_code.toLowerCase().includes(query) ||
        customer.representative_name.toLowerCase().includes(query) ||
        customer.email.toLowerCase().includes(query)
      );
    }

    // 상태 필터링
    if (params.status) {
      filteredCustomers = filteredCustomers.filter(customer => customer.status === params.status);
    }

    // 증기 타입 필터링
    if (params.steam_type) {
      filteredCustomers = filteredCustomers.filter(customer => customer.steam_type === params.steam_type);
    }

    // 업종 필터링
    if (params.business_type) {
      filteredCustomers = filteredCustomers.filter(customer => customer.business_type === params.business_type);
    }

    // 신용등급 필터링
    if (params.credit_rating) {
      filteredCustomers = filteredCustomers.filter(customer => customer.credit_rating === params.credit_rating);
    }

    // 정렬
    if (params.sortBy) {
      filteredCustomers.sort((a, b) => {
        const order = params.sortOrder === 'desc' ? -1 : 1;
        switch (params.sortBy) {
          case 'company_name':
            return a.company_name.localeCompare(b.company_name) * order;
          case 'customer_code':
            return a.customer_code.localeCompare(b.customer_code) * order;
          case 'contract_date':
            return new Date(a.contract_date).getTime() - new Date(b.contract_date).getTime() * order;
          default:
            return 0;
        }
      });
    }

    // 페이지네이션
    if (params.page && params.limit) {
      const start = (params.page - 1) * params.limit;
      const end = start + params.limit;
      filteredCustomers = filteredCustomers.slice(start, end);
    }
  }

  return filteredCustomers;
}

// 특정 고객 조회
export function getCustomerById(customerId: string): Customer | undefined {
  return customers.find(customer => customer.id === customerId);
}

// 고객과 상세 정보 조인
export function getCustomerWithDetails(customerId: string): CustomerWithDetails | undefined {
  const customer = getCustomerById(customerId);
  if (!customer) return undefined;

  const setting = companySettings.find(s => s.customer_id === customerId);
  const yearlyUsage = usageYearly.filter(u => u.customer_id === customerId);
  const monthlyUsage = usageMonthly.filter(u => u.customer_id === customerId);
  const dailyUsage = usageDaily.filter(u => u.customer_id === customerId);

  return {
    ...customer,
    setting,
    yearly_usage: yearlyUsage,
    monthly_usage: monthlyUsage,
    daily_usage: dailyUsage
  };
}

// =============================================================================
// 기록 관리 조회 함수들 (면담/특성/이슈)
// =============================================================================

export function getInterviewRecordsByCustomerId(customerId: string): InterviewRecord[] {
  return interviewRecords
    .filter(r => r.customer_id === customerId)
    .sort((a, b) => b.date.localeCompare(a.date));
}

export function getCharacteristicByCustomerId(customerId: string): CustomerCharacteristic | undefined {
  return customerCharacteristics.find(r => r.customer_id === customerId);
}

export function getIssuesByCustomerId(customerId: string): CustomerIssue[] {
  return customerIssues
    .filter(r => r.customer_id === customerId)
    .sort((a, b) => b.date.localeCompare(a.date));
}

// =============================================================================
// 사용량 관련 함수들
// =============================================================================

// 특정 고객의 일별 사용량
export function getDailyUsageByCustomerId(
  customerId: string, 
  startDate?: string, 
  endDate?: string
): UsageDaily[] {
  let usage = usageDaily.filter(u => u.customer_id === customerId);

  if (startDate) {
    usage = usage.filter(u => u.usage_date >= startDate);
  }

  if (endDate) {
    usage = usage.filter(u => u.usage_date <= endDate);
  }

  return usage.sort((a, b) => a.usage_date.localeCompare(b.usage_date));
}

// 특정 고객의 월별 사용량
export function getMonthlyUsageByCustomerId(customerId: string): UsageMonthly[] {
  return usageMonthly
    .filter(u => u.customer_id === customerId)
    .sort((a, b) => {
      const dateA = a.year * 100 + a.month;
      const dateB = b.year * 100 + b.month;
      return dateA - dateB;
    });
}

// 특정 고객의 연도별 사용량
export function getYearlyUsageByCustomerId(customerId: string): UsageYearly[] {
  return usageYearly
    .filter(u => u.customer_id === customerId)
    .sort((a, b) => a.year - b.year);
}

// =============================================================================
// 대시보드 통계
// =============================================================================

// 특정 날짜의 전체 사용량 통계
export function getDailyStats(date: string): DashboardStats {
  const dailyData = usageDaily.filter(u => u.usage_date === date);
  const totalUsage = dailyData.reduce((sum, u) => sum + u.usage_amount, 0);
  const activeCustomers = new Set(dailyData.map(u => u.customer_id)).size;

  return {
    totalCustomers: customers.length,
    activeCustomers,
    totalDailyUsage: totalUsage,
    totalMonthlyUsage: 0,
    averageDailyUsage: activeCustomers > 0 ? totalUsage / activeCustomers : 0,
  };
}

// 특정 월의 전체 사용량 통계
export function getMonthlyStats(year: number, month: number): DashboardStats {
  const monthlyData = usageMonthly.filter(u => u.year === year && u.month === month);
  const totalUsage = monthlyData.reduce((sum, u) => sum + u.usage_amount, 0);
  const activeCustomers = monthlyData.filter(u => u.usage_amount > 0).length;

  return {
    totalCustomers: customers.length,
    activeCustomers,
    totalDailyUsage: 0,
    totalMonthlyUsage: totalUsage,
    averageDailyUsage: activeCustomers > 0 ? totalUsage / activeCustomers : 0,
  };
}

// =============================================================================
// UI용 조회 함수들
// =============================================================================

// TOP 10 뷰 정보 목록
export const TOP_VIEW_INFO_LIST: TopViewInfo[] = [
  {
    type: 'monthly-top10',
    title: '월별 총 사용량 TOP 10',
    description: '선택 월의 열판매량 상위 10개사',
    icon: 'BarChart3'
  },
  {
    type: 'monthly-jangja-low',
    title: '월별 장자 저압증기 판매량',
    description: '장자 · 저압증기 월별 사용량',
    icon: 'Droplet'
  },
  {
    type: 'monthly-jangja-high',
    title: '월별 장자 고압증기 판매량',
    description: '장자 · 고압증기 월별 사용량',
    icon: 'Zap'
  },
  {
    type: 'monthly-shinpyeong-low',
    title: '월별 신평 저압증기 판매량',
    description: '신평 · 저압증기 월별 사용량',
    icon: 'Droplet'
  },
  {
    type: 'monthly-shinpyeong-high',
    title: '월별 신평 고압증기 판매량',
    description: '신평 · 고압증기 월별 사용량',
    icon: 'Zap'
  },
  {
    type: 'monthly-overdue',
    title: '월별 미납사 현황',
    description: '해당 월 미납 고객사 목록',
    icon: 'AlertTriangle'
  }
];

// 사용 가능한 년월 목록 가져오기
export function getAvailableMonths(): { year: number, month: number, label: string }[] {
  const uniqueMonths = new Set<string>();
  
  usageMonthly.forEach(record => {
    uniqueMonths.add(`${record.year}-${record.month}`);
  });
  
  return Array.from(uniqueMonths)
    .map(yearMonth => {
      const [year, month] = yearMonth.split('-').map(Number);
      return {
        year,
        month,
        label: `${year}년 ${month}월`
      };
    })
    .sort((a, b) => {
      if (a.year !== b.year) return b.year - a.year;
      return b.month - a.month;
    });
}

// 사용 가능한 일자 목록 가져오기
export function getAvailableDays(): { year: number, month: number, day: number, date: string, label: string }[] {
  const uniqueDates = new Set<string>();
  
  usageDaily.forEach(record => {
    uniqueDates.add(record.usage_date);
  });
  
  return Array.from(uniqueDates)
    .map(dateStr => {
      const date = new Date(dateStr);
      return {
        year: date.getFullYear(),
        month: date.getMonth() + 1,
        day: date.getDate(),
        date: dateStr,
        label: `${date.getFullYear()}년 ${date.getMonth() + 1}월 ${date.getDate()}일`
      };
    })
    .sort((a, b) => b.date.localeCompare(a.date));
}

// 주차 데이터는 미사용 (weekly 기능 제거)

// TOP 고객 조회
export function getTopCustomersByType(
  viewType: TopViewType,
  year: number = 2025,
  month: number = 8,
  _week?: number,
  _date?: string,
  limit: number = 10
): CustomerWithDetails[] {
  switch (viewType) {
    case 'monthly-top10':
      return getTopCustomersByMonthlyUsage(year, month, limit);
    case 'monthly-jangja-high':
      return getTopCustomersByMonthlyUsage(year, month, limit, ['high'], ['장자']);
    case 'monthly-jangja-low':
      return getTopCustomersByMonthlyUsage(year, month, limit, ['low'], ['장자']);
    case 'monthly-shinpyeong-high':
      return getTopCustomersByMonthlyUsage(year, month, limit, ['high'], ['신평']);
    case 'monthly-shinpyeong-low':
      return getTopCustomersByMonthlyUsage(year, month, limit, ['low'], ['신평']);
    case 'monthly-overdue':
      return getOverdueCustomersByMonth(year, month, limit);
    default:
      return [];
  }
}

// 월별 사용량 기준 TOP
function getTopCustomersByMonthlyUsage(
  year: number, 
  month: number, 
  limit: number = 10,
  steamTypes?: ('high' | 'low')[],
  locations?: string[]
): CustomerWithDetails[] {
  const monthlyData = usageMonthly.filter(
    record => record.year === year && record.month === month
  );

  let customersWithUsage = customers.map(customer => {
    const usage = monthlyData.find(record => record.customer_id === customer.id);
    
    return {
      ...customer,
      current_usage: usage?.usage_amount || 0
    } as CustomerWithDetails;
  });

  // 증기 타입 필터링
  if (steamTypes) {
    customersWithUsage = customersWithUsage.filter(customer => 
      steamTypes.includes(customer.steam_type)
    );
  }

  // 위치(조업위치) 필터링
  if (locations) {
    customersWithUsage = customersWithUsage.filter(customer => 
      locations.includes(customer.operation_location)
    );
  }

  return customersWithUsage
    .filter(c => c.current_usage! > 0)
    .sort((a, b) => (b.current_usage || 0) - (a.current_usage || 0))
    .slice(0, limit);
}
function getOverdueCustomersByMonth(year: number, month: number, limit: number = 50): CustomerWithDetails[] {
  const monthlyData = usageMonthly.filter(
    record => record.year === year && record.month === month
  );
  const overdueIds = companySettings
    .filter(s => s.payment_overdue)
    .map(s => s.customer_id);

  const customersWithUsage = customers
    .filter(c => overdueIds.includes(c.id))
    .map(customer => {
      const usage = monthlyData.find(record => record.customer_id === customer.id);
      return {
        ...customer,
        current_usage: usage?.usage_amount || 0
      } as CustomerWithDetails;
    });

  return customersWithUsage
    .sort((a, b) => (b.current_usage || 0) - (a.current_usage || 0))
    .slice(0, limit);
}

// 일별 사용량 기준 TOP
function getTopCustomersByDailyUsage(date: string, limit: number = 10): CustomerWithDetails[] {
  const dailyData = usageDaily.filter(
    record => record.usage_date === date
  );

  const customersWithUsage = customers.map(customer => {
    const usage = dailyData.find(record => record.customer_id === customer.id);
    
    return {
      ...customer,
      current_usage: usage?.usage_amount || 0
    } as CustomerWithDetails;
  });

  return customersWithUsage
    .filter(c => c.current_usage! > 0)
    .sort((a, b) => (b.current_usage || 0) - (a.current_usage || 0))
    .slice(0, limit);
}

// 주간 TOP 로직 제거

// 연간 누적 사용량 기준 TOP
function getTopCustomersByYearlyUsage(year: number, limit: number = 10): CustomerWithDetails[] {
  const yearlyData = usageYearly.filter(
    record => record.year === year
  );

  const customersWithUsage = customers.map(customer => {
    const usage = yearlyData.find(record => record.customer_id === customer.id);
    
    return {
      ...customer,
      current_usage: usage?.usage_amount || 0
    } as CustomerWithDetails;
  });

  return customersWithUsage
    .filter(c => c.current_usage! > 0)
    .sort((a, b) => (b.current_usage || 0) - (a.current_usage || 0))
    .slice(0, limit);
}

// 활성 고객사 TOP
function getActiveCustomersTop(limit: number = 10): CustomerWithDetails[] {
  return customers
    .filter(customer => customer.status === 'active')
    .sort((a, b) => new Date(b.contract_date).getTime() - new Date(a.contract_date).getTime())
    .slice(0, limit)
    .map(customer => ({
      ...customer,
      current_usage: 0
    } as CustomerWithDetails));
}

// =============================================================================
// 호환성 함수들 (기존 UI에서 사용하는 함수들)
// =============================================================================

// 통합된 월별 사용량 조회
export function getConsolidatedMonthlyUsage(
  customerId: string,
  year: number,
  month: number
): number {
  const usage = usageMonthly.find(
    record => record.customer_id === customerId && record.year === year && record.month === month
  );
  return usage?.usage_amount || 0;
}

// 통합된 주별 사용량 조회 (월별 데이터로 추정)
// 주간 통합 사용량 로직 제거

// 통합된 일별 사용량 조회
export function getConsolidatedDailyUsage(
  customerId: string,
  targetDate: string
): number {
  const usage = usageDaily.find(
    record => record.customer_id === customerId && record.usage_date === targetDate
  );
  return usage?.usage_amount || 0;
}