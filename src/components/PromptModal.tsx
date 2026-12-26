import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import { buildRepairPrompt, extractAndParseJson } from '../lib/prompts';

interface PromptModalProps {
  title: string;
  subtitle: string;
  promptText: string;
  sampleJsonObject: unknown;
  validate: (data: unknown) => string | unknown;
  onApply: (parsed: unknown, rawResponse: string) => void;
  onClose: () => void;
  onErrorRecord?: (rawResponse: string, errorMessage: string) => void;
}

export function PromptModal({
  title,
  subtitle,
  promptText,
  sampleJsonObject,
  validate,
  onApply,
  onClose,
  onErrorRecord,
}: PromptModalProps) {
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [copiedRepair, setCopiedRepair] = useState(false);
  const [rawResponse, setRawResponse] = useState('');
  const [parseError, setParseError] = useState('');

  async function handleCopyPrompt() {
    try {
      await navigator.clipboard.writeText(promptText);
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 1800);
    } catch {
      setParseError('클립보드 복사에 실패했습니다. 텍스트를 직접 선택해 복사해 주세요.');
    }
  }

  async function handleCopyRepair() {
    const repair = buildRepairPrompt(rawResponse, parseError);
    try {
      await navigator.clipboard.writeText(repair);
      setCopiedRepair(true);
      setTimeout(() => setCopiedRepair(false), 1800);
    } catch {
      // ignore
    }
  }

  function handleFillSample() {
    setRawResponse(JSON.stringify(sampleJsonObject, null, 2));
    setParseError('');
  }

  function handleApply() {
    const outcome = extractAndParseJson<unknown>(rawResponse);
    if (!outcome.ok) {
      setParseError(outcome.error);
      onErrorRecord?.(rawResponse, outcome.error);
      return;
    }

    const validated = validate(outcome.data);
    if (typeof validated === 'string') {
      setParseError(validated);
      onErrorRecord?.(rawResponse, validated);
      return;
    }

    setParseError('');
    onApply(validated, rawResponse);
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="prompt-modal-title">
      <div className="modal-card">
        <div className="modal-head">
          <div>
            <h2 id="prompt-modal-title" className="modal-title">
              {title}
            </h2>
            <p className="modal-sub">{subtitle}</p>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={onClose}
            aria-label="닫기"
          >
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          {/* Step 1: Copy prompt */}
          <div className="prompt-step-box">
            <div className="prompt-step-head">
              <span className="prompt-step-label">
                1단계. 조립된 프롬프트를 복사해 Claude / ChatGPT / Gemini에 실행하세요
              </span>
              <button
                type="button"
                className={`btn btn-sm ${copiedPrompt ? 'btn-success' : 'btn-soft'}`}
                onClick={handleCopyPrompt}
              >
                {copiedPrompt ? <Check size={14} /> : <Copy size={14} />}
                {copiedPrompt ? '복사됨' : '프롬프트 복사'}
              </button>
            </div>
            <textarea
              className="textarea textarea-mono"
              rows={7}
              value={promptText}
              readOnly
              aria-label="생성된 프롬프트 원문"
            />
          </div>

          {/* Step 2: Paste JSON response */}
          <div className="prompt-step-box">
            <div className="prompt-step-head">
              <span className="prompt-step-label">
                2단계. LLM이 출력한 JSON 응답을 붙여넣고 결과를 적용하세요
              </span>
              <button
                type="button"
                className="btn btn-sm"
                onClick={handleFillSample}
              >
                <Sparkles size={14} />
                샘플 응답 자동 채우기
              </button>
            </div>
            <textarea
              className="textarea textarea-mono"
              rows={8}
              placeholder='응답 전체를 그대로 붙여넣어도 코드 블록 또는 첫 { ~ 마지막 } 구간을 자동으로 추출합니다.'
              value={rawResponse}
              onChange={(e) => {
                setRawResponse(e.target.value);
                if (parseError) setParseError('');
              }}
              aria-label="LLM JSON 응답 입력란"
            />
          </div>

          {parseError && (
            <div className="alert alert-danger" role="alert">
              <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600, marginBottom: 4 }}>JSON 파싱/검증 실패</div>
                <div>{parseError}</div>
                <button
                  type="button"
                  className="btn btn-sm btn-danger"
                  style={{ marginTop: 8 }}
                  onClick={handleCopyRepair}
                >
                  {copiedRepair ? <Check size={13} /> : <Wrench size={13} />}
                  {copiedRepair ? '복구 프롬프트 복사됨' : '형식 복구 프롬프트 복사'}
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="modal-foot">
          <span style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>
            API 키 없이 안전하게 동작하며, 모든 원문과 응답은 프로젝트 작업 큐에 보관됩니다.
          </span>
          <div className="header-actions">
            <button type="button" className="btn" onClick={onClose}>
              취소
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleApply}
              disabled={!rawResponse.trim()}
            >
              결과 적용
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
