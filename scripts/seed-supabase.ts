import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';
import customers from '../data/customers.json';
import companySettings from '../data/company_settings.json';
import usageYearly from '../data/usage_yearly.json';
import usageMonthly from '../data/usage_monthly.json';
import usageDaily from '../data/usage_daily.json';
import interviewRecords from '../data/records_interviews.json';
import customerCharacteristics from '../data/records_characteristics.json';
import customerIssues from '../data/records_issues.json';

type TableName =
  | 'customers'
  | 'company_settings'
  | 'usage_yearly'
  | 'usage_monthly'
  | 'usage_daily'
  | 'interview_records'
  | 'customer_characteristics'
  | 'customer_issues';

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`환경변수 ${name} 가 설정되지 않았습니다.`);
  }
  return value;
}

async function upsertBatch<T extends Record<string, unknown>>(
  supabase: ReturnType<typeof createClient>,
  table: TableName,
  rows: T[],
  conflictTarget: string
): Promise<void> {
  if (rows.length === 0) return;

  // Supabase 제한 방지를 위해 청크 업서트
  const CHUNK_SIZE = 1000;
  for (let i = 0; i < rows.length; i += CHUNK_SIZE) {
    const chunk = rows.slice(i, i + CHUNK_SIZE);
    const { error } = await supabase
      .from(table)
      .upsert(chunk as any, { onConflict: conflictTarget })
      .select('id')
      .limit(1);
    if (error) {
      throw new Error(`[${table}] 업서트 실패: ${error.message}`);
    }
  }
}

async function main() {
  const SUPABASE_URL = requireEnv('SUPABASE_URL');
  const SUPABASE_SERVICE_ROLE_KEY = requireEnv('SUPABASE_SERVICE_ROLE_KEY');

  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false }
  });

  console.log('시드 시작');

  // 1) customers
  await upsertBatch(supabase, 'customers', customers as any[], 'id');
  console.log('customers 업서트 완료');

  // 2) company_settings
  await upsertBatch(supabase, 'company_settings', companySettings as any[], 'id');
  console.log('company_settings 업서트 완료');

  // 3) usage_yearly
  await upsertBatch(supabase, 'usage_yearly', usageYearly as any[], 'id');
  console.log('usage_yearly 업서트 완료');

  // 4) usage_monthly
  await upsertBatch(supabase, 'usage_monthly', usageMonthly as any[], 'id');
  console.log('usage_monthly 업서트 완료');

  // 5) usage_daily
  await upsertBatch(supabase, 'usage_daily', usageDaily as any[], 'id');
  console.log('usage_daily 업서트 완료');

  // 6) interview_records
  await upsertBatch(supabase, 'interview_records', interviewRecords as any[], 'id');
  console.log('interview_records 업서트 완료');

  // 7) customer_characteristics
  await upsertBatch(supabase, 'customer_characteristics', customerCharacteristics as any[], 'id');
  console.log('customer_characteristics 업서트 완료');

  // 8) customer_issues
  await upsertBatch(supabase, 'customer_issues', customerIssues as any[], 'id');
  console.log('customer_issues 업서트 완료');

  console.log('시드 완료');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});


