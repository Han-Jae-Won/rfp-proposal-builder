import { useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  FileText,
  FolderOpen,
  Sparkles,
  Upload,
} from 'lucide-react';
import { extractTextFromPdf } from '../lib/pdf';
import { SAMPLE_RFP_TEXT, SAMPLE_RFP_TITLE } from '../lib/sampleData';

interface HomeViewProps {
  projectCount: number;
  onStartProject: (title: string, rawRfpText: string, loadSampleAnalysis?: boolean) => void;
  onOpenProjects: () => void;
}

export function HomeView({ projectCount, onStartProject, onOpenProjects }: HomeViewProps) {
  const [inputMode, setInputMode] = useState<'pdf' | 'text'>('pdf');
  const [dragActive, setDragActive] = useState(false);
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractError, setExtractError] = useState('');
  const [extractedInfo, setExtractedInfo] = useState('');
  const [projectTitle, setProjectTitle] = useState('');
  const [rawText, setRawText] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  async function processFile(file: File) {
    setExtractError('');
    setExtractedInfo('');
    setIsExtracting(true);
    const result = await extractTextFromPdf(file);
    setIsExtracting(false);

    if (!result.ok) {
      setExtractError(result.message);
      return;
    }

    const baseTitle = file.name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ').trim();
    if (!projectTitle) setProjectTitle(baseTitle);
    setRawText(result.text);
    setExtractedInfo(
      `"${file.name}"에서 ${result.pageCount}페이지 텍스트를 추출했습니다.${
        result.truncated ? ' (100페이지까지만 추출됨)' : ''
      }`,
    );
    setInputMode('text');
  }

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void processFile(file);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!rawText.trim()) {
      setExtractError('RFP 원문을 업로드하거나 텍스트를 붙여넣어 주세요.');
      return;
    }
    const inferredTitle =
      projectTitle.trim() ||
      rawText
        .split('\n')
        .map((l) => l.trim())
        .find((l) => l.length > 4)
        ?.slice(0, 50) ||
      '새 공공 제안서 프로젝트';
    onStartProject(inferredTitle, rawText.trim(), false);
  }

  return (
    <div className="main-container narrow">
      <section className="hero">
        <h1>
          공공 RFP의 요구사항과 배점표를 분석해
          <br />
          누락 없는 제안서 초안을 한 번에 구성합니다
        </h1>
        <p>
          전담 제안 인력이 없는 중소·1인 기업과 초기 창업팀을 위해, PDF 업로드부터 배점 기반
          목차 설계, 조사 가이드, 초안 작성, 요구사항 누락 점검, Word/Markdown 내보내기까지
          하나의 흐름으로 제공합니다.
        </p>
      </section>

      <div className="flow-strip">
        <div className="flow-card">
          <div className="flow-index">1</div>
          <div>
            <h3>RFP 분석 & 배점 추출</h3>
            <p>요구사항 ID와 평가 배점표를 구조화하고 누락 없이 검수합니다.</p>
          </div>
        </div>
        <div className="flow-card">
          <div className="flow-index">2</div>
          <div>
            <h3>배점 기반 목차 & 조사 가이드</h3>
            <p>높은 배점에 더 많은 비중을 두고 필수 조사 키워드를 자동 배치합니다.</p>
          </div>
        </div>
        <div className="flow-card">
          <div className="flow-index">3</div>
          <div>
            <h3>초안 작성 & 누락 체크리스트</h3>
            <p>프롬프트 복사·결과 적용 후 `.docx` / `.md` 문서로 즉시 내보냅니다.</p>
          </div>
        </div>
      </div>

      <section className="surface surface-pad">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 10,
            marginBottom: 14,
          }}
        >
          <div className="tabs" style={{ marginBottom: 0 }}>
            <button
              type="button"
              className={`tab-btn ${inputMode === 'pdf' ? 'active' : ''}`}
              onClick={() => setInputMode('pdf')}
            >
              PDF 파일 업로드
            </button>
            <button
              type="button"
              className={`tab-btn ${inputMode === 'text' ? 'active' : ''}`}
              onClick={() => setInputMode('text')}
            >
              텍스트 직접 입력
            </button>
          </div>

          <div className="header-actions">
            <button
              type="button"
              className="btn btn-soft btn-sm"
              onClick={() => onStartProject(SAMPLE_RFP_TITLE, SAMPLE_RFP_TEXT, true)}
            >
              <Sparkles size={14} />
              샘플 RFP로 바로 체험
            </button>
            {projectCount > 0 && (
              <button
                type="button"
                className="btn btn-sm"
                onClick={onOpenProjects}
              >
                <FolderOpen size={14} />
                내 프로젝트 ({projectCount})
              </button>
            )}
          </div>
        </div>

        {extractError && (
          <div className="alert alert-warning" style={{ marginBottom: 14 }} role="alert">
            <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
            <div style={{ flex: 1 }}>
              <div>{extractError}</div>
              {inputMode === 'pdf' && (
                <button
                  type="button"
                  className="btn btn-sm"
                  style={{ marginTop: 8 }}
                  onClick={() => {
                    setInputMode('text');
                    setExtractError('');
                  }}
                >
                  텍스트 직접 입력으로 전환
                </button>
              )}
            </div>
          </div>
        )}

        {extractedInfo && (
          <div className="alert alert-success" style={{ marginBottom: 14 }}>
            <FileText size={16} style={{ flexShrink: 0, marginTop: 2 }} />
            <div>{extractedInfo}</div>
          </div>
        )}

        {inputMode === 'pdf' ? (
          <div
            className={`dropzone ${dragActive ? 'drag-active' : ''}`}
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click();
            }}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,application/pdf"
              style={{ display: 'none' }}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void processFile(file);
                e.target.value = '';
              }}
            />
            <div className="dropzone-icon">
              <Upload size={22} />
            </div>
            <p className="dropzone-title">
              {isExtracting
                ? 'PDF 텍스트를 추출하는 중입니다...'
                : 'RFP PDF 파일을 여기로 끌어다 놓거나 클릭해 선택하세요'}
            </p>
            <p className="dropzone-sub">
              최대 20MB · 약 100페이지 이하 지원 (HWP/스캔 PDF는 텍스트 직접 입력 이용)
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="field">
              <label className="field-label" htmlFor="new-project-title">
                프로젝트명 (선택)
              </label>
              <input
                id="new-project-title"
                className="input"
                type="text"
                placeholder="예: 2026년 지역 소상공인 AI 플랫폼 구축"
                value={projectTitle}
                onChange={(e) => setProjectTitle(e.target.value)}
              />
            </div>

            <div className="field">
              <label className="field-label" htmlFor="new-project-rfp">
                RFP 원문 텍스트
              </label>
              <textarea
                id="new-project-rfp"
                className="textarea"
                rows={10}
                placeholder="제안요청서(RFP)의 사업 개요, 평가 배점표, 요구사항 목록을 붙여넣어 주세요."
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>
                현재 {rawText.length.toLocaleString()}자 입력됨 · 데이터는 브라우저에 자동 저장됩니다.
              </span>
              <button type="submit" className="btn btn-primary btn-lg">
                프로젝트 시작 및 분석
                <ArrowRight size={16} />
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
