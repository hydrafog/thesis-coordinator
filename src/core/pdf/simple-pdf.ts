function escapePdfText(value: string): string {
  return value
    .replace(/[^\x20-\x7E]/g, "?")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function wrapLines(text: string, maxChars: number): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) {
    return [""];
  }
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= maxChars) {
      current = `${current} ${word}`;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) {
    lines.push(current);
  }
  return lines;
}

type PdfLine = { text: string; size: number; gap: number };

const FONT_OBJECT_ID = 3;

function paginate(lines: PdfLine[]): string[][] {
  const pages: string[][] = [];
  let currentCommands: string[] = ["BT"];
  let cursorY = 760;

  for (const entry of lines) {
    if (cursorY < 64) {
      currentCommands.push("ET");
      pages.push(currentCommands);
      currentCommands = ["BT"];
      cursorY = 760;
    }
    if (entry.text.length > 0) {
      currentCommands.push(`/F1 ${entry.size} Tf`);
      currentCommands.push(
        `1 0 0 1 56 ${cursorY} Tm (${escapePdfText(entry.text)}) Tj`,
      );
    }
    cursorY -= entry.gap;
  }
  currentCommands.push("ET");
  pages.push(currentCommands);
  return pages;
}

function buildPageObjects(pages: string[][]): {
  objects: string[];
  pageObjectIds: number[];
} {
  const objects: string[] = [];
  const pageObjectIds: number[] = [];

  let nextId = 4;
  for (const pageCommands of pages) {
    const pageId = nextId++;
    const contentId = nextId++;
    pageObjectIds.push(pageId);
    const streamBody = `${pageCommands.join("\n")}\n`;
    objects.push(
      `${pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 ${FONT_OBJECT_ID} 0 R >> >> /Contents ${contentId} 0 R >>\nendobj\n`,
    );
    objects.push(
      `${contentId} 0 obj\n<< /Length ${Buffer.byteLength(streamBody, "utf8")} >>\nstream\n${streamBody}endstream\nendobj\n`,
    );
  }
  return { objects, pageObjectIds };
}

function serializeObjects(allObjects: string[]): Buffer {
  const chunks: string[] = ["%PDF-1.4\n"];
  const offsets: number[] = [0];
  let currentLength = Buffer.byteLength(chunks[0] ?? "", "utf8");

  for (const object of allObjects) {
    offsets.push(currentLength);
    chunks.push(object);
    currentLength += Buffer.byteLength(object, "utf8");
  }

  const xrefOffset = currentLength;
  chunks.push(
    `xref\n0 ${allObjects.length + 1}\n`,
    "0000000000 65535 f \n",
    ...offsets
      .slice(1)
      .map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`),
    `trailer\n<< /Size ${allObjects.length + 1} /Root 1 0 R >>\n`,
    `startxref\n${xrefOffset}\n%%EOF\n`,
  );

  return Buffer.from(chunks.join(""), "utf8");
}

export class SimplePdfBuilder {
  private readonly lines: PdfLine[] = [];

  addHeader(title: string, subtitle?: string): this {
    this.lines.push({ text: title, size: 16, gap: 22 });
    if (subtitle) {
      this.lines.push({ text: subtitle, size: 11, gap: 22 });
    }
    return this;
  }

  addField(label: string, value: string): this {
    const wrapped = wrapLines(`${label}: ${value}`, 78);
    wrapped.forEach((line, index) => {
      this.lines.push({
        text: line,
        size: 11,
        gap: index === wrapped.length - 1 ? 16 : 13,
      });
    });
    return this;
  }

  addHeading(heading: string): this {
    this.lines.push({ text: "", size: 10, gap: 8 });
    this.lines.push({ text: heading, size: 13, gap: 18 });
    return this;
  }

  addLine(text: string, size = 10, gap = 14): this {
    for (const line of wrapLines(text, 82)) {
      this.lines.push({ text: line, size, gap });
    }
    return this;
  }

  addSpacer(gap = 10): this {
    this.lines.push({ text: "", size: 10, gap });
    return this;
  }

  build(): Buffer {
    const pages = paginate(this.lines);
    const { objects, pageObjectIds } = buildPageObjects(pages);

    const allObjects = [
      "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
      `2 0 obj\n<< /Type /Pages /Kids [${pageObjectIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pageObjectIds.length} >>\nendobj\n`,
      `${FONT_OBJECT_ID} 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n`,
      ...objects,
    ];

    return serializeObjects(allObjects);
  }
}
