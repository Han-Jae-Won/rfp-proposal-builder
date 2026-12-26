import { Copy, FolderOpen, Plus, Trash2 } from 'lucide-react';
import type { Project, ProposalSection, RfpRequirement } from '../types/schema';

interface ProjectsViewProps {
  projects: Project[];
  requirements: RfpRequirement[];
  sections: ProposalSection[];
  onOpenProject: (projectId: string) => void;
  onDuplicateProject: (projectId: string) => void;
  onDeleteProject: (projectId: string) => void;
  onNewProject: () => void;
}

const STATUS_LABELS: Record<Project['status'], string> = {
  draft: '분석 대기',
  parsed: '분석 완료',
  outlined: '목차 확정',
  writing: '초안 작성 중',
  completed: '작성 완료',
};

export function ProjectsView({
  projects,
  requirements,
  sections,
  onOpenProject,
  onDuplicateProject,
  onDeleteProject,
  onNewProject,
}: ProjectsViewProps) {
  return (
    <div className="main-container narrow">
      <div className="page-header">
        <div>
          <h1 className="page-title">내 프로젝트 목록</h1>
          <p className="page-desc">
            브라우저에 저장된 제안서 프로젝트를 이어서 작성하거나 복제·삭제할 수 있습니다.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={onNewProject}>
          <Plus size={15} />
          새 RFP 시작
        </button>
      </div>

      {projects.length === 0 ? (
        <div className="surface empty-state">
          <h3>저장된 프로젝트가 없습니다</h3>
          <p>첫 공공 RFP를 업로드하거나 샘플 RFP로 전체 흐름을 체험해 보세요.</p>
          <button type="button" className="btn btn-primary" onClick={onNewProject}>
            <Plus size={15} />
            새 프로젝트 시작
          </button>
        </div>
      ) : (
        <div className="project-grid">
          {[...projects]
            .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
            .map((project) => {
              const reqs = requirements.filter((r) => r.project_id === project.id);
              const secs = sections.filter((s) => s.project_id === project.id);
              const written = secs.filter((s) => s.draft_content.trim().length > 0).length;
              const progress = secs.length > 0 ? Math.round((written / secs.length) * 100) : 0;
              const updatedDate = new Date(project.updated_at).toLocaleDateString('ko-KR', {
                year: 'numeric',
                month: 'short',
                day: 'numeric',
              });

              return (
                <article key={project.id} className="project-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <span className="badge badge-accent">{STATUS_LABELS[project.status]}</span>
                    <span style={{ fontSize: 12, color: 'var(--ink-muted)' }}>{updatedDate}</span>
                  </div>

                  <div>
                    <h3>{project.title}</h3>
                    <p style={{ margin: '4px 0 0', fontSize: 12.5, color: 'var(--ink-muted)' }}>
                      {project.agency || '발주기관 미입력'} · 요구사항 {reqs.length}건 · 목차 {secs.length}개
                    </p>
                  </div>

                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                      <span style={{ color: 'var(--ink-secondary)' }}>작성 진행률</span>
                      <strong>{progress}%</strong>
                    </div>
                    <div className="progress-track">
                      <div className="progress-fill" style={{ width: `${progress}%` }} />
                    </div>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginTop: 2 }}>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => onOpenProject(project.id)}
                    >
                      <FolderOpen size={14} />
                      열기
                    </button>
                    <div className="header-actions">
                      <button
                        type="button"
                        className="btn btn-ghost btn-icon"
                        onClick={() => onDuplicateProject(project.id)}
                        aria-label="프로젝트 복제"
                      >
                        <Copy size={14} />
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-icon"
                        onClick={() => onDeleteProject(project.id)}
                        aria-label="프로젝트 삭제"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
        </div>
      )}
    </div>
  );
}
