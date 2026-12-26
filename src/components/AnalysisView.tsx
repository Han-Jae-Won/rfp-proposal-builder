import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  buildParsePrompt,
  normalizeCategory,
  validateParseResult,
} from '../lib/prompts';
import { SAMPLE_PARSE_RESPONSE } from '../lib/sampleData';
import type {
  ParseStepResult,
  Project,
  RequirementCategory,
  RfpRequirement,
} from '../types/schema';
import { PromptModal } from './PromptModal';

const CATEGORY_COLORS: Record<RequirementCategory, string> = {
  기능: '#2563eb',
  성능: '#0891b2',
  보안: '#7c3aed',
  관리: '#d97706',
  품질: '#059669',
  기타: '#64748b',
};

const CATEGORIES: RequirementCategory[] = ['기능', '성능', '보안', '관리', '품질', '기타'];

interface AnalysisViewProps {
  project: Project;
  requirements: RfpRequirement[];
  onUpdateProject: (patch: Partial<Project>) => void;
  onApplyParseResult: (result: ParseStepResult, rawResponse: string) => void;
  onRecordPromptError: (step: 'parse', promptText: string, rawResponse: string, errorMessage: string) => void;
  onAddRequirement: () => void;
  onUpdateRequirement: (id: string, patch: Partial<RfpRequirement>) => void;
  onDeleteRequirement: (id: string) => void;
  onNextStep: () => void;
}

export function AnalysisView({
  project,
  requirements,
  onUpdateProject,
  onApplyParseResult,
  onRecordPromptError,
  onAddRequirement,
  onUpdateRequirement,
  onDeleteRequirement,
  onNextStep,
}: AnalysisViewProps) {
  const [showPrompt, setShowPrompt] = useState(false);

  const promptText = useMemo(
    () => buildParsePrompt(project.raw_rfp_text),
    [project.raw_rfp_text],
  );

  const totalScore = useMemo(
    () => requirements.reduce((acc, r) => acc + (Number(r.weight_score) || 0), 0),
    [requirements],
  );

  const scoreByCategory = useMemo(() => {
    const map = new Map<RequirementCategory, number>();
    for (const r of requirements) {
      map.set(r.category, (map.get(r.category) ?? 0) + (Number(r.weight_score) || 0));
    }
    return Array.from(map.entries()).filter(([, score]) => score > 0);
  }, [requirements]);

  return (
    <div className="main-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">RFP 분석 결과 & 검수</h1>
          <p className="page-desc">
            추출된 사업 개요와 평가 배점표, 요구사항 ID 목록을 확인하고 필요한 경우 직접 수정하세요.
          </p>
        </div>
        <div className="header-actions">
          <button
            type="button"
            className="btn btn-soft"
            onClick={() => setShowPrompt(true)}
          >
            <Sparkles size={15} />
            분석 프롬프트 생성 / 결과 적용
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={onNextStep}
            disabled={requirements.length === 0}
          >
            목차·조사 가이드로
            <ArrowRight size={15} />
          </button>
        </div>
      </div>

      {/* Editable project metadata cards */}
      <div className="overview-grid">
        <div className="meta-card">
          <label htmlFor="meta-title">사업명</label>
          <input
            id="meta-title"
            value={project.title}
            onChange={(e) => onUpdateProject({ title: e.target.value })}
            placeholder="사업명 입력"
          />
        </div>
        <div className="meta-card">
          <label htmlFor="meta-agency">발주기관</label>
          <input
            id="meta-agency"
            value={project.agency}
            onChange={(e) => onUpdateProject({ agency: e.target.value })}
            placeholder="예: 한국지역상권진흥원"
          />
        </div>
        <div className="meta-card">
          <label htmlFor="meta-budget">예산 규모</label>
          <input
            id="meta-budget"
            value={project.budget_text}
            onChange={(e) => onUpdateProject({ budget_text: e.target.value })}
            placeholder="예: 2억 8,000만 원"
          />
        </div>
        <div className="meta-card">
          <label htmlFor="meta-period">사업 기간</label>
          <input
            id="meta-period"
            value={project.period_text}
            onChange={(e) => onUpdateProject({ period_text: e.target.value })}
            placeholder="예: 계약일로부터 6개월"
          />
        </div>
      </div>

      {/* Evaluation weight breakdown */}
      {totalScore > 0 && (
        <section className="surface surface-pad" style={{ marginBottom: 18 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <strong style={{ fontSize: 13.5 }}>요구사항 배점 비중 분포</strong>
            <span className="badge badge-accent">총 배점 합계 {totalScore}점</span>
          </div>
          <div className="weight-bar" aria-label="카테고리별 배점 비율 막대">
            {scoreByCategory.map(([cat, score]) => (
              <div
                key={cat}
                className="weight-seg"
                style={{
                  width: `${(score / totalScore) * 100}%`,
                  background: CATEGORY_COLORS[cat],
                }}
                title={`${cat}: ${score}점 (${Math.round((score / totalScore) * 100)}%)`}
              />
            ))}
          </div>
          <div className="chip-row">
            {scoreByCategory.map(([cat, score]) => (
              <span key={cat} className="badge" style={{ gap: 6 }}>
                <span
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: '50%',
                    background: CATEGORY_COLORS[cat],
                    display: 'inline-block',
                  }}
                />
                {cat} {score}점 ({Math.round((score / totalScore) * 100)}%)
              </span>
            ))}
          </div>
        </section>
      )}

      {/* Requirements table */}
      <section className="surface">
        <div
          style={{
            padding: '14px 18px',
            borderBottom: '1px solid var(--border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <strong style={{ fontSize: 14.5 }}>요구사항 목록</strong>
            <span className="badge">{requirements.length}건</span>
          </div>
          <button type="button" className="btn btn-sm" onClick={onAddRequirement}>
            <Plus size={14} />
            항목 수동 추가
          </button>
        </div>

        {requirements.length === 0 ? (
          <div className="empty-state">
            <h3>아직 추출된 요구사항이 없습니다</h3>
            <p>
              상단의 <strong>분석 프롬프트 생성 / 결과 적용</strong> 버튼을 눌러 LLM 분석 결과를
              가져오거나, 항목을 직접 추가해 보세요.
            </p>
            <div className="header-actions" style={{ justifyContent: 'center' }}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setShowPrompt(true)}
              >
                <Sparkles size={15} />
                분석 프롬프트 열기
              </button>
              <button type="button" className="btn" onClick={onAddRequirement}>
                <Plus size={15} />
                직접 추가
              </button>
            </div>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{ width: 118 }}>ID</th>
                  <th style={{ width: 96 }}>구분</th>
                  <th style={{ width: '24%' }}>요구사항 제목</th>
                  <th>핵심 내용 요약</th>
                  <th style={{ width: 92 }}>배점(점)</th>
                  <th style={{ width: 52 }} />
                </tr>
              </thead>
              <tbody>
                {requirements.map((req) => (
                  <tr key={req.id}>
                    <td>
                      <input
                        className="input"
                        style={{ fontFamily: 'var(--font-mono)', fontSize: 12.5, padding: '6px 8px' }}
                        value={req.req_code}
                        onChange={(e) => onUpdateRequirement(req.id, { req_code: e.target.value })}
                      />
                    </td>
                    <td>
                      <select
                        className="select"
                        style={{ padding: '6px 8px', fontSize: 12.5 }}
                        value={req.category}
                        onChange={(e) =>
                          onUpdateRequirement(req.id, {
                            category: normalizeCategory(e.target.value),
                          })
                        }
                      >
                        {CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <input
                        className="input"
                        style={{ padding: '6px 8px', fontWeight: 500 }}
                        value={req.title}
                        onChange={(e) => onUpdateRequirement(req.id, { title: e.target.value })}
                      />
                    </td>
                    <td>
                      <textarea
                        className="textarea"
                        rows={2}
                        style={{ padding: '6px 8px', fontSize: 12.5 }}
                        value={req.description}
                        onChange={(e) =>
                          onUpdateRequirement(req.id, { description: e.target.value })
                        }
                      />
                    </td>
                    <td>
                      <input
                        className="input"
                        type="number"
                        min={0}
                        max={100}
                        style={{ padding: '6px 8px', textAlign: 'right' }}
                        value={req.weight_score}
                        onChange={(e) =>
                          onUpdateRequirement(req.id, {
                            weight_score: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                      />
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-ghost btn-icon"
                        onClick={() => onDeleteRequirement(req.id)}
                        aria-label={`${req.req_code} 삭제`}
                      >
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {showPrompt && (
        <PromptModal
          title="1단계: RFP 분석 프롬프트 (parse)"
          subtitle="원문에서 사업 개요·평가 배점표·요구사항 ID 목록을 JSON으로 추출합니다."
          promptText={promptText}
          sampleJsonObject={SAMPLE_PARSE_RESPONSE}
          validate={validateParseResult}
          onApply={(parsed, rawResponse) => {
            onApplyParseResult(parsed as ParseStepResult, rawResponse);
            setShowPrompt(false);
          }}
          onErrorRecord={(rawResponse, errorMessage) =>
            onRecordPromptError('parse', promptText, rawResponse, errorMessage)
          }
          onClose={() => setShowPrompt(false)}
        />
      )}
    </div>
  );
}
