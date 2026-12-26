import type {
  DraftStepResult,
  OutlineStepResult,
  ParseStepResult,
  Project,
  ProposalSection,
  RequirementCategory,
  RfpRequirement,
} from '../types/schema';

const VALID_CATEGORIES: RequirementCategory[] = ['기능', '성능', '보안', '관리', '품질', '기타'];

export function normalizeCategory(value?: string): RequirementCategory {
  if (!value) return '기타';
  const trimmed = value.trim();
  const matched = VALID_CATEGORIES.find((cat) => trimmed.includes(cat));
  return matched ?? '기타';
}

export function buildParsePrompt(rawRfpText: string): string {
  const safeText = rawRfpText.trim().slice(0, 60000);
  return `당신은 한국 공공기관 입찰 RFP 분석 전문가입니다.
아래 [RFP 원문]을 읽고 사업 개요, 평가 배점표, 요구사항 목록을 추출해 주세요.

규칙:
1. 반드시 아래 JSON 스키마만 출력하고, 앞뒤 설명이나 주석은 적지 마세요.
2. 원문에 없는 내용은 추측하지 말고 null 또는 빈 문자열("")로 두세요.
3. weight_score는 평가 배점표 기준 숫자(점)로 기입하고, 배점이 명시되지 않았으면 0으로 두세요.

출력 형식:
{
  "project_info": {
    "title": "사업명",
    "agency": "발주기관",
    "budget_text": "예산 규모",
    "period_text": "사업 기간"
  },
  "requirements": [
    {
      "req_code": "SFR-001",
      "category": "기능|성능|보안|관리|품질|기타",
      "title": "요구사항 제목",
      "description": "핵심 내용 요약",
      "weight_score": 10
    }
  ]
}

[RFP 원문]
${safeText}`;
}

export function buildOutlinePrompt(requirements: RfpRequirement[]): string {
  const compact = requirements.map((r) => ({
    req_code: r.req_code,
    category: r.category,
    title: r.title,
    description: r.description,
    weight_score: r.weight_score,
  }));

  return `아래 공공 RFP 요구사항 목록(JSON)을 바탕으로 제안서 목차와 조사 가이드를 설계해 주세요.
배점(weight_score)이 높은 항목에 더 구체적인 목차와 조사 키워드를 배치하세요.

규칙:
1. 모든 req_code가 최소 1개 이상의 목차에 연결되어야 합니다.
2. 반드시 아래 JSON 객체 형식만 출력하고, 앞뒤 설명이나 주석은 적지 마세요.
3. 각 목차마다 research_keywords는 최소 2개 이상 추천해 주세요.

출력 형식:
{
  "sections": [
    {
      "order_index": 1,
      "title": "1. 사업 이해 및 추진 전략",
      "linked_req_ids": ["SFR-001", "PMR-001"],
      "research_keywords": ["관련 법령명", "유사 공공 사례 키워드"],
      "must_include": "평가위원이 확인하려는 핵심 포인트 1~2줄"
    }
  ]
}

[요구사항 목록]
${JSON.stringify(compact, null, 2)}`;
}

export function buildDraftPrompt(
  project: Project,
  section: ProposalSection,
  linkedReqs: RfpRequirement[],
): string {
  const reqText =
    linkedReqs.length > 0
      ? linkedReqs
          .map(
            (r) =>
              `- [${r.req_code}] (${r.category}, 배점 ${r.weight_score}점) ${r.title}: ${r.description}`,
          )
          .join('\n')
      : '- (직접 연결된 요구사항 없음)';

  const keywordsText =
    section.research_keywords.length > 0
      ? section.research_keywords.join(', ')
      : '(없음)';

  const memoText = section.user_memo.trim() || '(입력된 팀 강점 메모 없음 - 일반적인 중소기업 강점 기준으로 작성)';

  return `아래 조건에 맞춰 공공 제안서의 특정 섹션 초안을 작성해 주세요.

- 사업명: ${project.title}
- 발주기관: ${project.agency || '미지정'}
- 작성할 목차: ${section.title}
- 평가 핵심 포인트: ${section.must_include || '요구사항 충실 반영 및 실현 가능성 제시'}
- 연결된 요구사항:
${reqText}
- 참고 조사 키워드: ${keywordsText}
- 우리 팀 강점/메모: ${memoText}

규칙:
1. 공공 제안서에 어울리는 개조식·설득형 어조(Markdown 소제목, 표, 글머리 기호 활용)로 작성하세요.
2. 반드시 아래 JSON 형식만 출력하고, JSON 문자열 내 줄바꿈은 \\n으로 이스케이프하세요.
3. 근거 수치가 없는 항목은 임의로 꾸며내지 말고 missing_notes에 적어 주세요.

출력 형식:
{
  "draft_content": "작성된 Markdown 초안 본문",
  "covered_req_ids": ["SFR-001"],
  "missing_notes": "추가 증빙이나 수치가 필요한 부분 메모"
}`;
}

export function buildRepairPrompt(rawResponse: string, errorMessage: string): string {
  return `아래 JSON 응답에서 파싱 오류가 발생했습니다.
내용은 바꾸지 말고, 올바른 JSON 문법(따옴표·쉼표·줄바꿈 이스케이프 \\n)으로만 수정해 다시 출력해 주세요.
앞뒤 설명이나 주석은 적지 마세요.

[오류 내용]
${errorMessage}

[원본 응답]
${rawResponse.trim().slice(0, 12000)}`;
}

export interface JsonParseOutcome<T> {
  ok: true;
  data: T;
}

export interface JsonParseFailure {
  ok: false;
  error: string;
}

export function extractAndParseJson<T>(rawText: string): JsonParseOutcome<T> | JsonParseFailure {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return { ok: false, error: '붙여넣은 응답 내용이 비어 있습니다.' };
  }

  let candidate = trimmed;

  // 1) ```json ... ``` 코드 블록이 있으면 우선 추출
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch && fenceMatch[1]) {
    candidate = fenceMatch[1].trim();
  }

  // 2) 첫 '{' ~ 마지막 '}' 구간 추출
  const firstBrace = candidate.indexOf('{');
  const lastBrace = candidate.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    candidate = candidate.slice(firstBrace, lastBrace + 1);
  } else {
    return {
      ok: false,
      error: '응답에서 JSON 객체({ ... }) 구간을 찾을 수 없습니다.',
    };
  }

  try {
    const parsed = JSON.parse(candidate) as T;
    return { ok: true, data: parsed };
  } catch (err) {
    const message = err instanceof Error ? err.message : '알 수 없는 JSON 구문 오류';
    return { ok: false, error: `JSON 파싱 오류: ${message}` };
  }
}

export function validateParseResult(data: unknown): ParseStepResult | string {
  if (!data || typeof data !== 'object') return '응답이 JSON 객체 형식이 아닙니다.';
  const obj = data as Partial<ParseStepResult>;
  if (!obj.project_info || typeof obj.project_info !== 'object') {
    return '`project_info` 항목이 누락되었습니다.';
  }
  if (!Array.isArray(obj.requirements) || obj.requirements.length === 0) {
    return '`requirements` 배열이 비어 있거나 누락되었습니다.';
  }
  return obj as ParseStepResult;
}

export function validateOutlineResult(data: unknown): OutlineStepResult | string {
  if (!data || typeof data !== 'object') return '응답이 JSON 객체 형식이 아닙니다.';
  const obj = data as Partial<OutlineStepResult>;
  if (!Array.isArray(obj.sections) || obj.sections.length === 0) {
    return '`sections` 배열이 비어 있거나 누락되었습니다.';
  }
  return obj as OutlineStepResult;
}

export function validateDraftResult(data: unknown): DraftStepResult | string {
  if (!data || typeof data !== 'object') return '응답이 JSON 객체 형식이 아닙니다.';
  const obj = data as Partial<DraftStepResult>;
  if (typeof obj.draft_content !== 'string' || !obj.draft_content.trim()) {
    return '`draft_content` 문자열이 비어 있거나 누락되었습니다.';
  }
  return obj as DraftStepResult;
}
