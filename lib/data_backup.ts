import { Customer, DailyUsage, WeeklyUsage, MonthlyUsage, DashboardStats, SearchParams, TopViewType, TopViewInfo } from './types';
import customersData from '../data/customers.json';
import financialData from '../data/company-financials.json';
import dailyUsageData from '../data/daily-usage.json';
import weeklyUsageData from '../data/weekly-usage.json';
import monthlyUsageData from '../data/monthly-usage.json';

// Financial data interface for the imported JSON
interface CompanyFinancial {
  id: string;
  customerCode: string;
  companyName: string;
  propertyType?: 'lease' | 'owned';
  landOwner?: 'individual' | 'corporation';
  mortgage?: boolean;
  maxBondAmount?: string;
  creditRating?: string;
  watchGrade?: string;
  cashFlowGrade?: string;
  financialRatios?: any;
  notes?: string;
}

// 고객 데이터와 재무 데이터를 조인하는 함수
export function joinCustomerWithFinancials(customer: Customer): Customer {
  const financial = (financialData as CompanyFinancial[]).find(
    f => f.customerCode === customer.customerCode
  );
  
  if (financial) {
    return {
      ...customer,
      propertyType: financial.propertyType,
      landOwner: financial.landOwner,
      mortgage: financial.mortgage,
      maxBondAmount: financial.maxBondAmount,
      creditRating: financial.creditRating,
      watchGrade: financial.watchGrade,
      cashFlowGrade: financial.cashFlowGrade,
      financialRatios: financial.financialRatios,
      notes: financial.notes,
    };
  }
  
  return customer;
}

// 여러 고객 데이터와 재무 데이터를 조인하는 함수
export function joinCustomersWithFinancials(customers: Customer[]): Customer[] {
  return customers.map(joinCustomerWithFinancials);
}

// 특정 고객코드의 재무 정보 가져오기
export function getFinancialDataByCustomerCode(customerCode: string): CompanyFinancial | undefined {
  return (financialData as CompanyFinancial[]).find(f => f.customerCode === customerCode);
}

// 같은 회사명을 가진 고객들을 통합하는 함수
export function consolidateCustomers(customers: Customer[]): Customer[] {
  const customerMap = new Map<string, Customer[]>();
  
  // 회사명별로 그룹화
  customers.forEach(customer => {
    const companyName = customer.companyName;
    if (!customerMap.has(companyName)) {
      customerMap.set(companyName, []);
    }
    customerMap.get(companyName)!.push(customer);
  });
  
  const consolidatedCustomers: Customer[] = [];
  
  // 각 회사별로 통합
  customerMap.forEach((companyCustomers, companyName) => {
    if (companyCustomers.length === 1) {
      // 단일 레코드는 그대로 추가
      consolidatedCustomers.push(companyCustomers[0]);
    } else {
      // 여러 레코드가 있는 경우 통합
      const firstCustomer = companyCustomers[0];
      const steamTypes = companyCustomers.map(c => c.steamType);
      const hasHigh = steamTypes.includes('high');
      const hasLow = steamTypes.includes('low');
      
      const consolidatedCustomer: Customer = {
        ...firstCustomer,
        // 고압과 저압이 모두 있으면 'both', 아니면 원래 값 유지
        steamType: (hasHigh && hasLow) ? 'both' as any : firstCustomer.steamType,
        // 메타 정보 추가
        steamTypes: steamTypes,
        customerCodes: companyCustomers.map(c => c.customerCode),
        id: companyCustomers.map(c => c.id).join(','), // 여러 ID를 조합
      } as any;
      
      consolidatedCustomers.push(consolidatedCustomer);
    }
  });
  
  return consolidatedCustomers;
}

// 고객 데이터 가져오기 (재무 데이터 포함)
export function getCustomers(params?: SearchParams): Customer[] {
  let customers = joinCustomersWithFinancials(consolidateCustomers(customersData as Customer[]));

  if (params) {
    // 검색 필터링
    if (params.query) {
      const query = params.query.toLowerCase();
      customers = customers.filter(customer =>
        customer.companyName.toLowerCase().includes(query) ||
        customer.customerCode.toLowerCase().includes(query) ||
        customer.representative.toLowerCase().includes(query) ||
        customer.email.toLowerCase().includes(query)
      );
    }

    // 상태 필터링
    if (params.status) {
      customers = customers.filter(customer => customer.status === params.status);
    }

    // 증기 타입 필터링
    if (params.steamType) {
      customers = customers.filter(customer => customer.steamType === params.steamType);
    }

    // 정렬
    if (params.sortBy) {
      customers.sort((a, b) => {
        const order = params.sortOrder === 'desc' ? -1 : 1;
        switch (params.sortBy) {
          case 'companyName':
            return a.companyName.localeCompare(b.companyName) * order;
          case 'customerCode':
            return a.customerCode.localeCompare(b.customerCode) * order;
          case 'contractDate':
            return new Date(a.contractDate).getTime() - new Date(b.contractDate).getTime() * order;
          default:
            return 0;
        }
      });
    }

    // 페이지네이션
    if (params.page && params.limit) {
      const start = (params.page - 1) * params.limit;
      const end = start + params.limit;
      customers = customers.slice(start, end);
    }
  }

  return customers;
}

// 특정 고객 정보 가져오기 (재무 데이터 포함)
export function getCustomerById(customerId: string): Customer | undefined {
  const customer = customersData.find(customer => customer.id === customerId) as Customer;
  return customer ? joinCustomerWithFinancials(customer) : undefined;
}

// 통합된 고객의 월별 사용량 가져오기 (여러 ID의 사용량 합산)
export function getConsolidatedMonthlyUsage(
  customerId: string,
  year: number,
  month: number
): number {
  const customerIds = customerId.includes(',') ? customerId.split(',') : [customerId];
  let totalUsage = 0;
  
  customerIds.forEach(id => {
    const usage = (monthlyUsageData as MonthlyUsage[]).filter(
      record => record.customerId === id && record.year === year && record.month === month
    );
    totalUsage += usage.reduce((sum, record) => sum + record.usage, 0);
  });
  
  return totalUsage;
}

// 통합된 고객의 주별 사용량 가져오기
export function getConsolidatedWeeklyUsage(
  customerId: string,
  year: number,
  month: number,
  week: number
): number {
  const customerIds = customerId.includes(',') ? customerId.split(',') : [customerId];
  let totalUsage = 0;
  
  customerIds.forEach(id => {
    const usage = (weeklyUsageData as WeeklyUsage[]).filter(
      record => record.customerId === id && record.year === year && record.month === month && record.week === week
    );
    totalUsage += usage.reduce((sum, record) => sum + record.usage, 0);
  });
  
  return totalUsage;
}

// 특정 고객의 주별 사용량 가져오기
export function getWeeklyUsageByCustomer(
  customerId: string,
  year?: number,
  month?: number
): WeeklyUsage[] {
  let usage = (weeklyUsageData as WeeklyUsage[]).filter(record => record.customerId === customerId);
  
  if (year) {
    usage = usage.filter(record => record.year === year);
  }
  
  if (month) {
    usage = usage.filter(record => record.month === month);
  }
  
  return usage.sort((a, b) => {
    if (a.year !== b.year) return a.year - b.year;
    if (a.month !== b.month) return a.month - b.month;
    return a.week - b.week;
  });
}

// 사용 가능한 년월 목록 가져오기
export function getAvailableMonths(): { year: number, month: number, label: string }[] {
  const monthlyData = monthlyUsageData as MonthlyUsage[];
  const uniqueMonths = new Set<string>();
  
  monthlyData.forEach(record => {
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
      if (a.year !== b.year) return b.year - a.year; // 최신년도 먼저
      return b.month - a.month; // 최신월 먼저
    });
}

// 사용 가능한 주차 목록 가져오기
export function getAvailableWeeks(): { year: number, month: number, week: number, label: string }[] {
  const weeklyData = weeklyUsageData as WeeklyUsage[];
  const uniqueWeeks = new Set<string>();
  
  weeklyData.forEach(record => {
    uniqueWeeks.add(`${record.year}-${record.month}-${record.week}`);
  });
  
  return Array.from(uniqueWeeks)
    .map(weekKey => {
      const [year, month, week] = weekKey.split('-').map(Number);
      return {
        year,
        month,
        week,
        label: `${year}년 ${month}월 ${week}주차`
      };
    })
    .sort((a, b) => {
      if (a.year !== b.year) return b.year - a.year; // 최신년도 먼저
      if (a.month !== b.month) return b.month - a.month; // 최신월 먼저
      return b.week - a.week; // 최신주차 먼저
    });
}

// 사용 가능한 일자 목록 가져오기 (8월만 일별 데이터가 있으므로)
export function getAvailableDays(): { year: number, month: number, day: number, date: string, label: string }[] {
  const dailyData = dailyUsageData as DailyUsage[];
  const uniqueDates = new Set<string>();
  
  dailyData.forEach(record => {
    uniqueDates.add(record.date);
  });
  
  return Array.from(uniqueDates)
    .map(dateStr => {
      const date = new Date(dateStr);
      return {
        year: date.getFullYear(),
        month: date.getMonth() + 1,
        day: date.getDate(),
        date: dateStr,
        label: `2025년 8월 ${date.getDate()}일`
      };
    })
    .sort((a, b) => b.date.localeCompare(a.date)); // 최신일 먼저
}

// 통합된 고객의 일별 사용량 가져오기
export function getConsolidatedDailyUsage(
  customerId: string,
  targetDate: string
): number {
  const customerIds = customerId.includes(',') ? customerId.split(',') : [customerId];
  let totalUsage = 0;
  
  customerIds.forEach(id => {
    const usage = (dailyUsageData as DailyUsage[]).filter(
      record => record.customerId === id && record.date === targetDate
    );
    totalUsage += usage.reduce((sum, record) => sum + record.usage, 0);
  });
  
  return totalUsage;
}

// 특정 고객의 일별 사용량 가져오기
export function getDailyUsageByCustomer(
  customerId: string,
  startDate?: string,
  endDate?: string
): DailyUsage[] {
  let usage = (dailyUsageData as DailyUsage[]).filter(record => record.customerId === customerId);

  if (startDate) {
    usage = usage.filter(record => record.date >= startDate);
  }

  if (endDate) {
    usage = usage.filter(record => record.date <= endDate);
  }

  return usage.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
}

// 특정 고객의 월별 사용량 가져오기
export function getMonthlyUsageByCustomer(customerId: string): MonthlyUsage[] {
  return (monthlyUsageData as MonthlyUsage[])
    .filter(record => record.customerId === customerId)
    .sort((a, b) => {
      const dateA = a.year * 100 + a.month;
      const dateB = b.year * 100 + b.month;
      return dateA - dateB;
    });
}

// 특정 날짜의 전체 사용량 통계
export function getDailyStats(date: string): DashboardStats {
  const dailyData = (dailyUsageData as DailyUsage[]).filter(record => record.date === date);
  const totalUsage = dailyData.reduce((sum, record) => sum + record.usage, 0);
  const activeCustomers = new Set(dailyData.map(record => record.customerId)).size;

  return {
    totalCustomers: customersData.length,
    activeCustomers,
    totalDailyUsage: totalUsage,
    totalMonthlyUsage: 0, // 월별 데이터는 별도 계산
    averageDailyUsage: activeCustomers > 0 ? totalUsage / activeCustomers : 0,
  };
}

// 월별 전체 사용량 통계
export function getMonthlyStats(year: number, month: number): DashboardStats {
  const monthlyData = (monthlyUsageData as MonthlyUsage[]).filter(
    record => record.year === year && record.month === month
  );
  const totalUsage = monthlyData.reduce((sum, record) => sum + record.usage, 0);
  const activeCustomers = monthlyData.filter(record => record.usage > 0).length;

  return {
    totalCustomers: customersData.length,
    activeCustomers,
    totalDailyUsage: 0,
    totalMonthlyUsage: totalUsage,
    averageDailyUsage: activeCustomers > 0 ? totalUsage / activeCustomers : 0,
  };
}

// 최근 사용량 추세 데이터 (차트용)
export function getUsageTrend(customerId: string, days: number = 30) {
  const endDate = new Date('2025-08-24'); // 현재 데이터의 마지막 날짜
  const startDate = new Date(endDate);
  startDate.setDate(startDate.getDate() - days + 1);

  const usage = getDailyUsageByCustomer(
    customerId,
    startDate.toISOString().split('T')[0],
    endDate.toISOString().split('T')[0]
  );

  return usage.map(record => ({
    date: record.date,
    usage: record.usage,
  }));
}

// 고객 랭킹 (사용량 기준)
export function getCustomerRanking(year: number, month: number, limit: number = 10) {
  const monthlyData = (monthlyUsageData as MonthlyUsage[]).filter(
    record => record.year === year && record.month === month
  );

  const customerUsageMap = new Map<string, number>();
  monthlyData.forEach(record => {
    customerUsageMap.set(record.customerId, record.usage);
  });

  const sortedCustomers = Array.from(customerUsageMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit);

  return sortedCustomers.map(([customerId, usage]) => {
    const customer = getCustomerById(customerId);
    return {
      customerId,
      customerCode: customer?.customerCode || '',
      companyName: customer?.companyName || '',
      usage,
    };
  });
}

// 신용등급별 고객 필터링
export function getCustomersByCreditRating(creditRating: string): Customer[] {
  return getCustomers().filter(customer => customer.creditRating === creditRating);
}

// Watch 등급별 고객 필터링
export function getCustomersByWatchGrade(watchGrade: string): Customer[] {
  return getCustomers().filter(customer => customer.watchGrade === watchGrade);
}

// 현금흐름등급별 고객 필터링
export function getCustomersByCashFlowGrade(cashFlowGrade: string): Customer[] {
  return getCustomers().filter(customer => customer.cashFlowGrade === cashFlowGrade);
}

// 부동산 유형별 고객 필터링
export function getCustomersByPropertyType(propertyType: 'lease' | 'owned'): Customer[] {
  return getCustomers().filter(customer => customer.propertyType === propertyType);
}

// 근저당권 유무별 고객 필터링
export function getCustomersByMortgage(hasMortgage: boolean): Customer[] {
  return getCustomers().filter(customer => customer.mortgage === hasMortgage);
}

// 재무비율 평가별 고객 필터링 (특정 비율에 대해)
export function getCustomersByFinancialEvaluation(
  ratioType: keyof Customer['financialRatios'], 
  evaluation: 'excellent' | 'good' | 'average' | 'poor' | 'critical'
): Customer[] {
  return getCustomers().filter(customer => {
    const ratio = customer.financialRatios?.[ratioType];
    return ratio && ratio.evaluation === evaluation;
  });
}

// TOP 10 뷰 타입 정보 리스트
export const TOP_VIEW_INFO_LIST: TopViewInfo[] = [
  {
    type: 'monthly-total',
    title: '월별 총 사용량 TOP 10',
    description: '선택한 월의 전체 사용량 상위 10개사',
    icon: 'BarChart3'
  },
  {
    type: 'monthly-high',
    title: '월별 고압증기 사용량 TOP 10',
    description: '고압증기 공급 업체들의 월별 사용량 상위 10개사',
    icon: 'Zap'
  },
  {
    type: 'monthly-low',
    title: '월별 저압증기 사용량 TOP 10',
    description: '저압증기 공급 업체들의 월별 사용량 상위 10개사',
    icon: 'Droplet'
  },
  {
    type: 'daily-total',
    title: '일별 총 사용량 TOP 10',
    description: '선택한 일자의 전체 사용량 상위 10개사',
    icon: 'Calendar'
  },
  {
    type: 'weekly-total',
    title: '주별 총 사용량 TOP 10',
    description: '선택한 주의 전체 사용량 상위 10개사',
    icon: 'TrendingUp'
  },
  {
    type: 'yearly-total',
    title: '연간 누적 사용량 TOP 10',
    description: '올해 누적 사용량 상위 10개사',
    icon: 'Trophy'
  },
  {
    type: 'active-customers',
    title: '최근 활성 고객사',
    description: '계약 상태가 활성화된 주요 고객사',
    icon: 'Users'
  }
];

// TOP 10 뷰 타입별 데이터 조회
export function getTopCustomersByType(
  viewType: TopViewType,
  year: number = 2025,
  month: number = 8,
  week?: number,
  date?: string,
  limit: number = 10
) {
  const allCustomers = consolidateCustomers(joinCustomersWithFinancials(customersData as Customer[]));
  
  switch (viewType) {
    case 'monthly-total':
      return getTopCustomersByMonthlyUsage(year, month, limit);
    
    case 'monthly-high':
      return getTopCustomersByMonthlyUsage(year, month, limit, ['high', 'both']);
    
    case 'monthly-low':
      return getTopCustomersByMonthlyUsage(year, month, limit, ['low', 'both']);
    
    case 'daily-total':
      if (!date) return [];
      return getTopCustomersByDailyUsage(date, limit);
    
    case 'weekly-total':
      if (!week) return [];
      return getTopCustomersByWeeklyUsage(year, month, week, limit);
    
    case 'yearly-total':
      return getTopCustomersByYearlyUsage(year, limit);
    
    case 'active-customers':
      return getActiveCustomersTop(limit);
    
    default:
      return [];
  }
}

// 월별 사용량 기준 TOP (증기 타입 필터 추가)
function getTopCustomersByMonthlyUsage(
  year: number, 
  month: number, 
  limit: number = 10,
  steamTypes?: ('high' | 'low' | 'both')[]
) {
  const allCustomers = consolidateCustomers(joinCustomersWithFinancials(customersData as Customer[]));
  const monthlyData = (monthlyUsageData as MonthlyUsage[]).filter(
    record => record.year === year && record.month === month
  );

  let customersWithUsage = allCustomers.map(customer => {
    const customerIds = customer.id.includes(',') 
      ? customer.id.split(',') 
      : [customer.id];
    
    const totalUsage = customerIds.reduce((sum, id) => {
      const usage = monthlyData.find(record => record.customerId === id);
      return sum + (usage?.usage || 0);
    }, 0);
    
    return {
      ...customer,
      currentUsage: totalUsage
    };
  });

  // 증기 타입 필터링
  if (steamTypes) {
    customersWithUsage = customersWithUsage.filter(customer => 
      steamTypes.includes(customer.steamType)
    );
  }

  return customersWithUsage
    .filter(c => c.currentUsage > 0)
    .sort((a, b) => b.currentUsage - a.currentUsage)
    .slice(0, limit);
}

// 일별 사용량 기준 TOP
function getTopCustomersByDailyUsage(date: string, limit: number = 10) {
  const allCustomers = consolidateCustomers(joinCustomersWithFinancials(customersData as Customer[]));
  const dailyData = (dailyUsageData as DailyUsage[]).filter(
    record => record.date === date
  );

  const customersWithUsage = allCustomers.map(customer => {
    const customerIds = customer.id.includes(',') 
      ? customer.id.split(',') 
      : [customer.id];
    
    const totalUsage = customerIds.reduce((sum, id) => {
      const usage = dailyData.find(record => record.customerId === id);
      return sum + (usage?.usage || 0);
    }, 0);
    
    return {
      ...customer,
      currentUsage: totalUsage
    };
  });

  return customersWithUsage
    .filter(c => c.currentUsage > 0)
    .sort((a, b) => b.currentUsage - a.currentUsage)
    .slice(0, limit);
}

// 주별 사용량 기준 TOP
function getTopCustomersByWeeklyUsage(year: number, month: number, week: number, limit: number = 10) {
  const allCustomers = consolidateCustomers(joinCustomersWithFinancials(customersData as Customer[]));
  const weeklyData = (weeklyUsageData as WeeklyUsage[]).filter(
    record => record.year === year && record.month === month && record.week === week
  );

  const customersWithUsage = allCustomers.map(customer => {
    const customerIds = customer.id.includes(',') 
      ? customer.id.split(',') 
      : [customer.id];
    
    const totalUsage = customerIds.reduce((sum, id) => {
      const usage = weeklyData.find(record => record.customerId === id);
      return sum + (usage?.usage || 0);
    }, 0);
    
    return {
      ...customer,
      currentUsage: totalUsage
    };
  });

  return customersWithUsage
    .filter(c => c.currentUsage > 0)
    .sort((a, b) => b.currentUsage - a.currentUsage)
    .slice(0, limit);
}

// 연간 누적 사용량 기준 TOP
function getTopCustomersByYearlyUsage(year: number, limit: number = 10) {
  const allCustomers = consolidateCustomers(joinCustomersWithFinancials(customersData as Customer[]));
  const yearlyData = (monthlyUsageData as MonthlyUsage[]).filter(
    record => record.year === year
  );

  const customerUsageMap = new Map<string, number>();
  
  yearlyData.forEach(record => {
    const current = customerUsageMap.get(record.customerId) || 0;
    customerUsageMap.set(record.customerId, current + record.usage);
  });

  const customersWithUsage = allCustomers.map(customer => {
    const customerIds = customer.id.includes(',') 
      ? customer.id.split(',') 
      : [customer.id];
    
    const totalUsage = customerIds.reduce((sum, id) => {
      return sum + (customerUsageMap.get(id) || 0);
    }, 0);
    
    return {
      ...customer,
      currentUsage: totalUsage
    };
  });

  return customersWithUsage
    .filter(c => c.currentUsage > 0)
    .sort((a, b) => b.currentUsage - a.currentUsage)
    .slice(0, limit);
}

// 활성 고객사 TOP
function getActiveCustomersTop(limit: number = 10) {
  const allCustomers = consolidateCustomers(joinCustomersWithFinancials(customersData as Customer[]));
  
  return allCustomers
    .filter(customer => customer.status === 'active')
    .sort((a, b) => new Date(b.contractDate).getTime() - new Date(a.contractDate).getTime())
    .slice(0, limit)
    .map(customer => ({
      ...customer,
      currentUsage: 0 // 활성 고객사 뷰에서는 사용량이 아닌 다른 기준
    }));
}