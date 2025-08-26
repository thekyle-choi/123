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

import { supabaseClient } from './supabase-client';

// Supabase fetch helpers
async function fetchAll<T>(table: string): Promise<T[]> {
  const { data, error } = await supabaseClient.from(table).select('*');
  if (error) throw error;
  return (data as unknown) as T[];
}

// 캐시: 클라이언트 전역 단순 메모리 캐시(초기 렌더 1회 로딩 가정)
let cache: {
  customers?: Customer[];
  company_settings?: CompanySetting[];
  usage_yearly?: UsageYearly[];
  usage_monthly?: UsageMonthly[];
  usage_daily?: UsageDaily[];
  records_interviews?: InterviewRecord[];
  records_characteristics?: CustomerCharacteristic[];
  records_issues?: CustomerIssue[];
} = {};

async function ensureCacheLoaded(): Promise<void> {
  if (
    cache.customers &&
    cache.company_settings &&
    cache.usage_yearly &&
    cache.usage_monthly &&
    cache.usage_daily &&
    cache.records_interviews &&
    cache.records_characteristics &&
    cache.records_issues
  ) {
    return;
  }
  const [customers, companySettings, usageYearly, usageMonthly, usageDaily, interviewRecords, customerCharacteristics, customerIssues] = await Promise.all([
    fetchAll<Customer>('customers'),
    fetchAll<CompanySetting>('company_settings'),
    fetchAll<UsageYearly>('usage_yearly'),
    fetchAll<UsageMonthly>('usage_monthly'),
    fetchAll<UsageDaily>('usage_daily'),
    fetchAll<InterviewRecord>('interview_records'),
    fetchAll<CustomerCharacteristic>('customer_characteristics'),
    fetchAll<CustomerIssue>('customer_issues'),
  ]);
  // 숫자형 필드 정규화 (Postgres numeric -> string 가능성 대응)
  cache.customers = customers.map(c => ({
    ...c,
    tenter_count: c.tenter_count != null ? Number(c.tenter_count) : c.tenter_count,
  }));
  cache.company_settings = companySettings.map(s => ({
    ...s,
    deposit_amount: s.deposit_amount != null ? Number(s.deposit_amount as any) : undefined,
  }));
  cache.usage_yearly = usageYearly.map(u => ({ ...u, usage_amount: Number((u as any).usage_amount) }));
  cache.usage_monthly = usageMonthly.map(u => ({ ...u, usage_amount: Number((u as any).usage_amount) }));
  cache.usage_daily = usageDaily.map(u => ({ ...u, usage_amount: Number((u as any).usage_amount) }));
  cache.records_interviews = interviewRecords;
  cache.records_characteristics = customerCharacteristics;
  cache.records_issues = customerIssues;
}

// UI 초기 로딩 시 한 번 호출하면 이후 동기 API로 조회 가능
export async function initSupabaseData(): Promise<void> {
  await ensureCacheLoaded();
}

// =============================================================================
// 경량 쿼리 함수들 (지연 로딩/페이지네이션/필터)
// =============================================================================

export async function fetchCustomersPage(params: SearchParams & { page?: number; limit?: number } = {}): Promise<Customer[]> {
  let query = supabaseClient.from('customers').select('*');

  if (params.query) {
    const q = `%${params.query}%`;
    // 간단 OR 검색: company_name, customer_code, representative_name, email
    query = query.or(
      `company_name.ilike.${q},customer_code.ilike.${q},representative_name.ilike.${q},email.ilike.${q}`
    );
  }
  if (params.status) query = query.eq('status', params.status);
  if (params.steam_type) query = query.eq('steam_type', params.steam_type);
  if (params.business_type) query = query.eq('business_type', params.business_type);

  if (params.sortBy) {
    const ascending = params.sortOrder !== 'desc';
    switch (params.sortBy) {
      case 'company_name':
        query = query.order('company_name', { ascending }); break;
      case 'customer_code':
        query = query.order('customer_code', { ascending }); break;
      case 'contract_date':
        query = query.order('contract_date', { ascending }); break;
      default:
        break;
    }
  } else {
    query = query.order('company_name', { ascending: true });
  }

  const page = params.page ?? 1;
  const limit = params.limit ?? 20;
  const from = (page - 1) * limit;
  const to = from + limit - 1;
  const { data, error } = await query.range(from, to);
  if (error) throw error;
  // 숫자형 정규화
  return (data as any[]).map((c) => ({ ...c, tenter_count: c.tenter_count != null ? Number(c.tenter_count) : c.tenter_count }));
}

export async function fetchAvailableMonthsLight(maxMonths: number = 36): Promise<{ year: number; month: number; label: string }[]> {
  const { data, error } = await supabaseClient
    .from('usage_monthly')
    .select('year,month')
    .order('year', { ascending: false })
    .order('month', { ascending: false })
    .limit(maxMonths * 4); // 여유롭게 가져와서 중복 제거
  if (error) throw error;
  const unique = new Set<string>();
  const list: { year: number; month: number; label: string }[] = [];
  (data as any[]).forEach((r) => {
    const key = `${r.year}-${r.month}`;
    if (!unique.has(key)) {
      unique.add(key);
      list.push({ year: r.year, month: r.month, label: `${r.year}년 ${r.month}월` });
    }
  });
  return list.sort((a, b) => (a.year === b.year ? b.month - a.month : b.year - a.year));
}

export async function fetchAvailableDaysLight(maxDays: number = 60): Promise<{ year: number; month: number; day: number; date: string; label: string }[]> {
  const { data, error } = await supabaseClient
    .from('usage_daily')
    .select('usage_date')
    .order('usage_date', { ascending: false })
    .limit(maxDays * 3);
  if (error) throw error;
  const unique = new Set<string>();
  const list: { year: number; month: number; day: number; date: string; label: string }[] = [];
  (data as any[]).forEach((r) => {
    const d = r.usage_date as string;
    if (!unique.has(d)) {
      unique.add(d);
      const dt = new Date(d);
      list.push({ year: dt.getFullYear(), month: dt.getMonth() + 1, day: dt.getDate(), date: d, label: `${dt.getFullYear()}년 ${dt.getMonth() + 1}월 ${dt.getDate()}일` });
    }
  });
  return list.sort((a, b) => b.date.localeCompare(a.date)).slice(0, maxDays);
}

export async function fetchTopCustomers(viewType: TopViewType, year: number, month: number, limit: number = 10): Promise<CustomerWithDetails[]> {
  // 사용량 상위 일부만 읽고 고객 조회
  const { data: usage, error: uerr } = await supabaseClient
    .from('usage_monthly')
    .select('customer_id,usage_amount')
    .eq('year', year)
    .eq('month', month)
    .order('usage_amount', { ascending: false })
    .limit(200);
  if (uerr) throw uerr;
  const ids = [...new Set((usage as any[]).map((u) => u.customer_id))];
  if (ids.length === 0) return [];
  const { data: custs, error: cerr } = await supabaseClient
    .from('customers')
    .select('*')
    .in('id', ids);
  if (cerr) throw cerr;
  const idToUsage = new Map<string, number>((usage as any[]).map((u) => [u.customer_id, Number(u.usage_amount ?? 0)]));
  let customersWithUsage = (custs as Customer[]).map((c) => ({ ...c, current_usage: idToUsage.get(c.id) || 0 })) as CustomerWithDetails[];

  // viewType 필터링
  const typeMap: Record<string, { steam?: ('high'|'low')[]; locations?: string[] }> = {
    'monthly-top10': {},
    'monthly-jangja-high': { steam: ['high'], locations: ['장자'] },
    'monthly-jangja-low': { steam: ['low'], locations: ['장자'] },
    'monthly-shinpyeong-high': { steam: ['high'], locations: ['신평'] },
    'monthly-shinpyeong-low': { steam: ['low'], locations: ['신평'] },
    'monthly-overdue': {},
  };
  const rule = typeMap[viewType] || {};
  if (rule.steam) customersWithUsage = customersWithUsage.filter((c) => rule.steam!.includes(c.steam_type));
  if (rule.locations) customersWithUsage = customersWithUsage.filter((c) => rule.locations!.includes(c.operation_location));

  // 미납사 전용 필터
  if (viewType === 'monthly-overdue') {
    const { data: settings } = await supabaseClient.from('company_settings').select('customer_id,payment_overdue').eq('payment_overdue', true);
    const overdueSet = new Set((settings as any[]).map((s) => s.customer_id));
    customersWithUsage = customersWithUsage.filter((c) => overdueSet.has(c.id));
  }

  return customersWithUsage
    .filter((c) => (c.current_usage || 0) > 0)
    .sort((a, b) => (b.current_usage || 0) - (a.current_usage || 0))
    .slice(0, limit);
}

export async function fetchCustomerDetails(customerId: string): Promise<CustomerWithDetails | undefined> {
  const { data: c } = await supabaseClient.from('customers').select('*').eq('id', customerId).maybeSingle();
  if (!c) return undefined;
  const { data: s } = await supabaseClient.from('company_settings').select('*').eq('customer_id', customerId).maybeSingle();
  return { ...(c as Customer), setting: s || undefined } as CustomerWithDetails;
}

export async function fetchDailyUsageByCustomerId(customerId: string, startDate?: string, endDate?: string): Promise<UsageDaily[]> {
  let query = supabaseClient.from('usage_daily').select('id,customer_id,usage_date,usage_amount');
  query = query.eq('customer_id', customerId);
  if (startDate) query = query.gte('usage_date', startDate);
  if (endDate) query = query.lte('usage_date', endDate);
  const { data, error } = await query.order('usage_date', { ascending: true });
  if (error) throw error;
  return (data as any[]).map((u) => ({ ...u, usage_amount: Number(u.usage_amount ?? 0) }));
}

export async function fetchMonthlyUsageByCustomerId(customerId: string): Promise<UsageMonthly[]> {
  const { data, error } = await supabaseClient
    .from('usage_monthly')
    .select('id,customer_id,year,month,usage_amount')
    .eq('customer_id', customerId)
    .order('year', { ascending: true })
    .order('month', { ascending: true });
  if (error) throw error;
  return (data as any[]).map((u) => ({ ...u, usage_amount: Number(u.usage_amount ?? 0) }));
}

export async function fetchInterviewRecordsByCustomerId(customerId: string): Promise<InterviewRecord[]> {
  const { data, error } = await supabaseClient
    .from('interview_records')
    .select('*')
    .eq('customer_id', customerId)
    .order('date', { ascending: false });
  if (error) throw error;
  return data as InterviewRecord[];
}

export async function fetchCharacteristicByCustomerId(customerId: string): Promise<CustomerCharacteristic | undefined> {
  const { data } = await supabaseClient
    .from('customer_characteristics')
    .select('*')
    .eq('customer_id', customerId)
    .maybeSingle();
  return (data as CustomerCharacteristic) || undefined;
}

export async function fetchIssuesByCustomerId(customerId: string): Promise<CustomerIssue[]> {
  const { data, error } = await supabaseClient
    .from('customer_issues')
    .select('*')
    .eq('customer_id', customerId)
    .order('date', { ascending: false });
  if (error) throw error;
  return data as CustomerIssue[];
}

export async function fetchDailyStatsLight(date: string): Promise<DashboardStats> {
  // total customers (count only)
  const { count: totalCustomers } = await supabaseClient
    .from('customers')
    .select('*', { count: 'exact', head: true });

  // usage for the date (customer_id, usage_amount)
  const { data, error } = await supabaseClient
    .from('usage_daily')
    .select('customer_id,usage_amount')
    .eq('usage_date', date);
  if (error) throw error;
  const amounts = (data as any[]).map((r) => Number(r.usage_amount ?? 0));
  const totalDailyUsage = amounts.reduce((s, v) => s + v, 0);
  const activeCustomers = new Set((data as any[]).map((r) => r.customer_id)).size;
  return {
    totalCustomers: totalCustomers ?? 0,
    activeCustomers,
    totalDailyUsage,
    totalMonthlyUsage: 0,
    averageDailyUsage: activeCustomers > 0 ? totalDailyUsage / activeCustomers : 0,
  };
}

// =============================================================================
// 기본 데이터 조회 함수들
// =============================================================================

// 모든 고객 조회
export async function getCustomers(params?: SearchParams): Promise<Customer[]> {
  await ensureCacheLoaded();
  let filteredCustomers = [...(cache.customers as Customer[])];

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
export async function getCustomerById(customerId: string): Promise<Customer | undefined> {
  await ensureCacheLoaded();
  return cache.customers!.find(customer => customer.id === customerId);
}

// 고객과 상세 정보 조인
export async function getCustomerWithDetails(customerId: string): Promise<CustomerWithDetails | undefined> {
  await ensureCacheLoaded();
  const customer = cache.customers!.find(c => c.id === customerId);
  if (!customer) return undefined;

  const setting = cache.company_settings!.find(s => s.customer_id === customerId);
  const yearlyUsage = cache.usage_yearly!.filter(u => u.customer_id === customerId);
  const monthlyUsage = cache.usage_monthly!.filter(u => u.customer_id === customerId);
  const dailyUsage = cache.usage_daily!.filter(u => u.customer_id === customerId);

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

export async function getInterviewRecordsByCustomerId(customerId: string): Promise<InterviewRecord[]> {
  await ensureCacheLoaded();
  return cache.records_interviews!
    .filter(r => r.customer_id === customerId)
    .sort((a, b) => b.date.localeCompare(a.date));
}

export async function getCharacteristicByCustomerId(customerId: string): Promise<CustomerCharacteristic | undefined> {
  await ensureCacheLoaded();
  return cache.records_characteristics!.find(r => r.customer_id === customerId);
}

export async function getIssuesByCustomerId(customerId: string): Promise<CustomerIssue[]> {
  await ensureCacheLoaded();
  return cache.records_issues!
    .filter(r => r.customer_id === customerId)
    .sort((a, b) => b.date.localeCompare(a.date));
}

// =============================================================================
// 사용량 관련 함수들
// =============================================================================

// 특정 고객의 일별 사용량
export async function getDailyUsageByCustomerId(
  customerId: string, 
  startDate?: string, 
  endDate?: string
): Promise<UsageDaily[]> {
  await ensureCacheLoaded();
  let usage = cache.usage_daily!.filter(u => u.customer_id === customerId);

  if (startDate) {
    usage = usage.filter(u => u.usage_date >= startDate);
  }

  if (endDate) {
    usage = usage.filter(u => u.usage_date <= endDate);
  }

  return usage.sort((a, b) => a.usage_date.localeCompare(b.usage_date));
}

// 특정 고객의 월별 사용량
export async function getMonthlyUsageByCustomerId(customerId: string): Promise<UsageMonthly[]> {
  await ensureCacheLoaded();
  return cache.usage_monthly!
    .filter(u => u.customer_id === customerId)
    .sort((a, b) => {
      const dateA = a.year * 100 + a.month;
      const dateB = b.year * 100 + b.month;
      return dateA - dateB;
    });
}

// 특정 고객의 연도별 사용량
export async function getYearlyUsageByCustomerId(customerId: string): Promise<UsageYearly[]> {
  await ensureCacheLoaded();
  return cache.usage_yearly!
    .filter(u => u.customer_id === customerId)
    .sort((a, b) => a.year - b.year);
}

// =============================================================================
// 대시보드 통계
// =============================================================================

// 특정 날짜의 전체 사용량 통계
export async function getDailyStats(date: string): Promise<DashboardStats> {
  await ensureCacheLoaded();
  const dailyData = cache.usage_daily!.filter(u => u.usage_date === date);
  const totalUsage = dailyData.reduce((sum, u) => sum + u.usage_amount, 0);
  const activeCustomers = new Set(dailyData.map(u => u.customer_id)).size;

  return {
    totalCustomers: cache.customers!.length,
    activeCustomers,
    totalDailyUsage: totalUsage,
    totalMonthlyUsage: 0,
    averageDailyUsage: activeCustomers > 0 ? totalUsage / activeCustomers : 0,
  };
}

// 특정 월의 전체 사용량 통계
export async function getMonthlyStats(year: number, month: number): Promise<DashboardStats> {
  await ensureCacheLoaded();
  const monthlyData = cache.usage_monthly!.filter(u => u.year === year && u.month === month);
  const totalUsage = monthlyData.reduce((sum, u) => sum + u.usage_amount, 0);
  const activeCustomers = monthlyData.filter(u => u.usage_amount > 0).length;

  return {
    totalCustomers: cache.customers!.length,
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
export async function getAvailableMonths(): Promise<{ year: number, month: number, label: string }[]> {
  await ensureCacheLoaded();
  const uniqueMonths = new Set<string>();
  cache.usage_monthly!.forEach(record => {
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
export async function getAvailableDays(): Promise<{ year: number, month: number, day: number, date: string, label: string }[]> {
  await ensureCacheLoaded();
  const uniqueDates = new Set<string>();
  cache.usage_daily!.forEach(record => {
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
export async function getTopCustomersByType(
  viewType: TopViewType,
  year: number = 2025,
  month: number = 8,
  _week?: number,
  _date?: string,
  limit: number = 10
): Promise<CustomerWithDetails[]> {
  await ensureCacheLoaded();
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
async function getTopCustomersByMonthlyUsage(
  year: number, 
  month: number, 
  limit: number = 10,
  steamTypes?: ('high' | 'low')[],
  locations?: string[]
): Promise<CustomerWithDetails[]> {
  await ensureCacheLoaded();
  const monthlyData = cache.usage_monthly!.filter(
    record => record.year === year && record.month === month
  );

  let customersWithUsage = cache.customers!.map(customer => {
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
async function getOverdueCustomersByMonth(year: number, month: number, limit: number = 50): Promise<CustomerWithDetails[]> {
  await ensureCacheLoaded();
  const monthlyData = cache.usage_monthly!.filter(
    record => record.year === year && record.month === month
  );
  const overdueIds = cache.company_settings!
    .filter(s => s.payment_overdue)
    .map(s => s.customer_id);

  const customersWithUsage = cache.customers!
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
async function getTopCustomersByDailyUsage(date: string, limit: number = 10): Promise<CustomerWithDetails[]> {
  await ensureCacheLoaded();
  const dailyData = cache.usage_daily!.filter(
    record => record.usage_date === date
  );

  const customersWithUsage = cache.customers!.map(customer => {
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
async function getTopCustomersByYearlyUsage(year: number, limit: number = 10): Promise<CustomerWithDetails[]> {
  await ensureCacheLoaded();
  const yearlyData = cache.usage_yearly!.filter(
    record => record.year === year
  );

  const customersWithUsage = cache.customers!.map(customer => {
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
async function getActiveCustomersTop(limit: number = 10): Promise<CustomerWithDetails[]> {
  await ensureCacheLoaded();
  return cache.customers!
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
export async function getConsolidatedMonthlyUsage(
  customerId: string,
  year: number,
  month: number
): Promise<number> {
  await ensureCacheLoaded();
  const usage = cache.usage_monthly!.find(
    record => record.customer_id === customerId && record.year === year && record.month === month
  );
  return usage?.usage_amount || 0;
}

// 통합된 주별 사용량 조회 (월별 데이터로 추정)
// 주간 통합 사용량 로직 제거

// 통합된 일별 사용량 조회
export async function getConsolidatedDailyUsage(
  customerId: string,
  targetDate: string
): Promise<number> {
  await ensureCacheLoaded();
  const usage = cache.usage_daily!.find(
    record => record.customer_id === customerId && record.usage_date === targetDate
  );
  return usage?.usage_amount || 0;
}