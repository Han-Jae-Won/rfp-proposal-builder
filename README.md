# 공공 제안서 빌더 (RFP Proposal Builder)

한국형 공공기관 제안요청서(RFP)의 **요구사항 ID와 평가 배점표**를 분석해, 누락 없는 **조사 가이드·목차·제안서 초안**을 한 번에 구성해 주는 **Human-in-the-loop(프롬프트 수동 큐잉)** 기반 웹 애플리케이션입니다.

> 설계 원문: [`docs/design-doc.md`](./docs/design-doc.md)

## 핵심 기능 (MVP)

1. **RFP 업로드 및 구조화 분석 (`1단계: parse`)**
   - PDF 드래그&드롭 업로드(최대 20MB, 100페이지) 및 텍스트 직접 입력 지원
   - 스캔 이미지 기반 PDF 감지 시 텍스트 직접 입력으로 안내
   - 사업 개요, 평가 배점 비중, 요구사항 ID 목록 검수 및 수동 추가/수정/삭제
2. **배점 기반 목차·조사 가이드 편집 (`2단계: outline`)**
   - 배점 비중이 높은 항목 중심으로 목차 트리·연계 요구사항·추천 조사 키워드 구성
   - 목차 순서 변경(위/아래), 항목 추가/삭제, 우리 팀 강점 메모 입력
3. **제안서 작성 & 누락 점검 워크스페이스 (`3단계: draft`)**
   - 좌측 목차·진행률 / 중앙 Markdown 에디터(자동 저장·미리보기) / 우측 요구사항 누락 체크리스트
   - 체크리스트 항목 클릭 시 연결된 추천 목차로 즉시 이동
4. **안전장치 3종 (API 키 없이 안전하게 동작)**
   - **자동 JSON 추출 파서**: 응답 전체를 붙여넣어도 코드 블록 또는 첫 `{` ~ 마지막 `}` 구간만 자동 추출
   - **형식 복구 프롬프트 원클릭 복사**: 파싱 실패 시 수정 요청용 프롬프트 즉시 복사
   - **샘플 RFP & 샘플 응답 자동 채우기**: 외부 LLM 호출 없이도 전체 흐름 즉시 체험
5. **문서 내보내기 & 프로젝트 관리**
   - 요구사항 추적표 포함 **Markdown(`.md`)** 및 **Word(`.docx`)** 다운로드
   - 브라우저 저장소 기반 프로젝트 이어하기·복제·삭제
   - 향후 Supabase 연동을 위한 [`supabase/schema.sql`](./supabase/schema.sql) 포함 (`projects`, `rfp_requirements`, `proposal_sections`, `prompt_jobs`)

## 실행 방법

```bash
npm install
npm run dev
```

프로덕션 빌드:

```bash
npm run build
```

## 기술 스택

- **Frontend:** React 19, TypeScript, Vite, Vanilla CSS
- **PDF 파싱:** `pdfjs-dist` (클라이언트 측 텍스트 추출)
- **문서 내보내기:** `docx`, `marked`
- **데이터 스키마:** PostgreSQL / Supabase 호환 4테이블 구조 (`localStorage` 기본 어댑터)
