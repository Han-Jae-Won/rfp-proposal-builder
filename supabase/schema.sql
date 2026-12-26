-- 공공 제안서 자동 작성(RFP 기반) 서비스 Supabase / PostgreSQL 스키마
-- 설계 문서 5.3절 기준 (Human-in-the-loop prompt_jobs 큐 포함)

create extension if not exists "pgcrypto";

-- 1. projects
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  guest_token text not null,
  title text not null,
  agency text default '',
  budget_text text default '',
  period_text text default '',
  status text not null default 'draft' check (status in ('draft', 'parsed', 'outlined', 'writing', 'completed')),
  raw_rfp_text text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_projects_guest_token on public.projects(guest_token);
create index if not exists idx_projects_user_id on public.projects(user_id);

-- 2. rfp_requirements
create table if not exists public.rfp_requirements (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  req_code text not null,
  category text not null default '기능' check (category in ('기능', '성능', '보안', '관리', '품질', '기타')),
  title text not null,
  description text default '',
  weight_score numeric(6,2) not null default 0,
  is_covered boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_rfp_requirements_project_id on public.rfp_requirements(project_id);

-- 3. proposal_sections
create table if not exists public.proposal_sections (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  parent_id uuid references public.proposal_sections(id) on delete set null,
  order_index integer not null default 1,
  title text not null,
  research_keywords jsonb not null default '[]'::jsonb,
  must_include text not null default '',
  user_memo text not null default '',
  draft_content text not null default '',
  missing_notes text not null default '',
  linked_req_ids jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

create index if not exists idx_proposal_sections_project_id on public.proposal_sections(project_id);

-- 4. prompt_jobs (Human-in-the-loop 수동 큐잉 & 향후 API 자동화 워커용)
create table if not exists public.prompt_jobs (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  step text not null check (step in ('parse', 'outline', 'draft', 'check')),
  target_section_id uuid references public.proposal_sections(id) on delete set null,
  prompt_text text not null,
  raw_response text not null default '',
  status text not null default 'waiting' check (status in ('waiting', 'applied', 'error')),
  error_message text not null default '',
  created_at timestamptz not null default now(),
  applied_at timestamptz
);

create index if not exists idx_prompt_jobs_project_id on public.prompt_jobs(project_id);

-- RLS (Row Level Security) 기본 정책
alter table public.projects enable row level security;
alter table public.rfp_requirements enable row level security;
alter table public.proposal_sections enable row level security;
alter table public.prompt_jobs enable row level security;

-- 인증 사용자 또는 x-guest-token 헤더 일치 소유자만 접근 허용
create policy "projects_owner_all" on public.projects
  for all
  using (
    (auth.uid() is not null and user_id = auth.uid())
    or (guest_token = current_setting('request.headers', true)::json->>'x-guest-token')
  )
  with check (
    (auth.uid() is not null and user_id = auth.uid())
    or (guest_token = current_setting('request.headers', true)::json->>'x-guest-token')
  );

create policy "rfp_requirements_owner_all" on public.rfp_requirements
  for all
  using (
    exists (
      select 1 from public.projects p
      where p.id = project_id
      and (
        (auth.uid() is not null and p.user_id = auth.uid())
        or (p.guest_token = current_setting('request.headers', true)::json->>'x-guest-token')
      )
    )
  );

create policy "proposal_sections_owner_all" on public.proposal_sections
  for all
  using (
    exists (
      select 1 from public.projects p
      where p.id = project_id
      and (
        (auth.uid() is not null and p.user_id = auth.uid())
        or (p.guest_token = current_setting('request.headers', true)::json->>'x-guest-token')
      )
    )
  );

create policy "prompt_jobs_owner_all" on public.prompt_jobs
  for all
  using (
    exists (
      select 1 from public.projects p
      where p.id = project_id
      and (
        (auth.uid() is not null and p.user_id = auth.uid())
        or (p.guest_token = current_setting('request.headers', true)::json->>'x-guest-token')
      )
    )
  );
