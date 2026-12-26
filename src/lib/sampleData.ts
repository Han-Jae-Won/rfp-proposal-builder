import type { DraftStepResult, OutlineStepResult, ParseStepResult } from '../types/schema';

export const SAMPLE_RFP_TITLE = '2026년 지역 소상공인 AI 디지털 전환 통합 지원 플랫폼 구축';

export const SAMPLE_RFP_TEXT = `[제안요청서(RFP) 요약 발췌]

1. 사업 개요
- 사업명: 2026년 지역 소상공인 AI 디지털 전환 통합 지원 플랫폼 구축
- 발주기관: 한국지역상권진흥원
- 사업 예산: 금 280,000,000원 (VAT 포함)
- 사업 기간: 계약일로부터 6개월

2. 평가 기준 및 배점표 (총 100점)
- 기술평가 80점 (정성평가 70점, 정량평가 10점) / 가격평가 20점
  · 사업 이해도 및 추진 전략: 15점
  · 기능 구현 방안(AI 상권·마케팅 자동화): 25점
  · 성능·안정성 및 확장성: 15점
  · 정보보안 및 개인정보 보호: 15점
  · 프로젝트 관리·품질·유지보수: 10점

3. 상세 요구사항
- SFR-001 (기능, 배점 15점): AI 기반 상권·매출 진단 리포트 자동 생성
  소상공인이 사업장 업종·위치를 입력하면 공공 상권데이터와 매출 추이를 분석해 월간 실행 과제를 자동 생성할 것.
- SFR-002 (기능, 배점 10점): 맞춤형 홍보 콘텐츠 초안 생성기
  SNS·블로그·전단지용 문구를 업종별 톤앤매너에 맞춰 3종 이상 생성하고 수정·다운로드할 수 있을 것.
- PER-001 (성능, 배점 15점): 동시접속 처리 및 응답시간 준수
  동시접속 500명 환경에서 일반 조회 API 응답시간 2초 이내, AI 리포트 생성 요청 대기시간 10초 이내를 보장할 것.
- SER-001 (보안, 배점 15점): 개인정보 암호화 및 접근통제
  개인정보보호법 및 공공기관 정보보안 지침에 따라 저장·전송 구간 암호화(AES-256/TLS 1.3), 역할 기반 접근제어(RBAC)를 적용할 것.
- PMR-001 (관리, 배점 10점): 사업 수행 관리 및 시범 운영
  착수/중간/완료 보고 체계를 수립하고, 관내 소상공인 50개 점포 대상 4주 시범 운영 및 만족도 조사를 실시할 것.
- QUR-001 (품질, 배점 15점): 장애 대응 및 교육·기술 이전 계획
  오픈 후 1년간 무상 하자보수, 주요 장애 4시간 이내 복구 SLA, 관리자·소상공인 대상 온·오프라인 매뉴얼 및 교육을 제공할 것.`;

export const SAMPLE_PARSE_RESPONSE: ParseStepResult = {
  project_info: {
    title: '2026년 지역 소상공인 AI 디지털 전환 통합 지원 플랫폼 구축',
    agency: '한국지역상권진흥원',
    budget_text: '2억 8,000만 원 (VAT 포함)',
    period_text: '계약일로부터 6개월',
  },
  requirements: [
    {
      req_code: 'SFR-001',
      category: '기능',
      title: 'AI 기반 상권·매출 진단 리포트 자동 생성',
      description: '업종·위치 입력 시 공공 상권데이터와 매출 추이를 분석해 월간 실행 과제를 자동 생성',
      weight_score: 15,
    },
    {
      req_code: 'SFR-002',
      category: '기능',
      title: '맞춤형 홍보 콘텐츠 초안 생성기',
      description: 'SNS·블로그·전단지 문구를 업종별 톤앤매너에 맞춰 3종 이상 생성 및 수정·다운로드 지원',
      weight_score: 10,
    },
    {
      req_code: 'PER-001',
      category: '성능',
      title: '동시접속 처리 및 응답시간 준수',
      description: '동시접속 500명 기준 일반 API 2초 이내, AI 리포트 요청 대기 10초 이내 보장',
      weight_score: 15,
    },
    {
      req_code: 'SER-001',
      category: '보안',
      title: '개인정보 암호화 및 접근통제',
      description: 'AES-256/TLS 1.3 암호화 및 역할 기반 접근제어(RBAC) 적용으로 공공 보안 지침 준수',
      weight_score: 15,
    },
    {
      req_code: 'PMR-001',
      category: '관리',
      title: '사업 수행 관리 및 시범 운영',
      description: '착수·중간·완료 보고 체계 및 50개 점포 대상 4주 시범 운영·만족도 조사 수행',
      weight_score: 10,
    },
    {
      req_code: 'QUR-001',
      category: '품질',
      title: '장애 대응 및 교육·기술 이전 계획',
      description: '1년 무상 하자보수, 주요 장애 4시간 이내 복구 SLA, 관리자·점포주 교육 매뉴얼 제공',
      weight_score: 15,
    },
  ],
};

export const SAMPLE_OUTLINE_RESPONSE: OutlineStepResult = {
  sections: [
    {
      order_index: 1,
      title: '1. 사업 이해 및 추진 전략',
      linked_req_ids: ['SFR-001', 'SFR-002'],
      research_keywords: ['소상공인 디지털 전환 지원 정책', '지역상권 공공데이터 API 현황', '지자체 유사 플랫폼 성과 사례'],
      must_include: '지역 소상공인의 실제 디지털 전환 장벽과 본 사업의 기대효과를 정량 지표와 함께 연결해 제시할 것',
    },
    {
      order_index: 2,
      title: '2. 핵심 기능 구현 방안 (AI 진단·홍보 생성)',
      linked_req_ids: ['SFR-001', 'SFR-002'],
      research_keywords: ['공공 상권분석 모델 사례', '소상공인 마케팅 생성형 AI 가이드', 'UX 접근성 지침(WCAG)'],
      must_include: '배점 비중이 가장 높은(25점) 영역으로, 입력→분석→리포트/콘텐츠 생성의 화면 흐름과 예외 처리 방안을 구체화할 것',
    },
    {
      order_index: 3,
      title: '3. 시스템 아키텍처 및 성능·안정성 확보 방안',
      linked_req_ids: ['PER-001'],
      research_keywords: ['비동기 큐 기반 AI 처리 아키텍처', '동시접속 500명 부하테스트(k6/JMeter)', '클라우드 오토스케일링'],
      must_include: '일반 API 2초 이내, AI 리포트 대기 10초 이내를 증명할 부하테스트 계획과 병목 대응 방안을 명시할 것',
    },
    {
      order_index: 4,
      title: '4. 정보보안 및 개인정보 보호 체계',
      linked_req_ids: ['SER-001'],
      research_keywords: ['개인정보보호법 안전성 확보조치 기준', 'CSAP 클라우드 보안인증', 'RBAC 접근통제 매트릭스'],
      must_include: '저장/전송 암호화 규격(AES-256, TLS 1.3)과 권한 분리·로그 감사 체계를 표로 명확히 제시할 것',
    },
    {
      order_index: 5,
      title: '5. 사업 수행 관리·시범 운영 및 품질·유지보수',
      linked_req_ids: ['PMR-001', 'QUR-001'],
      research_keywords: ['공공 SW사업 감리·보고 절차', '시범 운영 KPI 설문 지표', '장애 등급별 복구 SLA 기준'],
      must_include: '6개월 WBS 일정, 50개 점포 시범 운영 리스크 대응, 4시간 이내 복구 SLA 체계를 구체화할 것',
    },
  ],
};

export function getSampleDraftForSection(sectionTitle: string, linkedReqIds: string[]): DraftStepResult {
  const reqBadges = linkedReqIds.length > 0 ? linkedReqIds.join(', ') : '일반';
  return {
    draft_content: `### 1. 추진 배경 및 핵심 목표

- **대상 영역:** ${sectionTitle} (연계 요구사항: ${reqBadges})
- **핵심 전략:** 비전문 소상공인도 별도 교육 없이 **3단계 이내의 간단한 입력**으로 결과를 확인할 수 있는 경량·신뢰 중심의 서비스를 구현합니다.
- **차별화 포인트:** 단순 요약이 아닌 **공공 기준 데이터 + 실행 가능한 월간 체크리스트** 형태로 결과를 구조화하여 현장 활용도를 극대화합니다.

### 2. 세부 구현 및 실행 방안

| 구분 | 적용 방안 | 기대 효과 | 검증 기준 |
| :--- | :--- | :--- | :--- |
| **구조 설계** | 요구사항별 모듈 분리 및 표준 JSON 인터페이스 적용 | 유지보수 용이성 및 기능 확장성 확보 | 단계별 산출물 검수 |
| **성능·품질** | 비동기 작업 큐 및 캐싱 전략 기반 응답 최적화 | 피크 시간대 안정적 서비스 제공 | 부하테스트 리포트 |
| **보안·준수** | 최소 권한 원칙(RBAC) 및 전송·저장 구간 암호화 적용 | 공공 정보보안 지침 상시 준수 | 취약점 점검 결과 |

### 3. 리스크 대응 및 성과 관리

1. **사전 검증:** 개발 중반부 프로토타입 점검을 통해 발주기관 실무자 피드백을 조기 반영합니다.
2. **예외 복구:** 외부 데이터 지연·오류 시 재시도 및 대체 안내 화면을 제공하여 업무 중단을 방지합니다.
3. **정량 지표:** 응답시간 준수율, 시범 점포 만족도, 요구사항 충족률(100%)을 월간 보고로 투명하게 공유합니다.`,
    covered_req_ids: linkedReqIds,
    missing_notes:
      '• 우리 팀의 실제 유사 수행 실적(기관명, 기간, 성과 수치) 추가 필요\n• 투입 인력 프로필(관련 자격·경력 연수) 및 증빙 서류 번호 기입 필요',
  };
}
