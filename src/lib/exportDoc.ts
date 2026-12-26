import {
  AlignmentType,
  BorderStyle,
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import type { Project, ProposalSection, RfpRequirement } from '../types/schema';

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function safeFilename(title: string, ext: string): string {
  const cleaned = title
    .replace(/[\\/:*?"<>|]+/g, ' ')
    .replace(/\s+/g, '_')
    .trim()
    .slice(0, 60);
  return `${cleaned || '공공제안서_초안'}.${ext}`;
}

export function buildProposalMarkdown(
  project: Project,
  requirements: RfpRequirement[],
  sections: ProposalSection[],
): string {
  const sortedSections = [...sections].sort((a, b) => a.order_index - b.order_index);
  const coveredCount = requirements.filter((r) => r.is_covered).length;

  const lines: string[] = [
    `# ${project.title}`,
    '',
    `- **발주기관:** ${project.agency || '미지정'}`,
    `- **사업 예산:** ${project.budget_text || '미지정'}`,
    `- **사업 기간:** ${project.period_text || '미지정'}`,
    `- **요구사항 반영 현황:** ${coveredCount} / ${requirements.length}건`,
    '',
    '---',
    '',
    '## 요구사항 추적표',
    '',
    '| 요구사항 ID | 구분 | 제목 | 배점 | 반영 여부 |',
    '| :--- | :--- | :--- | ---: | :---: |',
    ...requirements.map(
      (r) =>
        `| ${r.req_code} | ${r.category} | ${r.title} | ${r.weight_score}점 | ${r.is_covered ? '반영' : '미반영'} |`,
    ),
    '',
    '---',
    '',
  ];

  for (const section of sortedSections) {
    lines.push(`## ${section.title}`);
    lines.push('');
    if (section.linked_req_ids.length > 0) {
      lines.push(`> 연계 요구사항: ${section.linked_req_ids.join(', ')}`);
      lines.push('');
    }
    if (section.draft_content.trim()) {
      lines.push(section.draft_content.trim());
    } else {
      lines.push('*(초안 미작성)*');
    }
    if (section.missing_notes.trim()) {
      lines.push('');
      lines.push('**[추가 증빙/확인 메모]**');
      lines.push(section.missing_notes.trim());
    }
    lines.push('');
    lines.push('---');
    lines.push('');
  }

  return lines.join('\n');
}

export function exportProposalAsMarkdown(
  project: Project,
  requirements: RfpRequirement[],
  sections: ProposalSection[],
): void {
  const md = buildProposalMarkdown(project, requirements, sections);
  const blob = new Blob(['\uFEFF' + md], { type: 'text/markdown;charset=utf-8' });
  triggerDownload(blob, safeFilename(project.title, 'md'));
}

function parseInlineRuns(text: string, fontSize = 21): TextRun[] {
  const runs: TextRun[] = [];
  const pattern = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      runs.push(
        new TextRun({
          text: text.slice(lastIndex, match.index),
          font: 'Malgun Gothic',
          size: fontSize,
        }),
      );
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      runs.push(
        new TextRun({
          text: token.slice(2, -2),
          bold: true,
          font: 'Malgun Gothic',
          size: fontSize,
        }),
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      runs.push(
        new TextRun({
          text: token.slice(1, -1),
          font: 'Consolas',
          size: fontSize - 1,
        }),
      );
    }
    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    runs.push(
      new TextRun({
        text: text.slice(lastIndex),
        font: 'Malgun Gothic',
        size: fontSize,
      }),
    );
  }

  return runs.length > 0 ? runs : [new TextRun({ text: '', font: 'Malgun Gothic', size: fontSize })];
}

function buildDocxTable(rows: string[][]): Table {
  const border = {
    style: BorderStyle.SINGLE,
    size: 4,
    color: 'CBD5E1',
  };

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: rows.map((cells, rowIdx) => {
      const isHeader = rowIdx === 0;
      return new TableRow({
        tableHeader: isHeader,
        children: cells.map(
          (cellText) =>
            new TableCell({
              shading: isHeader
                ? { type: ShadingType.CLEAR, color: 'auto', fill: 'EFF6FF' }
                : undefined,
              borders: { top: border, bottom: border, left: border, right: border },
              margins: { top: 80, bottom: 80, left: 120, right: 120 },
              children: [
                new Paragraph({
                  children: [
                    new TextRun({
                      text: cellText.replace(/\*\*/g, '').trim(),
                      bold: isHeader,
                      font: 'Malgun Gothic',
                      size: 19,
                    }),
                  ],
                }),
              ],
            }),
        ),
      });
    }),
  });
}

function markdownToDocxChildren(markdown: string): Array<Paragraph | Table> {
  const lines = markdown.split(/\r?\n/);
  const children: Array<Paragraph | Table> = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Markdown table block
    if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
      const tableLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        tableLines.push(lines[i].trim());
        i++;
      }
      const parsedRows = tableLines
        .filter((l) => !/^\|[\s:|-]+\|$/.test(l))
        .map((l) =>
          l
            .slice(1, -1)
            .split('|')
            .map((cell) => cell.trim()),
        );
      if (parsedRows.length > 0) {
        children.push(buildDocxTable(parsedRows));
        children.push(new Paragraph({ text: '', spacing: { after: 100 } }));
      }
      continue;
    }

    if (trimmed.startsWith('### ')) {
      children.push(
        new Paragraph({
          heading: HeadingLevel.HEADING_3,
          spacing: { before: 180, after: 80 },
          children: [
            new TextRun({
              text: trimmed.slice(4),
              bold: true,
              font: 'Malgun Gothic',
              size: 23,
              color: '1E3A8A',
            }),
          ],
        }),
      );
    } else if (trimmed.startsWith('## ')) {
      children.push(
        new Paragraph({
          heading: HeadingLevel.HEADING_2,
          spacing: { before: 240, after: 100 },
          children: [
            new TextRun({
              text: trimmed.slice(3),
              bold: true,
              font: 'Malgun Gothic',
              size: 26,
              color: '0F172A',
            }),
          ],
        }),
      );
    } else if (/^[-*]\s+/.test(trimmed)) {
      children.push(
        new Paragraph({
          bullet: { level: 0 },
          spacing: { after: 60 },
          children: parseInlineRuns(trimmed.replace(/^[-*]\s+/, '')),
        }),
      );
    } else if (/^\d+\.\s+/.test(trimmed)) {
      children.push(
        new Paragraph({
          indent: { left: 320 },
          spacing: { after: 60 },
          children: parseInlineRuns(trimmed),
        }),
      );
    } else if (trimmed.startsWith('> ')) {
      children.push(
        new Paragraph({
          indent: { left: 260 },
          spacing: { before: 60, after: 80 },
          children: [
            new TextRun({
              text: trimmed.slice(2),
              italics: true,
              color: '475569',
              font: 'Malgun Gothic',
              size: 20,
            }),
          ],
        }),
      );
    } else if (trimmed === '---') {
      // skip raw horizontal rules in docx
    } else {
      children.push(
        new Paragraph({
          spacing: { after: 80 },
          children: parseInlineRuns(trimmed),
        }),
      );
    }

    i++;
  }

  return children;
}

export async function exportProposalAsDocx(
  project: Project,
  requirements: RfpRequirement[],
  sections: ProposalSection[],
): Promise<void> {
  const sortedSections = [...sections].sort((a, b) => a.order_index - b.order_index);
  const coveredCount = requirements.filter((r) => r.is_covered).length;

  const docChildren: Array<Paragraph | Table> = [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 600, after: 200 },
      children: [
        new TextRun({
          text: '제 안 서',
          bold: true,
          font: 'Malgun Gothic',
          size: 44,
          color: '1E3A8A',
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 400 },
      children: [
        new TextRun({
          text: project.title,
          bold: true,
          font: 'Malgun Gothic',
          size: 32,
          color: '0F172A',
        }),
      ],
    }),
    buildDocxTable([
      ['항목', '내용'],
      ['발주기관', project.agency || '미지정'],
      ['사업 예산', project.budget_text || '미지정'],
      ['사업 기간', project.period_text || '미지정'],
      ['요구사항 반영 현황', `${coveredCount} / ${requirements.length}건`],
    ]),
    new Paragraph({ text: '', spacing: { after: 280 } }),
    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      spacing: { before: 240, after: 140 },
      children: [
        new TextRun({
          text: '요구사항 추적표',
          bold: true,
          font: 'Malgun Gothic',
          size: 28,
          color: '1E3A8A',
        }),
      ],
    }),
    buildDocxTable([
      ['ID', '구분', '요구사항 제목', '배점', '반영 여부'],
      ...requirements.map((r) => [
        r.req_code,
        r.category,
        r.title,
        `${r.weight_score}점`,
        r.is_covered ? '반영' : '미반영',
      ]),
    ]),
  ];

  for (const section of sortedSections) {
    docChildren.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_1,
        spacing: { before: 360, after: 120 },
        children: [
          new TextRun({
            text: section.title,
            bold: true,
            font: 'Malgun Gothic',
            size: 28,
            color: '0F172A',
          }),
        ],
      }),
    );

    if (section.linked_req_ids.length > 0) {
      docChildren.push(
        new Paragraph({
          spacing: { after: 100 },
          children: [
            new TextRun({
              text: `연계 요구사항: ${section.linked_req_ids.join(', ')}`,
              color: '1D4ED8',
              font: 'Malgun Gothic',
              size: 19,
            }),
          ],
        }),
      );
    }

    if (section.draft_content.trim()) {
      docChildren.push(...markdownToDocxChildren(section.draft_content));
    } else {
      docChildren.push(
        new Paragraph({
          children: [
            new TextRun({
              text: '(초안 미작성)',
              italics: true,
              color: '64748B',
              font: 'Malgun Gothic',
              size: 20,
            }),
          ],
        }),
      );
    }

    if (section.missing_notes.trim()) {
      docChildren.push(
        new Paragraph({
          spacing: { before: 140, after: 60 },
          children: [
            new TextRun({
              text: '[추가 증빙 / 확인 메모]',
              bold: true,
              color: 'B45309',
              font: 'Malgun Gothic',
              size: 20,
            }),
          ],
        }),
      );
      docChildren.push(...markdownToDocxChildren(section.missing_notes));
    }
  }

  const doc = new Document({
    sections: [
      {
        properties: {},
        children: docChildren,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  triggerDownload(blob, safeFilename(project.title, 'docx'));
}
