import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export const MAX_PDF_BYTES = 20 * 1024 * 1024; // 20MB (R1)
export const MAX_PDF_PAGES = 100; // ~100 pages (R1)

export interface PdfExtractResult {
  ok: true;
  text: string;
  pageCount: number;
  truncated: boolean;
}

export interface PdfExtractError {
  ok: false;
  code: 'invalid_type' | 'too_large' | 'scanned_pdf' | 'parse_error';
  message: string;
}

export async function extractTextFromPdf(
  file: File,
): Promise<PdfExtractResult | PdfExtractError> {
  const lowerName = file.name.toLowerCase();
  const isPdf = file.type === 'application/pdf' || lowerName.endsWith('.pdf');
  if (!isPdf) {
    return {
      ok: false,
      code: 'invalid_type',
      message: 'PDF 파일(.pdf)만 업로드할 수 있습니다. HWP/DOCX 문서는 텍스트를 복사해 직접 입력해 주세요.',
    };
  }

  if (file.size > MAX_PDF_BYTES) {
    return {
      ok: false,
      code: 'too_large',
      message: `파일 크기가 20MB를 초과했습니다 (현재 ${(file.size / (1024 * 1024)).toFixed(1)}MB). 주요 요구사항 페이지만 발췌해 올려 주세요.`,
    };
  }

  try {
    const buffer = await file.arrayBuffer();
    const loadingTask = pdfjsLib.getDocument({ data: buffer });
    const doc = await loadingTask.promise;

    const totalPages = doc.numPages;
    const pagesToRead = Math.min(totalPages, MAX_PDF_PAGES);
    const chunks: string[] = [];

    for (let pageNum = 1; pageNum <= pagesToRead; pageNum++) {
      const page = await doc.getPage(pageNum);
      const content = await page.getTextContent();
      const pageText = content.items
        .map((item) => ('str' in item ? item.str : ''))
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim();

      if (pageText) {
        chunks.push(`[${pageNum}페이지]\n${pageText}`);
      }
    }

    const combined = chunks.join('\n\n').trim();
    if (combined.length < 40) {
      return {
        ok: false,
        code: 'scanned_pdf',
        message:
          '스캔 이미지 기반 PDF로 보여 텍스트를 추출하지 못했습니다. 아래 "텍스트 직접 입력" 탭에 RFP 내용을 붙여넣어 주세요.',
      };
    }

    return {
      ok: true,
      text: combined,
      pageCount: pagesToRead,
      truncated: totalPages > MAX_PDF_PAGES,
    };
  } catch {
    return {
      ok: false,
      code: 'parse_error',
      message:
        'PDF 파일을 읽는 중 오류가 발생했습니다. 암호화된 파일이거나 손상되었을 수 있습니다. 텍스트 직접 입력으로 진행해 주세요.',
    };
  }
}
