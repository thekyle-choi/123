-- 고객 관리 시스템 초기 스키마
-- 실행 위치: Supabase SQL Editor 또는 supabase CLI

-- 스키마
create schema if not exists public;

-- =====================================
-- customers (고객 기본 정보)
-- =====================================
create table if not exists public.customers (
  id text primary key,
  customer_code text not null,
  company_name text not null,
  contract_date date not null,
  representative_name text not null,
  business_type text,
  business_category text,
  credit_rating text,
  phone_number text,
  steam_type text check (steam_type in ('high','low')),
  operation_type text,
  operation_location text,
  tenter_count integer not null default 0,
  status text not null check (status in ('active','inactive','closed')),
  email text,
  address text,
  business_number text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_customers_code on public.customers (customer_code);
create index if not exists idx_customers_status on public.customers (status);

-- =====================================
-- company_settings (회사 설정 정보)
-- =====================================
create table if not exists public.company_settings (
  id text primary key,
  customer_id text not null references public.customers(id) on delete cascade,
  deposit_amount numeric,
  deposit_type text,
  payment_overdue boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_company_settings_customer on public.company_settings (customer_id);
create index if not exists idx_company_settings_overdue on public.company_settings (payment_overdue);

-- =====================================
-- usage_yearly (연도별 사용량)
-- =====================================
create table if not exists public.usage_yearly (
  id text primary key,
  customer_id text not null references public.customers(id) on delete cascade,
  year integer not null,
  usage_amount numeric not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (customer_id, year)
);

create index if not exists idx_usage_yearly_customer_year on public.usage_yearly (customer_id, year);

-- =====================================
-- usage_monthly (월별 사용량)
-- =====================================
create table if not exists public.usage_monthly (
  id text primary key,
  customer_id text not null references public.customers(id) on delete cascade,
  year integer not null,
  month integer not null check (month between 1 and 12),
  usage_amount numeric not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (customer_id, year, month)
);

create index if not exists idx_usage_monthly_customer_ym on public.usage_monthly (customer_id, year, month);

-- =====================================
-- usage_daily (일별 사용량)
-- =====================================
create table if not exists public.usage_daily (
  id text primary key,
  customer_id text not null references public.customers(id) on delete cascade,
  usage_date date not null,
  usage_amount numeric not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (customer_id, usage_date)
);

create index if not exists idx_usage_daily_customer_date on public.usage_daily (customer_id, usage_date);

-- =====================================
-- interview_records (면담 기록)
-- =====================================
create table if not exists public.interview_records (
  id text primary key,
  customer_id text not null references public.customers(id) on delete cascade,
  date date not null,
  title text not null,
  importance text not null check (importance in ('low','medium','high','critical')),
  owner_name text not null,
  attendees text[] not null default '{}',
  highlights text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_interview_records_customer_date on public.interview_records (customer_id, date);

-- =====================================
-- customer_characteristics (수용가 특성)
-- =====================================
create table if not exists public.customer_characteristics (
  id text primary key,
  customer_id text not null references public.customers(id) on delete cascade,
  operation jsonb not null,
  business_traits text[] not null default '{}',
  management_points jsonb not null,
  satisfaction_scores jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_customer_characteristics_customer on public.customer_characteristics (customer_id);

-- =====================================
-- customer_issues (최근 이슈)
-- =====================================
create table if not exists public.customer_issues (
  id text primary key,
  customer_id text not null references public.customers(id) on delete cascade,
  title text not null,
  status text not null check (status in ('in_review','resolved','open')),
  date date not null,
  description text,
  owner_name text,
  expected_resolution_date date,
  resolution text,
  resolved_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_customer_issues_customer_date on public.customer_issues (customer_id, date);

-- 참고: RLS(행 보안)는 서비스 롤 키로 시드 시 필요 없음. 운영 단계에서 정책을 별도 구성 권장.


