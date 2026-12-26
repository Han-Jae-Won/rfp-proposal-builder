import { useEffect, useMemo, useRef, useState } from 'react';
import { marked } from 'marked';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Circle,
  Download,
  Eye,
  FileCode2,
  FileText,
  PenLine,
  Sparkles,
} from 'lucide-react';
import { exportProposalAsDocx, exportProposalAsMarkdown } from '../lib/exportDoc';
import { buildDraftPrompt, validateDraftResult } from '../lib/prompts';
import { getSampleDraftForSection } from '../lib/sampleData';
import type {
  DraftStepResult,
  Project,
  ProposalSection,
  RfpRequirement,
} from '../types/schema';
import { PromptModal } from './PromptModal';

interface WorkspaceViewProps {
  project: Project;
  requirements: RfpRequirement[];
  sections: ProposalSection[];
  onUpdateSection: (id: string, patch: Partial<ProposalSection>) => void;
  onApplyDraftResult: (sectionId: string, result: DraftStepResult, rawResponse: string) => void;
  onToggleReqCovered: (reqId: string) => void;
  onRecordPromptError: (
    step: 'draft',
    targetSectionId: string,
    promptText: string,
    rawResponse: string,
    errorMessage: string,
  ) => void;
  onNotify: (message: string) => void;
}

export function WorkspaceView({
  project,
  requirements,
  sections,
  onUpdateSection,
  onApplyDraftResult,
  onToggleReqCovered,
  onRecordPromptError,
  onNotify,
}: WorkspaceViewProps) {
  const sortedSections = useMemo(
    () => [...sections].sort((a, b) => a.order_index - b.order_index),
    [sections],
  );

  const [activeSectionId, setActiveSectionId] = useState<string>(
    sortedSections[0]?.id ?? '',
  );
  const [editorMode, setEditorMode] = useState<'edit' | 'preview'>('edit');
  const [showPrompt, setShowPrompt] = useState(false);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('saved');
  const [isExportingDocx, setIsExportingDocx] = useState(false);
  const saveTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!sortedSections.some((s) => s.id === activeSectionId)) {
      setActiveSectionId(sortedSections[0]?.id ?? '');
    }
  }, [sortedSections, activeSectionId]);

  const activeSection = sortedSections.find((s) => s.id === activeSectionId) ?? sortedSections[0];

  const [localDraft, setLocalDraft] = useState(activeSection?.draft_content ?? '');
  const [localMemo, setLocalMemo] = useState(activeSection?.user_memo ?? '');

  useEffect(() => {
    setLocalDraft(activeSection?.draft_content ?? '');
    setLocalMemo(activeSection?.user_memo ?? '');
    setSaveState('saved');
  }, [activeSection?.id, activeSection?.draft_content, activeSection?.user_memo]);

  function scheduleSave(sectionId: string, patch: Partial<ProposalSection>) {
    setSaveState('saving');
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => {
      onUpdateSection(sectionId, patch);
      setSaveState('saved');
    }, 600);
  }

  const linkedReqsForActive = useMemo(() => {
    if (!activeSection) return [];
    const set = new Set(activeSection.linked_req_ids);
    return requirements.filter((r) => set.has(r.req_code));
  }, [activeSection, requirements]);

  const draftPromptText = useMemo(() => {
    if (!activeSection) return '';
    return buildDraftPrompt(project, { ...activeSection, user_memo: localMemo }, linkedReqsForActive);
  }, [project, activeSection, localMemo, linkedReqsForActive]);

  const sampleDraftObj = useMemo(() => {
    if (!activeSection) return { draft_content: '' };
    return getSampleDraftForSection(activeSection.title, activeSection.linked_req_ids);
  }, [activeSection]);

  const writtenCount = sortedSections.filter((s) => s.draft_content.trim().length > 0).length;
  const coveredCount = requirements.filter((r) => r.is_covered).length;
  const overallProgress =
    sortedSections.length > 0 ? Math.round((writtenCount / sortedSections.length) * 100) : 0;

  const previewHtml = useMemo(() => {
    const content = localDraft.trim() || '*(아직 작성된 초안이 없습니다. 편집 모드에서 입력하거나 프롬프트 결과를 적용하세요.)*';
    return marked.parse(content, { async: false }) as string;
  }, [localDraft]);

  function findSectionForReq(reqCode: string): ProposalSection | undefined {
    return sortedSections.find((s) => s.linked_req_ids.includes(reqCode));
  }

  async function handleExportDocx() {
    try {
      setIsExportingDocx(true);
      await exportProposalAsDocx(project, requirements, sortedSections);
      onNotify('Word(.docx) 제안서 파일을 다운로드했습니다.');
    } catch {
      onNotify('DOCX 생성 중 오류가 발생했습니다. Markdown(.md) 내보내기를 이용해 주세요.');
    } finally {
      setIsExportingDocx(false);
    }
  }

  function handleExportMd() {
    exportProposalAsMarkdown(project, requirements, sortedSections);
    onNotify('Markdown(.md) 제안서 파일을 다운로드했습니다.');
  }

  if (!activeSection) {
    return (
      <div className="main-container narrow">
        <div className="surface empty-state">
          <h3>작성할 목차가 없습니다</h3>
          <p>먼저 이전 단계(목차·조사 가이드)에서 제안서 목차를 생성해 주세요.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="main-container wide">
      <div className="page-header">
        <div>
          <h1 className="page-title">제안서 작성 & 누락 점검</h1>
          <p className="page-desc">
            {project.title} · 초안 작성 {writtenCount}/{sortedSections.length}섹션 · 요구사항 반영 {coveredCount}/{requirements.length}건
          </p>
        </div>
        <div className="header-actions">
          <button type="button" className="btn btn-sm" onClick={handleExportMd}>
            <FileCode2 size={14} />
            Markdown (.md)
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={handleExportDocx}
            disabled={isExportingDocx}
          >
            <Download size={14} />
            {isExportingDocx ? 'DOCX 생성 중...' : 'Word (.docx) 내보내기'}
          </button>
        </div>
      </div>

      <div className="workspace-grid">
        {/* Left: Outline tree & progress */}
        <aside className="ws-panel">
          <div className="ws-panel-head">
            <h2 className="ws-panel-title">제안서 목차</h2>
            <span className="badge badge-accent">{overallProgress}%</span>
          </div>
          <div style={{ padding: '10px 12px 4px' }}>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${overallProgress}%` }} />
            </div>
          </div>
          <nav className="ws-nav-list" aria-label="제안서 목차 탐색">
            {sortedSections.map((sec) => {
              const isActive = sec.id === activeSection.id;
              const hasDraft = sec.draft_content.trim().length > 0;
              return (
                <button
                  key={sec.id}
                  type="button"
                  className={`ws-nav-item ${isActive ? 'active' : ''}`}
                  onClick={() => setActiveSectionId(sec.id)}
                >
                  <span className="ws-nav-title">{sec.title}</span>
                  <span className="ws-nav-meta">
                    <span>{sec.linked_req_ids.length}개 요구사항</span>
                    <span className={hasDraft ? 'badge badge-success' : 'badge'}>
                      {hasDraft ? '작성됨' : '미작성'}
                    </span>
                  </span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Center: Draft editor */}
        <section className="ws-panel">
          <div className="ws-panel-head" style={{ flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <FileText size={16} color="var(--accent)" />
              <h2 className="ws-panel-title" style={{ fontSize: 14.5 }}>
                {activeSection.title}
              </h2>
            </div>

            <div className="header-actions">
              <span className={`badge ${saveState === 'saved' ? 'badge-success' : 'badge-warning'}`}>
                {saveState === 'saving' ? '저장 중...' : (
                  <>
                    <Check size={11} />
                    저장됨
                  </>
                )}
              </span>
              <div className="tabs" style={{ marginBottom: 0 }}>
                <button
                  type="button"
                  className={`tab-btn ${editorMode === 'edit' ? 'active' : ''}`}
                  style={{ padding: '4px 10px', fontSize: 12 }}
                  onClick={() => setEditorMode('edit')}
                >
                  <PenLine size={12} style={{ marginRight: 4, verticalAlign: '-1px' }} />
                  편집
                </button>
                <button
                  type="button"
                  className={`tab-btn ${editorMode === 'preview' ? 'active' : ''}`}
                  style={{ padding: '4px 10px', fontSize: 12 }}
                  onClick={() => setEditorMode('preview')}
                >
                  <Eye size={12} style={{ marginRight: 4, verticalAlign: '-1px' }} />
                  미리보기
                </button>
              </div>
              <button
                type="button"
                className="btn btn-soft btn-sm"
                onClick={() => setShowPrompt(true)}
              >
                <Sparkles size={14} />
                초안 프롬프트 생성
              </button>
            </div>
          </div>

          <div className="editor-body">
            {/* Guide summary strip */}
            <div className="alert alert-info" style={{ flexDirection: 'column', gap: 6 }}>
              <div style={{ fontSize: 12.5 }}>
                <strong>평가 핵심 포인트:</strong>{' '}
                {activeSection.must_include || '요구사항과 실행 방안을 명확히 연결해 작성하세요.'}
              </div>
              {activeSection.research_keywords.length > 0 && (
                <div className="chip-row">
                  <span style={{ fontSize: 12, fontWeight: 600 }}>조사 키워드:</span>
                  {activeSection.research_keywords.map((kw) => (
                    <span key={kw} className="badge" style={{ background: '#fff' }}>
                      {kw}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Quick team memo editor */}
            <div className="field">
              <label className="field-label" htmlFor="ws-user-memo">
                이 섹션의 팀 강점 / 메모 (프롬프트에 자동 포함)
              </label>
              <input
                id="ws-user-memo"
                className="input"
                value={localMemo}
                onChange={(e) => {
                  setLocalMemo(e.target.value);
                  scheduleSave(activeSection.id, { user_memo: e.target.value });
                }}
                placeholder="보유 기술, 유사 실적, 차별화 요소를 짧게 메모하세요."
              />
            </div>

            {/* Editor or Preview */}
            {editorMode === 'edit' ? (
              <div className="field">
                <label className="field-label" htmlFor="ws-draft-editor">
                  섹션 초안 본문 (Markdown 지원 · 수정 후 자동 저장)
                </label>
                <textarea
                  id="ws-draft-editor"
                  className="textarea"
                  rows={18}
                  style={{ fontSize: 14, lineHeight: 1.7 }}
                  value={localDraft}
                  onChange={(e) => {
                    setLocalDraft(e.target.value);
                    scheduleSave(activeSection.id, { draft_content: e.target.value });
                  }}
                  placeholder="상단의 [초안 프롬프트 생성] 버튼을 눌러 AI 초안을 붙여넣거나, 여기에 직접 작성하세요."
                />
              </div>
            ) : (
              <div
                className="markdown-preview"
                dangerouslySetInnerHTML={{ __html: previewHtml }}
              />
            )}

            {/* Missing notes from LLM */}
            {activeSection.missing_notes.trim() && (
              <div className="alert alert-warning">
                <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  <strong style={{ display: 'block', marginBottom: 4 }}>추가 증빙 / 확인 필요 메모</strong>
                  <div style={{ whiteSpace: 'pre-line', fontSize: 12.5 }}>
                    {activeSection.missing_notes}
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Right: Requirements coverage checklist (R8) */}
        <aside className="ws-panel">
          <div className="ws-panel-head">
            <h2 className="ws-panel-title">요구사항 누락 체크리스트</h2>
            <span
              className={`badge ${
                coveredCount === requirements.length && requirements.length > 0
                  ? 'badge-success'
                  : 'badge-warning'
              }`}
            >
              {coveredCount}/{requirements.length}
            </span>
          </div>
          <div className="checklist-list">
            {requirements.map((req) => {
              const targetSec = findSectionForReq(req.req_code);
              return (
                <div
                  key={req.id}
                  className={`checklist-item ${req.is_covered ? 'covered' : ''}`}
                >
                  <div className="checklist-head">
                    <button
                      type="button"
                      className="check-toggle"
                      onClick={() => onToggleReqCovered(req.id)}
                      aria-label={`${req.req_code} 반영 여부 토글`}
                    >
                      {req.is_covered ? (
                        <CheckCircle2 size={15} color="var(--success)" />
                      ) : (
                        <Circle size={15} color="var(--ink-muted)" />
                      )}
                      <span className="badge badge-mono">{req.req_code}</span>
                    </button>
                    <span className="badge">{req.weight_score}점</span>
                  </div>
                  <div style={{ fontSize: 12.5, color: 'var(--ink-secondary)', lineHeight: 1.4 }}>
                    {req.title}
                  </div>
                  {targetSec ? (
                    <button
                      type="button"
                      className="jump-link"
                      onClick={() => setActiveSectionId(targetSec.id)}
                    >
                      → {targetSec.title}
                    </button>
                  ) : (
                    <span style={{ fontSize: 11.5, color: 'var(--warning)' }}>
                      추천 목차 미연결
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </aside>
      </div>

      {showPrompt && (
        <PromptModal
          title={`3단계: 섹션 초안 프롬프트 (draft)`}
          subtitle={`"${activeSection.title}" 목차와 연결된 요구사항·팀 강점 메모를 자동으로 조립했습니다.`}
          promptText={draftPromptText}
          sampleJsonObject={sampleDraftObj}
          validate={validateDraftResult}
          onApply={(parsed, rawResponse) => {
            onApplyDraftResult(activeSection.id, parsed as DraftStepResult, rawResponse);
            setShowPrompt(false);
          }}
          onErrorRecord={(rawResponse, errorMessage) =>
            onRecordPromptError('draft', activeSection.id, draftPromptText, rawResponse, errorMessage)
          }
          onClose={() => setShowPrompt(false)}
        />
      )}
    </div>
  );
}
