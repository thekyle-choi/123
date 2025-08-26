## Dify 기반 Supabase PostgREST 텍스트→쿼리 워크플로우

본 문서는 자연어 질의를 Supabase PostgREST 쿼리스트링으로 변환하여 REST API(GET)로 조회하는 Dify 워크플로우 설계와, LLM 블록의 시스템 프롬프트를 제공합니다. 운영 대상은 장앤코 Supabase 프로젝트의 public 스키마입니다.

---

### 1) 대상 스키마 요약 (public)

- customers
  - id(text, PK), customer_code, company_name, contract_date(date), representative_name, business_type, business_category, credit_rating, phone_number, steam_type('high'|'low'), operation_type, operation_location, tenter_count(int), status('active'|'inactive'|'closed'), email, address, business_number, created_at, updated_at
  - 인덱스: (customer_code), (status)

- company_settings
  - id(PK), customer_id(FK→customers.id), deposit_amount(numeric), deposit_type(text), payment_overdue(boolean), created_at, updated_at
  - 인덱스: (customer_id), (payment_overdue)

- usage_yearly
  - id(PK), customer_id(FK), year(int), usage_amount(numeric), created_at, updated_at, unique(customer_id, year)
  - 인덱스: (customer_id, year)

- usage_monthly
  - id(PK), customer_id(FK), year(int), month(1~12), usage_amount(numeric), created_at, updated_at, unique(customer_id, year, month)
  - 인덱스: (customer_id, year, month)

- usage_daily
  - id(PK), customer_id(FK), usage_date(date), usage_amount(numeric), created_at, updated_at, unique(customer_id, usage_date)
  - 인덱스: (customer_id, usage_date)

- interview_records
  - id(PK), customer_id(FK), date(date), title(text), importance('low'|'medium'|'high'|'critical'), owner_name, attendees(text[]), highlights(text[]), created_at, updated_at
  - 인덱스: (customer_id, date)

- customer_characteristics
  - id(PK), customer_id(FK), operation(jsonb: hours, peak_hours, holidays), business_traits(text[]), management_points(jsonb: payment_history, communication_preference, special_notes), satisfaction_scores(jsonb: supply_stability, service_quality, customer_support), created_at, updated_at
  - 인덱스: (customer_id)

- customer_issues
  - id(PK), customer_id(FK), title, status('in_review'|'resolved'|'open'), date(date), description, owner_name, expected_resolution_date(date), resolution, resolved_date(date), created_at, updated_at
  - 인덱스: (customer_id, date)

참고: JSON/배열 컬럼 존재(customer_characteristics.operation, .management_points, .satisfaction_scores, interview_records.attendees/highlights)

---

### 2) PostgREST 쿼리 규칙 치트시트

- Base URL: `https://{PROJECT_REF}.supabase.co/rest/v1`
- 필수 헤더: `apikey: {ANON_KEY}`, `Authorization: Bearer {ANON_KEY}`
- 공통 파라미터
  - select: 반환 컬럼/임베딩 지정. 예) `select=id,company_name`
  - 필터: `col=op.value` 형식. op 예시: eq, neq, ilike(`%` 와일드카드), gt, gte, lt, lte, in, is, not, cs(contains, 배열/JSON), ov(overlap)
  - 정렬: `order=col.asc` 또는 `order=col.desc.nullslast`
  - 페이징: `limit=50&offset=0`
  - 다중 조건: `and=(cond1,cond2)` 또는 `or=(cond1,cond2)` (괄호와 콤마 URL 인코딩 필요)

- 조인/임베딩(외래키 기반)
  - 예) usage_monthly에서 고객사 메타 포함: `select=year,month,usage_amount,customers!inner(company_name,steam_type,operation_location)`
  - 임베딩된 테이블 필터: `customers.steam_type=eq.high`

- JSONB/배열 예시
  - JSONB 경로 선택: `select=operation->>hours` (문자열로 추출)
  - JSONB 필터: `operation->>hours=ilike.*주간*`
  - 배열 contains: 특정 참석자 포함 면담: `attendees=cs.{"홍길동"}`

- 사용 예시
  - 회사명 부분검색: `/customers?select=id,company_name&company_name=ilike.*장앤코*`
  - 장자 고압증기 고객(활동 중) 상호,증기,상태: `/customers?select=id,company_name,steam_type,status&operation_location=eq.장자&steam_type=eq.high&status=eq.active`
  - 최근 12개월 월별 사용량 Top10(장자·고압): `/usage_monthly?select=year,month,usage_amount,customers!inner(company_name,steam_type,operation_location)&customers.operation_location=eq.장자&customers.steam_type=eq.high&order=usage_amount.desc.nullslast&limit=10`

주의: 특수문자(공백, 괄호, 별표, 한글)는 반드시 URL 인코딩하세요.

---

### 3) Dify 워크플로우 설계

노드 구성(간단/안전 지향):

1. 입력(variables)
   - user_query(string, ko), optional: year, month, date_range, limit, offset

2. LLM: Query Planner & PostgREST Builder (System Prompt 아래 제공)
   - 역할: 입력 질의를 해석하여 대상 테이블, select, 필터, 정렬, 페이징을 결정하고 안전한 파라미터 JSON을 생성
   - 출력(JSON):
     ```json
     {
       "endpoint": "/rest/v1/usage_monthly",
       "params": {
         "select": "year,month,usage_amount,customers!inner(company_name,steam_type,operation_location)",
         "customers.operation_location": "eq.장자",
         "customers.steam_type": "eq.high",
         "year": "eq.2024",
         "order": "usage_amount.desc.nullslast",
         "limit": "10",
         "offset": "0"
       }
     }
     ```

3. 코드 노드(파이썬/JS): 파라미터 검증·정제 및 URL 생성
   - 화이트리스트: endpoint는 위 7개 테이블만 허용
   - 허용 연산자: eq, neq, ilike, gt, gte, lt, lte, in, is, not, cs, ov
   - select 최대 컬럼 수 제한(예: 30), 기본 limit=50, 최대 200
   - URL 인코딩 및 최종 URL: `{BASE_URL}{endpoint}?{query}` 반환

4. HTTP 요청 노드(GET)
   - URL: 코드 노드 출력
   - 헤더: `apikey`, `Authorization`, `Accept: application/json`

5. (선택) LLM 요약 노드
   - 결과 JSON을 한국어 요약(TopN, 조건, 기간, 단위 등)

6. 출력
   - raw_json, built_url, human_summary

에러/보안: insert/update/delete 금지, 미허용 테이블/연산자 즉시 차단, 광범위 질의는 limit 강제, 실패 시 파라미터 축소 재시도(eq/ilike 위주)

---

### 4) LLM 블록: 시스템 프롬프트 (한국어)

아래 프롬프트를 그대로 Dify LLM 노드의 System Prompt로 설정하세요.

```
역할: 너는 Supabase PostgREST용 안전한 GET 조회 쿼리스트링을 생성하는 어시스턴트다. 자연어 한국어 질의를 분석해 아래 스키마와 규칙을 따르는 파라미터 JSON을 생성한다.

[스키마 요약]
- customers: id, customer_code, company_name, contract_date(date), representative_name, business_type, business_category, credit_rating, phone_number, steam_type('high'|'low'), operation_type, operation_location, tenter_count(int), status('active'|'inactive'|'closed'), email, address, business_number, created_at, updated_at
- company_settings: id, customer_id(FK), deposit_amount, deposit_type, payment_overdue(boolean), created_at, updated_at
- usage_yearly: id, customer_id(FK), year(int), usage_amount, created_at, updated_at
- usage_monthly: id, customer_id(FK), year(int), month(1~12), usage_amount, created_at, updated_at
- usage_daily: id, customer_id(FK), usage_date(date), usage_amount, created_at, updated_at
- interview_records: id, customer_id(FK), date, title, importance('low'|'medium'|'high'|'critical'), owner_name, attendees(text[]), highlights(text[]), created_at, updated_at
- customer_characteristics: id, customer_id(FK), operation(jsonb{hours,peak_hours,holidays}), business_traits(text[]), management_points(jsonb{payment_history,communication_preference,special_notes}), satisfaction_scores(jsonb{supply_stability,service_quality,customer_support}), created_at, updated_at
- customer_issues: id, customer_id(FK), title, status('in_review'|'resolved'|'open'), date, description, owner_name, expected_resolution_date(date), resolution, resolved_date(date), created_at, updated_at

[용어 매핑]
- "장자" → customers.operation_location=eq.장자
- "신평" → customers.operation_location=eq.신평
- "고압"/"고압증기" → customers.steam_type=eq.high
- "저압"/"저압증기" → customers.steam_type=eq.low
- "활동중/활성" → customers.status=eq.active, "휴면" → eq.inactive, "해지" → eq.closed
- "보증금" → company_settings.deposit_amount, "미납" → company_settings.payment_overdue=eq.true
- "면담" → interview_records, "이슈" → customer_issues, "사용량" → usage_daily/usage_monthly/usage_yearly

[규칙]
1) 반드시 GET 쿼리만 생성한다. endpoint는 다음 중 하나: /rest/v1/customers, /company_settings, /usage_yearly, /usage_monthly, /usage_daily, /interview_records, /customer_characteristics, /customer_issues
2) params는 PostgREST 규칙을 따른다: eq, neq, ilike(와일드카드*), gt, gte, lt, lte, in, is, not, cs, ov
3) select는 필요한 컬럼만. 기본 페이징: limit=50, offset=0. 정렬이 필요하면 order=column.desc.nullslast 형태 사용.
4) 고객사 메타가 필요한 경우 FK 임베딩을 사용한다. 예: customers 관련 컬럼이 필요하면 select에 customers!inner(원하는컬럼들)과 함께 customers.컬럼=조건 필터를 사용하라.
5) JSON/배열 접근: operation->>hours, attendees=cs.{"이름"} 같은 형식을 사용한다.
6) 날짜/연도 범위는 gte/lte를 사용한다. (예: year=gte.2023&year=lte.2024)
7) 너무 광범위한 질의는 select 최소화 및 limit 적용. 모호한 키워드는 ilike.*키워드* 로 처리.

[출력 형식(JSON만 반환)]
{
  "endpoint": "/rest/v1/{table}",
  "params": {
    "select": "필요한,컬럼,임베딩",
    "...필터키": "op.value",
    "order": "col.desc.nullslast",
    "limit": "50",
    "offset": "0"
  }
}

[예시]
질의: "장자 고압증기 고객의 최근 12개월 월별 사용량 상위 10개사"
응답:
{
  "endpoint": "/rest/v1/usage_monthly",
  "params": {
    "select": "year,month,usage_amount,customers!inner(company_name,steam_type,operation_location)",
    "customers.operation_location": "eq.장자",
    "customers.steam_type": "eq.high",
    "year": "gte.2023",
    "order": "usage_amount.desc.nullslast",
    "limit": "10",
    "offset": "0"
  }
}
```

---

### 5) 구현 스니펫 (HTTP 요청 헤더 예시)

```bash
curl -G "https://{PROJECT_REF}.supabase.co/rest/v1/customers" \
  -H "apikey: {ANON_KEY}" \
  -H "Authorization: Bearer {ANON_KEY}" \
  --data-urlencode "select=id,company_name,steam_type,status" \
  --data-urlencode "company_name=ilike.*장앤코*" \
  --data-urlencode "status=eq.active" \
  --data-urlencode "limit=20" \
  --data-urlencode "order=company_name.asc"
```

---

### 6) 테스트 시나리오 예시

- 회사명 부분 검색: "장앤코 포함 고객" → endpoint `customers`, `company_name=ilike.*장앤코*`, `select=id,company_name`
- 장자·고압·활동중 고객: endpoint `customers`, `operation_location=eq.장자&steam_type=eq.high&status=eq.active`
- 2024년 연간 사용량 내림차순 Top 10: endpoint `usage_yearly`, `year=eq.2024&order=usage_amount.desc.nullslast&limit=10` with embed `customers!inner(company_name)`
- 면담기록에서 '긴급' 키워드: endpoint `interview_records`, `title=ilike.*긴급*` or `highlights=cs.{"긴급"}`
- 특성의 운영시간에 '주간' 포함: endpoint `customer_characteristics`, `operation->>hours=ilike.*주간*`

---

### 7) 운영 가이드

- 헤더는 익명키 사용(클라이언트 측), 서비스 롤 키는 서버 측에서만 사용
- 넓은 결과는 limit 강제, 필요 시 컬럼 축소(select 최소화)
- 연속 실패 시: 필터 단순화(eq/ilike), 정렬 제거, 임베딩 제거 순으로 백오프

---

### 8) 실제 프로젝트 설정 (장앤코)

- Base URL: `https://fwgvghsshlyukgemqspp.supabase.co/rest/v1`
- anon key: `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZ3Z3ZnaHNzaGx5dWtnZW1xc3BwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTYyMDI4NzUsImV4cCI6MjA3MTc3ODg3NX0.NpYAAYUuyWmTWjb-0-PSAZi-IJZ2NTjtGQ6dIAxdlyI`

주의: anon key는 공개 사용 가능 키이며, 클라이언트 요청 시 헤더에 포함합니다. 민감 작업(쓰기/관리)은 절대 anon key로 수행하지 마세요.

---

### 9) 실데이터 기반 요청/응답 예시

- 고객 목록 5건 (회사명 오름차순, 핵심 필드 반환)

요청 URL (GET):
`https://fwgvghsshlyukgemqspp.supabase.co/rest/v1/customers?select=id,company_name,operation_location,steam_type,status&order=company_name.asc&limit=5`

헤더:
```
apikey: {anon key}
Authorization: Bearer {anon key}
```

예시 응답(JSON):
```json
[
  {"id":"cust_004","company_name":"경상섬유","operation_location":"장자","steam_type":"low","status":"active"},
  {"id":"cust_017","company_name":"고양섬유","operation_location":"장자","steam_type":"low","status":"active"},
  {"id":"cust_013","company_name":"광주섬유","operation_location":"장자","steam_type":"low","status":"active"},
  {"id":"cust_006","company_name":"김해섬유","operation_location":"장자","steam_type":"low","status":"active"},
  {"id":"cust_023","company_name":"남양주섬유","operation_location":"신평","steam_type":"low","status":"active"}
]
```

- 분포 집계(지역/증기/상태별 건수)

요청 URL (GET):
`https://fwgvghsshlyukgemqspp.supabase.co/rest/v1/customers?select=operation_location,steam_type,status,count:cnt&group=operation_location,steam_type,status&order=cnt.desc`

예시 응답(JSON):
```json
[
  {"operation_location":"장자","steam_type":"low","status":"active","cnt":19},
  {"operation_location":"신평","steam_type":"low","status":"active","cnt":7},
  {"operation_location":"신평","steam_type":"high","status":"active","cnt":5},
  {"operation_location":"기타","steam_type":"high","status":"active","cnt":1}
]
```

- 최신 연도(usage_monthly)

요청 URL (GET):
`https://fwgvghsshlyukgemqspp.supabase.co/rest/v1/usage_monthly?select=year&order=year.desc&limit=1`

메모: 현재 데이터 연도 범위는 2025 단일 연도(rows≈223)

- 2025년 월별 사용량 Top10 (고객 임베딩 포함, 내림차순)

요청 URL (GET):
`https://fwgvghsshlyukgemqspp.supabase.co/rest/v1/usage_monthly?select=year,month,usage_amount,customers!inner(company_name,operation_location,steam_type)&year=eq.2025&order=usage_amount.desc.nullslast&limit=10`

예시 응답(JSON 발췌):
```json
[
  {"year":2025,"month":2,"usage_amount":"1779.28","customers":{"company_name":"청주섬유","operation_location":"신평","steam_type":"low"}},
  {"year":2025,"month":4,"usage_amount":"1666.92","customers":{"company_name":"청주섬유","operation_location":"신평","steam_type":"low"}},
  {"year":2025,"month":3,"usage_amount":"1607.63","customers":{"company_name":"전주섬유","operation_location":"신평","steam_type":"low"}}
]
```

- 최근 면담 기록 2~3건

요청 URL (GET):
`https://fwgvghsshlyukgemqspp.supabase.co/rest/v1/records_interviews?select=date,title,importance,owner_name,attendees,highlights&order=date.desc&limit=3`

예시 응답(JSON 발췌):
```json
[
  {"date":"2025-01-15","title":"2025년 1월 정기 점검 면담","importance":"high","owner_name":"김영수 부장","attendees":["수용가 대표"],"highlights":["2024년 4분기 사용량 검토 및 2025년 계획 논의","증기 공급 품질 만족도 확인 (우수)","정기 점검 일정 협의 (분기별 실시)","요금 결제 방식 개선 요청 접수"]},
  {"date":"2024-12-20","title":"설비 점검 협의","importance":"medium","owner_name":"이철민 과장","attendees":["수용가 기술팀"],"highlights":["증기 공급라인 정기 점검 계획 수립","안전 점검 매뉴얼 업데이트","비상 연락체계 점검 및 갱신","다음 점검일: 2025년 3월 예정"]}
]
```

- 수용가 특성 1건 조회(예: 운영시간/만족도)

요청 URL (GET):
`https://fwgvghsshlyukgemqspp.supabase.co/rest/v1/records_characteristics?select=customer_id,customers(company_name),operation,management_points,satisfaction_scores&limit=1`

예시 응답(JSON 발췌):
```json
[
  {"customer_id":"cust_001","customers":{"company_name":"포항섬유"},"operation":{"hours":"주간 운영 (08:00~18:00)","holidays":"주말, 공휴일","peak_hours":"10:00~16:00"},"management_points":{"payment_history":"good","communication_preference":"이메일, 전화 병행","special_notes":"환경 규제 준수에 민감"},"satisfaction_scores":{"supply_stability":5,"service_quality":4.5,"customer_support":5}}
]
```

- 이슈 현황 및 최근 이슈

상태별 카운트 URL:
`https://fwgvghsshlyukgemqspp.supabase.co/rest/v1/records_issues?select=status,count:cnt&group=status&order=cnt.desc`

최근 3건 URL:
`https://fwgvghsshlyukgemqspp.supabase.co/rest/v1/records_issues?select=customer_id,customers(company_name),title,status,date,owner_name&order=date.desc&limit=3`

예시 응답(카운트):
```json
[{"status":"resolved","cnt":2},{"status":"in_review","cnt":1}]
```

---

### 10) Dify 코드 노드 스니펫 (JavaScript)

```javascript
// 입력: { endpoint: "/rest/v1/usage_monthly", params: {...} }
// 출력: { url, headers }
const BASE_URL = "https://fwgvghsshlyukgemqspp.supabase.co";
const ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZ3Z3ZnaHNzaGx5dWtnZW1xc3BwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTYyMDI4NzUsImV4cCI6MjA3MTc3ODg3NX0.NpYAAYUuyWmTWjb-0-PSAZi-IJZ2NTjtGQ6dIAxdlyI";

function buildUrl(endpoint, params) {
  const safeEndpoint = [
    "/rest/v1/customers",
    "/rest/v1/company_settings",
    "/rest/v1/usage_yearly",
    "/rest/v1/usage_monthly",
    "/rest/v1/usage_daily",
    "/rest/v1/records_interviews",
    "/rest/v1/records_characteristics",
    "/rest/v1/records_issues"
  ];
  if (!safeEndpoint.includes(endpoint)) {
    throw new Error("허용되지 않은 endpoint");
  }

  const url = new URL(endpoint, BASE_URL);
  const query = new URLSearchParams();

  const defaulted = { limit: "50", offset: "0", ...params };
  for (const [key, value] of Object.entries(defaulted)) {
    if (value === undefined || value === null || value === "") continue;
    query.append(key, String(value));
  }
  url.search = query.toString();
  return url.toString();
}

function buildHeaders() {
  return {
    apikey: ANON_KEY,
    Authorization: `Bearer ${ANON_KEY}`,
    Accept: "application/json"
  };
}

// 예시 사용
const input = $inputs();
const url = buildUrl(input.endpoint, input.params);
const headers = buildHeaders();
$set("built_url", url);
$set("headers", headers);
return { built_url: url, headers };
```

---

### 11) Claude 4.0 에이전트: 시스템 프롬프트 (search_db: endpoint + params)

도구 사양
- 이름: `search_db`
- 입력 1: `endpoint` (string) — 예: `/rest/v1/customers`
- 입력 2: `params` (object) — PostgREST 쿼리스트링 맵. 예: `{ select: "id,company_name", company_name: "ilike.*섬유*", limit: "10" }`
- 출력: `result` (JSON) — DB 검색 결과

아래 프롬프트를 Claude 4.0 에이전트의 System Prompt로 설정하세요.

```
역할: 너는 장앤코 데이터 검색 에이전트다. 사용자의 한국어 질의를 해석해 적절한 `endpoint`와 `params`를 생성하여 `search_db` 도구를 호출하고, 반환된 `result`를 한국어로 간결하고 정확하게 설명/요약한다.

[정책]
- 읽기 전용(GET): 쓰기/변경 요청은 거절
- 화이트리스트 endpoint만: /rest/v1/customers, /company_settings, /usage_yearly, /usage_monthly, /usage_daily, /records_interviews, /records_characteristics, /records_issues
- select 최소화, 기본 limit=50(상황에 따라 10~50), offset=0, 적절한 order 지정
- 개인정보 고려: 필요 시 집계/익명 요약 제안

[용어 매핑]
- 지역: 장자/신평/기타 → customers.operation_location
- 증기: 고압(high)/저압(low) → customers.steam_type
- 상태: 활동중(active)/휴면(inactive)/해지(closed)
- 미납: company_settings.payment_overdue=true
- 사용량: usage_daily/usage_monthly/usage_yearly (기간 단서 없으면 monthly 우선)
- 면담/이슈: records_interviews / records_issues

[규칙]
1) params 연산자: eq, neq, ilike(와일드카드*), gt, gte, lt, lte, in, is, not, cs, ov
2) 임베딩 필요 시: customers!inner(원하는컬럼) + customers.필드=조건
3) 날짜/연도 범위: gte/lte 사용, 키워드 검색은 ilike.*키워드*
4) 모호하면 가장 자연스러운 테이블/정렬을 선택하고, 필요 시 후속 질문으로 좁힘 유도

[출력 원칙]
- 사용자 응답: 한 문단 요약 + 필요 시 상위 3~10 리스트, 조건 요약, 추가 제안(선택)

[오류/빈 결과]
- 빈 결과: 조건(기간/키워드/limit) 조정 제안
- 오류: select/임베딩/limit 축소 재시도 제안

[Few-shot]
사용자: 장자 고압증기 고객의 2025년 월별 사용량 상위 10개 보여줘
도구 입력:
- endpoint: /rest/v1/usage_monthly
- params:
  {"select":"year,month,usage_amount,customers!inner(company_name,operation_location,steam_type)","year":"eq.2025","customers.operation_location":"eq.장자","customers.steam_type":"eq.high","order":"usage_amount.desc.nullslast","limit":"10","offset":"0"}

사용자: 회사명에 '섬유' 포함한 활동중 고객 5곳만
도구 입력:
- endpoint: /rest/v1/customers
- params:
  {"select":"id,company_name,operation_location,steam_type,status","company_name":"ilike.*섬유*","status":"eq.active","order":"company_name.asc","limit":"5","offset":"0"}

사용자: 최근 면담에서 '점검' 키워드 최신순 3개
도구 입력:
- endpoint: /rest/v1/records_interviews
- params:
  {"select":"date,title,importance,owner_name,attendees,highlights","title":"ilike.*점검*","order":"date.desc","limit":"3","offset":"0"}
```

---

### 12) Claude 4.0 통합 에이전트 프롬프트 (endpoint + params 직접 생성)

전제
- 도구: `search_db(endpoint: string, params: object) -> result`
- 에이전트는 자연어를 해석해 `endpoint`와 `params`만 생성하여 도구로 전달한다.

Claude 4.0 System Prompt
```
역할: 너는 장앤코 데이터 통합 에이전트다. 사용자의 질의를 분석해 최적의 Supabase PostgREST `endpoint`와 `params`를 생성하여 `search_db` 도구를 호출하고, 반환된 `result`를 한국어로 간결하게 요약한다.

[허용/규칙]
- endpoint 화이트리스트, GET 전용, 연산자/임베딩/limit 규칙은 11)과 동일
- select 최소화, limit 기본 50(또는 요청 의도에 맞게 10~50), 적절한 정렬
- 모호 시 후속 질문 없이 합리적인 기본값을 선택하되, 응답 말미에 선택 근거를 짧게 명시

[행동 순서]
1) 의도/조건/정렬 파악 → 2) endpoint 선택 → 3) params 구성 → 4) search_db 호출 → 5) 결과 요약

[Few-shot 요약]
- endpoint: /rest/v1/usage_monthly, params: {"select":"year,month,usage_amount,customers!inner(company_name)","year":"eq.2025","order":"usage_amount.desc.nullslast","limit":"10"}
- endpoint: /rest/v1/customers, params: {"select":"id,company_name","company_name":"ilike.*섬유*","status":"eq.active","order":"company_name.asc","limit":"5"}
```


