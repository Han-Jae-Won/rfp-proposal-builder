import { useEffect, useMemo, useState } from 'react';
import { Check, FileCheck2, FolderOpen } from 'lucide-react';
import { AnalysisView } from './components/AnalysisView';
import { HomeView } from './components/HomeView';
import { OutlineView } from './components/OutlineView';
import { ProjectsView } from './components/ProjectsView';
import { WorkspaceView } from './components/WorkspaceView';
import { normalizeCategory } from './lib/prompts';
import { SAMPLE_OUTLINE_RESPONSE, SAMPLE_PARSE_RESPONSE } from './lib/sampleData';
import {
  createId,
  getOrCreateGuestToken,
  loadStore,
  saveJobs,
  saveProjects,
  saveRequirements,
  saveSections,
} from './lib/storage';
import type {
  AppView,
  DraftStepResult,
  OutlineStepResult,
  ParseStepResult,
  Project,
  PromptJob,
  PromptStep,
  ProposalSection,
  RfpRequirement,
} from './types/schema';

export function App() {
  const initialStore = useMemo(() => loadStore(), []);
  const guestToken = useMemo(() => getOrCreateGuestToken(), []);

  const [projects, setProjects] = useState<Project[]>(initialStore.projects);
  const [requirements, setRequirements] = useState<RfpRequirement[]>(initialStore.requirements);
  const [sections, setSections] = useState<ProposalSection[]>(initialStore.sections);
  const [jobs, setJobs] = useState<PromptJob[]>(initialStore.jobs);

  const [view, setView] = useState<AppView>('home');
  const [activeProjectId, setActiveProjectId] = useState<string | null>(
    initialStore.projects[0]?.id ?? null,
  );
  const [toast, setToast] = useState('');

  useEffect(() => saveProjects(projects), [projects]);
  useEffect(() => saveRequirements(requirements), [requirements]);
  useEffect(() => saveSections(sections), [sections]);
  useEffect(() => saveJobs(jobs), [jobs]);

  function notify(message: string) {
    setToast(message);
    window.setTimeout(() => {
      setToast((curr) => (curr === message ? '' : curr));
    }, 2600);
  }

  const activeProject = projects.find((p) => p.id === activeProjectId) ?? null;
  const projectReqs = useMemo(
    () => requirements.filter((r) => r.project_id === activeProjectId),
    [requirements, activeProjectId],
  );
  const projectSections = useMemo(
    () => sections.filter((s) => s.project_id === activeProjectId),
    [sections, activeProjectId],
  );

  function touchProject(projectId: string, patch?: Partial<Project>) {
    const now = new Date().toISOString();
    setProjects((prev) =>
      prev.map((p) => (p.id === projectId ? { ...p, ...patch, updated_at: now } : p)),
    );
  }

  function handleStartProject(title: string, rawRfpText: string, loadSampleAnalysis = false) {
    const now = new Date().toISOString();
    const projectId = createId();

    const newProject: Project = {
      id: projectId,
      user_id: null,
      guest_token: guestToken,
      title,
      agency: loadSampleAnalysis ? SAMPLE_PARSE_RESPONSE.project_info.agency : '',
      budget_text: loadSampleAnalysis ? SAMPLE_PARSE_RESPONSE.project_info.budget_text : '',
      period_text: loadSampleAnalysis ? SAMPLE_PARSE_RESPONSE.project_info.period_text : '',
      status: loadSampleAnalysis ? 'outlined' : 'draft',
      raw_rfp_text: rawRfpText,
      created_at: now,
      updated_at: now,
    };

    setProjects((prev) => [newProject, ...prev]);

    if (loadSampleAnalysis) {
      const sampleReqs: RfpRequirement[] = SAMPLE_PARSE_RESPONSE.requirements.map((r) => ({
        id: createId(),
        project_id: projectId,
        req_code: r.req_code,
        category: normalizeCategory(r.category),
        title: r.title,
        description: r.description ?? '',
        weight_score: Number(r.weight_score) || 0,
        is_covered: false,
      }));
      const sampleSecs: ProposalSection[] = SAMPLE_OUTLINE_RESPONSE.sections.map((s, i) => ({
        id: createId(),
        project_id: projectId,
        parent_id: null,
        order_index: s.order_index ?? i + 1,
        title: s.title,
        research_keywords: s.research_keywords ?? [],
        must_include: s.must_include ?? '',
        user_memo: '',
        draft_content: '',
        missing_notes: '',
        linked_req_ids: s.linked_req_ids ?? [],
        updated_at: now,
      }));
      setRequirements((prev) => [...prev, ...sampleReqs]);
      setSections((prev) => [...prev, ...sampleSecs]);
      notify('샘플 RFP와 분석 결과·목차를 불러왔습니다.');
    } else {
      notify('새 프로젝트를 생성했습니다. 분석 프롬프트를 실행해 주세요.');
    }

    setActiveProjectId(projectId);
    setView('analysis');
  }

  function recordPromptJob(
    projectId: string,
    step: PromptStep,
    targetSectionId: string | null,
    promptText: string,
    rawResponse: string,
    status: PromptJob['status'],
    errorMessage = '',
  ) {
    const now = new Date().toISOString();
    const job: PromptJob = {
      id: createId(),
      project_id: projectId,
      step,
      target_section_id: targetSectionId,
      prompt_text: promptText,
      raw_response: rawResponse,
      status,
      error_message: errorMessage,
      created_at: now,
      applied_at: status === 'applied' ? now : null,
    };
    setJobs((prev) => [job, ...prev]);
  }

  function handleApplyParseResult(result: ParseStepResult, rawResponse: string) {
    if (!activeProjectId) return;
    const info = result.project_info;
    const newReqs: RfpRequirement[] = result.requirements.map((r, idx) => ({
      id: createId(),
      project_id: activeProjectId,
      req_code: (r.req_code || `REQ-${String(idx + 1).padStart(3, '0')}`).trim(),
      category: normalizeCategory(r.category),
      title: (r.title || '요구사항').trim(),
      description: (r.description || '').trim(),
      weight_score: Number(r.weight_score) || 0,
      is_covered: false,
    }));

    setRequirements((prev) => [
      ...prev.filter((r) => r.project_id !== activeProjectId),
      ...newReqs,
    ]);

    touchProject(activeProjectId, {
      title: info.title?.trim() || activeProject?.title || '새 공공 제안서',
      agency: info.agency?.trim() || '',
      budget_text: info.budget_text?.trim() || '',
      period_text: info.period_text?.trim() || '',
      status: 'parsed',
    });

    recordPromptJob(activeProjectId, 'parse', null, '', rawResponse, 'applied');
    notify(`요구사항 ${newReqs.length}건을 적용했습니다.`);
  }

  function handleApplyOutlineResult(result: OutlineStepResult, rawResponse: string) {
    if (!activeProjectId) return;
    const now = new Date().toISOString();
    const newSecs: ProposalSection[] = result.sections.map((s, idx) => ({
      id: createId(),
      project_id: activeProjectId,
      parent_id: null,
      order_index: s.order_index ?? idx + 1,
      title: s.title.trim(),
      research_keywords: Array.isArray(s.research_keywords) ? s.research_keywords : [],
      must_include: s.must_include ?? '',
      user_memo: '',
      draft_content: '',
      missing_notes: '',
      linked_req_ids: Array.isArray(s.linked_req_ids) ? s.linked_req_ids : [],
      updated_at: now,
    }));

    setSections((prev) => [
      ...prev.filter((s) => s.project_id !== activeProjectId),
      ...newSecs,
    ]);
    touchProject(activeProjectId, { status: 'outlined' });
    recordPromptJob(activeProjectId, 'outline', null, '', rawResponse, 'applied');
    notify(`목차 ${newSecs.length}개와 조사 가이드를 적용했습니다.`);
  }

  function handleApplyDraftResult(
    sectionId: string,
    result: DraftStepResult,
    rawResponse: string,
  ) {
    if (!activeProjectId) return;
    const now = new Date().toISOString();

    setSections((prev) =>
      prev.map((s) =>
        s.id === sectionId
          ? {
              ...s,
              draft_content: result.draft_content,
              missing_notes: result.missing_notes ?? '',
              updated_at: now,
            }
          : s,
      ),
    );

    if (Array.isArray(result.covered_req_ids) && result.covered_req_ids.length > 0) {
      const coveredSet = new Set(result.covered_req_ids);
      setRequirements((prev) =>
        prev.map((r) =>
          r.project_id === activeProjectId && coveredSet.has(r.req_code)
            ? { ...r, is_covered: true }
            : r,
        ),
      );
    }

    touchProject(activeProjectId, { status: 'writing' });
    recordPromptJob(activeProjectId, 'draft', sectionId, '', rawResponse, 'applied');
    notify('초안 본문을 적용하고 반영 요구사항을 체크했습니다.');
  }

  function handleAddRequirement() {
    if (!activeProjectId) return;
    const nextNum = projectReqs.length + 1;
    const newReq: RfpRequirement = {
      id: createId(),
      project_id: activeProjectId,
      req_code: `REQ-${String(nextNum).padStart(3, '0')}`,
      category: '기능',
      title: '새 요구사항 제목',
      description: '',
      weight_score: 5,
      is_covered: false,
    };
    setRequirements((prev) => [...prev, newReq]);
    touchProject(activeProjectId);
  }

  function handleUpdateRequirement(id: string, patch: Partial<RfpRequirement>) {
    setRequirements((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
    if (activeProjectId) touchProject(activeProjectId);
  }

  function handleDeleteRequirement(id: string) {
    setRequirements((prev) => prev.filter((r) => r.id !== id));
    if (activeProjectId) touchProject(activeProjectId);
  }

  function handleAddSection() {
    if (!activeProjectId) return;
    const nextIndex = projectSections.length + 1;
    const newSec: ProposalSection = {
      id: createId(),
      project_id: activeProjectId,
      parent_id: null,
      order_index: nextIndex,
      title: `${nextIndex}. 새 제안서 목차`,
      research_keywords: ['관련 법령 및 지침', '유사 공공 사례'],
      must_include: '',
      user_memo: '',
      draft_content: '',
      missing_notes: '',
      linked_req_ids: [],
      updated_at: new Date().toISOString(),
    };
    setSections((prev) => [...prev, newSec]);
    touchProject(activeProjectId);
  }

  function handleUpdateSection(id: string, patch: Partial<ProposalSection>) {
    const now = new Date().toISOString();
    setSections((prev) =>
      prev.map((s) => (s.id === id ? { ...s, ...patch, updated_at: now } : s)),
    );
    if (activeProjectId) touchProject(activeProjectId);
  }

  function handleMoveSection(id: string, direction: 'up' | 'down') {
    if (!activeProjectId) return;
    const ordered = [...projectSections].sort((a, b) => a.order_index - b.order_index);
    const idx = ordered.findIndex((s) => s.id === id);
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (idx === -1 || swapIdx < 0 || swapIdx >= ordered.length) return;

    const swapped = [...ordered];
    const tmp = swapped[idx];
    swapped[idx] = swapped[swapIdx];
    swapped[swapIdx] = tmp;

    const indexMap = new Map<string, number>();
    swapped.forEach((s, i) => indexMap.set(s.id, i + 1));

    setSections((prev) =>
      prev.map((s) =>
        indexMap.has(s.id) ? { ...s, order_index: indexMap.get(s.id)! } : s,
      ),
    );
    touchProject(activeProjectId);
  }

  function handleDeleteSection(id: string) {
    setSections((prev) => prev.filter((s) => s.id !== id));
    if (activeProjectId) touchProject(activeProjectId);
  }

  function handleToggleReqCovered(reqId: string) {
    setRequirements((prev) =>
      prev.map((r) => (r.id === reqId ? { ...r, is_covered: !r.is_covered } : r)),
    );
    if (activeProjectId) touchProject(activeProjectId);
  }

  function handleDuplicateProject(projectId: string) {
    const target = projects.find((p) => p.id === projectId);
    if (!target) return;
    const now = new Date().toISOString();
    const newId = createId();

    const clonedProject: Project = {
      ...target,
      id: newId,
      title: `${target.title} (사본)`,
      created_at: now,
      updated_at: now,
    };
    const clonedReqs = requirements
      .filter((r) => r.project_id === projectId)
      .map((r) => ({ ...r, id: createId(), project_id: newId }));
    const clonedSecs = sections
      .filter((s) => s.project_id === projectId)
      .map((s) => ({ ...s, id: createId(), project_id: newId, updated_at: now }));

    setProjects((prev) => [clonedProject, ...prev]);
    setRequirements((prev) => [...prev, ...clonedReqs]);
    setSections((prev) => [...prev, ...clonedSecs]);
    notify('프로젝트를 복제했습니다.');
  }

  function handleDeleteProject(projectId: string) {
    setProjects((prev) => prev.filter((p) => p.id !== projectId));
    setRequirements((prev) => prev.filter((r) => r.project_id !== projectId));
    setSections((prev) => prev.filter((s) => s.project_id !== projectId));
    setJobs((prev) => prev.filter((j) => j.project_id !== projectId));
    if (activeProjectId === projectId) {
      setActiveProjectId(null);
      setView('projects');
    }
    notify('프로젝트를 삭제했습니다.');
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <button
            type="button"
            className="brand-btn"
            onClick={() => setView('home')}
          >
            <div className="brand-mark">
              <FileCheck2 size={18} />
            </div>
            <div className="brand-text">
              <span className="brand-title">공공 제안서 빌더</span>
              <span className="brand-sub">RFP 기반 자동 구성 · 초안 워크스페이스</span>
            </div>
          </button>

          <nav className="step-nav" aria-label="제안서 작성 단계">
            <button
              type="button"
              className={`step-pill ${view === 'analysis' ? 'active' : ''}`}
              onClick={() => setView('analysis')}
              disabled={!activeProject}
            >
              <span className="step-num">1</span>
              RFP 분석
            </button>
            <button
              type="button"
              className={`step-pill ${view === 'outline' ? 'active' : ''}`}
              onClick={() => setView('outline')}
              disabled={!activeProject}
            >
              <span className="step-num">2</span>
              목차·조사 가이드
            </button>
            <button
              type="button"
              className={`step-pill ${view === 'workspace' ? 'active' : ''}`}
              onClick={() => setView('workspace')}
              disabled={!activeProject}
            >
              <span className="step-num">3</span>
              초안 작성·검증
            </button>
          </nav>

          <div className="topbar-actions">
            <button
              type="button"
              className={`btn btn-sm ${view === 'projects' ? 'btn-soft' : ''}`}
              onClick={() => setView('projects')}
            >
              <FolderOpen size={14} />
              내 프로젝트 ({projects.length})
            </button>
          </div>
        </div>
      </header>

      <main style={{ flex: 1 }}>
        {view === 'home' && (
          <HomeView
            projectCount={projects.length}
            onStartProject={handleStartProject}
            onOpenProjects={() => setView('projects')}
          />
        )}

        {view === 'analysis' && activeProject && (
          <AnalysisView
            project={activeProject}
            requirements={projectReqs}
            onUpdateProject={(patch) => touchProject(activeProject.id, patch)}
            onApplyParseResult={handleApplyParseResult}
            onRecordPromptError={(step, promptText, rawResponse, errorMessage) =>
              recordPromptJob(activeProject.id, step, null, promptText, rawResponse, 'error', errorMessage)
            }
            onAddRequirement={handleAddRequirement}
            onUpdateRequirement={handleUpdateRequirement}
            onDeleteRequirement={handleDeleteRequirement}
            onNextStep={() => setView('outline')}
          />
        )}

        {view === 'outline' && activeProject && (
          <OutlineView
            requirements={projectReqs}
            sections={projectSections}
            onApplyOutlineResult={handleApplyOutlineResult}
            onRecordPromptError={(step, promptText, rawResponse, errorMessage) =>
              recordPromptJob(activeProject.id, step, null, promptText, rawResponse, 'error', errorMessage)
            }
            onAddSection={handleAddSection}
            onUpdateSection={handleUpdateSection}
            onMoveSection={handleMoveSection}
            onDeleteSection={handleDeleteSection}
            onNextStep={() => setView('workspace')}
          />
        )}

        {view === 'workspace' && activeProject && (
          <WorkspaceView
            project={activeProject}
            requirements={projectReqs}
            sections={projectSections}
            onUpdateSection={handleUpdateSection}
            onApplyDraftResult={handleApplyDraftResult}
            onToggleReqCovered={handleToggleReqCovered}
            onRecordPromptError={(step, sectionId, promptText, rawResponse, errorMessage) =>
              recordPromptJob(
                activeProject.id,
                step,
                sectionId,
                promptText,
                rawResponse,
                'error',
                errorMessage,
              )
            }
            onNotify={notify}
          />
        )}

        {view === 'projects' && (
          <ProjectsView
            projects={projects}
            requirements={requirements}
            sections={sections}
            onOpenProject={(id) => {
              setActiveProjectId(id);
              const proj = projects.find((p) => p.id === id);
              if (proj?.status === 'writing' || proj?.status === 'completed') {
                setView('workspace');
              } else if (proj?.status === 'outlined') {
                setView('outline');
              } else {
                setView('analysis');
              }
            }}
            onDuplicateProject={handleDuplicateProject}
            onDeleteProject={handleDeleteProject}
            onNewProject={() => setView('home')}
          />
        )}
      </main>

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          <Check size={15} color="#34d399" />
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
