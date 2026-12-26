import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { buildOutlinePrompt, validateOutlineResult } from '../lib/prompts';
import { SAMPLE_OUTLINE_RESPONSE } from '../lib/sampleData';
import type {
  OutlineStepResult,
  ProposalSection,
  RfpRequirement,
} from '../types/schema';
import { PromptModal } from './PromptModal';

interface OutlineViewProps {
  requirements: RfpRequirement[];
  sections: ProposalSection[];
  onApplyOutlineResult: (result: OutlineStepResult, rawResponse: string) => void;
  onRecordPromptError: (
    step: 'outline',
    promptText: string,
    rawResponse: string,
    errorMessage: string,
  ) => void;
  onAddSection: () => void;
  onUpdateSection: (id: string, patch: Partial<ProposalSection>) => void;
  onMoveSection: (id: string, direction: 'up' | 'down') => void;
  onDeleteSection: (id: string) => void;
  onNextStep: () => void;
}

export function OutlineView({
  requirements,
  sections,
  onApplyOutlineResult,
  onRecordPromptError,
  onAddSection,
  onUpdateSection,
  onMoveSection,
  onDeleteSection,
  onNextStep,
}: OutlineViewProps) {
  const [showPrompt, setShowPrompt] = useState(false);

  const sortedSections = useMemo(
    () => [...sections].sort((a, b) => a.order_index - b.order_index),
    [sections],
  );

  const promptText = useMemo(
    () => buildOutlinePrompt(requirements),
    [requirements],
  );

  const unlinkedReqs = useMemo(() => {
    const linked = new Set<string>();
    for (const s of sections) {
      for (const id of s.linked_req_ids) linked.add(id);
    }
    return requirements.filter((r) => !linked.has(r.req_code));
  }, [requirements, sections]);

  const weightByReqCode = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of requirements) map.set(r.req_code, r.weight_score);
    return map;
  }, [requirements]);

  function toggleReqLink(section: ProposalSection, reqCode: string) {
    const exists = section.linked_req_ids.includes(reqCode);
    const next = exists
      ? section.linked_req_ids.filter((id) => id !== reqCode)
      : [...section.linked_req_ids, reqCode];
    onUpdateSection(section.id, { linked_req_ids: next });
  }

  return (
    <div className="main-container narrow">
      <div className="page-header">
        <div>
          <h1 className="page-title">목차·조사 가이드 편집</h1>
          <p className="page-desc">
            평가 배점 비중을 반영한 제안서 목차와 필수 조사 키워드를 확정하고, 우리 팀 강점 메모를 입력하세요.
          </p>
        </div>
        <div className="header-actions">
          <button
            type="button"
            className="btn btn-soft"
            onClick={() => setShowPrompt(true)}
          >
            <Sparkles size={15} />
            목차 프롬프트 생성 / 결과 적용
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={onNextStep}
            disabled={sections.length === 0}
          >
            초안 작성 워크스페이스로
            <ArrowRight size={15} />
          </button>
        </div>
      </div>

      {unlinkedReqs.length > 0 && sections.length > 0 && (
        <div className="alert alert-warning" style={{ marginBottom: 16 }}>
          <div>
            <strong>미연결 요구사항 ({unlinkedReqs.length}건):</strong>{' '}
            {unlinkedReqs.map((r) => r.req_code).join(', ')} — 아래 목차의 요구사항 배지를 클릭해 연결해 주세요.
          </div>
        </div>
      )}

      {sortedSections.length === 0 ? (
        <div className="surface empty-state">
          <h3>아직 제안서 목차가 없습니다</h3>
          <p>
            <strong>목차 프롬프트 생성 / 결과 적용</strong> 버튼을 눌러 배점 기반 목차와 조사 키워드를
            생성하거나, 목차를 직접 추가할 수 있습니다.
          </p>
          <div className="header-actions" style={{ justifyContent: 'center' }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setShowPrompt(true)}
            >
              <Sparkles size={15} />
              목차 프롬프트 열기
            </button>
            <button type="button" className="btn" onClick={onAddSection}>
              <Plus size={15} />
              목차 직접 추가
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="section-list">
            {sortedSections.map((section, idx) => {
              const sectionWeight = section.linked_req_ids.reduce(
                (sum, code) => sum + (weightByReqCode.get(code) ?? 0),
                0,
              );

              return (
                <article key={section.id} className="outline-card">
                  <div className="outline-card-head">
                    <input
                      className="outline-title-input"
                      value={section.title}
                      onChange={(e) => onUpdateSection(section.id, { title: e.target.value })}
                      aria-label={`목차 ${idx + 1} 제목`}
                    />
                    <div className="header-actions">
                      {sectionWeight > 0 && (
                        <span className="badge badge-accent">연계 배점 {sectionWeight}점</span>
                      )}
                      <button
                        type="button"
                        className="btn btn-ghost btn-icon"
                        onClick={() => onMoveSection(section.id, 'up')}
                        disabled={idx === 0}
                        aria-label="위로 이동"
                      >
                        <ArrowUp size={15} />
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-icon"
                        onClick={() => onMoveSection(section.id, 'down')}
                        disabled={idx === sortedSections.length - 1}
                        aria-label="아래로 이동"
                      >
                        <ArrowDown size={15} />
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-icon"
                        onClick={() => onDeleteSection(section.id)}
                        aria-label="목차 삭제"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>

                  {/* Linked requirements toggle chips */}
                  <div style={{ marginBottom: 12 }}>
                    <div className="field-label" style={{ marginBottom: 6 }}>
                      연결된 요구사항 ID (클릭해 토글)
                    </div>
                    <div className="chip-row">
                      {requirements.map((req) => {
                        const active = section.linked_req_ids.includes(req.req_code);
                        return (
                          <button
                            key={req.id}
                            type="button"
                            className={`badge badge-mono ${active ? 'badge-accent' : ''}`}
                            style={{ cursor: 'pointer' }}
                            onClick={() => toggleReqLink(section, req.req_code)}
                          >
                            {req.req_code}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Research keywords & must include */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 12, marginBottom: 12 }}>
                    <div className="field">
                      <label className="field-label" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                        <Search size={13} />
                        추천 조사 키워드 (쉼표로 구분)
                      </label>
                      <input
                        className="input"
                        value={section.research_keywords.join(', ')}
                        onChange={(e) =>
                          onUpdateSection(section.id, {
                            research_keywords: e.target.value
                              .split(',')
                              .map((s) => s.trim())
                              .filter(Boolean),
                          })
                        }
                        placeholder="예: 관련 법령명, 유사 공공 사례"
                      />
                    </div>
                    <div className="field">
                      <label className="field-label">평가위원 핵심 확인 포인트</label>
                      <input
                        className="input"
                        value={section.must_include}
                        onChange={(e) =>
                          onUpdateSection(section.id, { must_include: e.target.value })
                        }
                        placeholder="평가 기준에서 강조할 1~2줄 핵심"
                      />
                    </div>
                  </div>

                  {/* Team strengths memo */}
                  <div className="field">
                    <label className="field-label">우리 팀 강점 / 보유 기술 / 사례 메모 (초안 프롬프트에 자동 반영)</label>
                    <textarea
                      className="textarea"
                      rows={2}
                      value={section.user_memo}
                      onChange={(e) => onUpdateSection(section.id, { user_memo: e.target.value })}
                      placeholder="예: 유사 지자체 프로젝트 2건 수행 경험, 자체 AI 파이프라인 보유, 4시간 내 장애 대응 체계 운영"
                    />
                  </div>
                </article>
              );
            })}
          </div>

          <div style={{ marginTop: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <button type="button" className="btn" onClick={onAddSection}>
              <Plus size={15} />
              새 목차 추가
            </button>
            <button type="button" className="btn btn-primary" onClick={onNextStep}>
              초안 작성 워크스페이스로
              <ArrowRight size={15} />
            </button>
          </div>
        </>
      )}

      {showPrompt && (
        <PromptModal
          title="2단계: 배점 기반 목차·조사 가이드 프롬프트 (outline)"
          subtitle="요구사항 배점 비중을 분석해 누락 없는 목차 트리와 조사 키워드를 JSON으로 설계합니다."
          promptText={promptText}
          sampleJsonObject={SAMPLE_OUTLINE_RESPONSE}
          validate={validateOutlineResult}
          onApply={(parsed, rawResponse) => {
            onApplyOutlineResult(parsed as OutlineStepResult, rawResponse);
            setShowPrompt(false);
          }}
          onErrorRecord={(rawResponse, errorMessage) =>
            onRecordPromptError('outline', promptText, rawResponse, errorMessage)
          }
          onClose={() => setShowPrompt(false)}
        />
      )}
    </div>
  );
}
