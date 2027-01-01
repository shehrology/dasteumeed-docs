import {
  AlignmentType,
  BorderStyle,
  Document,
  ExternalHyperlink,
  Footer,
  Header,
  ImageRun,
  Packer,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  UnderlineType,
  VerticalAlign,
  WidthType,
  convertInchesToTwip,
  convertMillimetersToTwip,
} from "docx";
import type { DocumentInput } from "../types/document";
import { hasUrdu, formatMeetingTime } from "./formatter";

type DocxBlock = Paragraph | Table;

async function getCleanLogoBytes(): Promise<Uint8Array> {
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.src = "/assets/logo.png";

  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error("Logo file load nahi ho saki."));
  });

  const canvas = document.createElement("canvas");
  canvas.width = img.naturalWidth || 512;
  canvas.height = img.naturalHeight || 512;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas context unavailable.");

  ctx.drawImage(img, 0, 0);
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = imageData.data;

  for (let i = 0; i < data.length; i += 4) {
    if (data[i] > 235 && data[i + 1] > 230 && data[i + 2] > 220) {
      data[i + 3] = 0;
    }
  }
  ctx.putImageData(imageData, 0, 0);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("PNG export failed."))), "image/png");
  });
  return new Uint8Array(await blob.arrayBuffer());
}

function rgbToHex(color: string | null | undefined): string | undefined {
  if (!color) return undefined;
  const c = color.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(c)) return c.slice(1).toUpperCase();
  const m = c.match(/^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/);
  if (!m) return undefined;
  return [m[1], m[2], m[3]]
    .map((n) => Math.max(0, Math.min(255, parseInt(n, 10))).toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase();
}

function parseAlignment(align: string | undefined, isRtl: boolean) {
  if (align === "center") return AlignmentType.CENTER;
  if (align === "right") return AlignmentType.RIGHT;
  if (align === "justify") return AlignmentType.JUSTIFIED;
  if (align === "left") return AlignmentType.LEFT;
  return isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT;
}

interface RunStyle {
  bold?: boolean;
  italics?: boolean;
  underline?: boolean;
  strike?: boolean;
  color?: string;
  highlight?: string;
  font?: string;
  size?: number;
}

function extractInlineRuns(node: Node, style: RunStyle = {}): (TextRun | ExternalHyperlink)[] {
  const runs: (TextRun | ExternalHyperlink)[] = [];

  if (node.nodeType === Node.TEXT_NODE) {
    const text = node.textContent || "";
    if (!text) return runs;
    const urdu = hasUrdu(text);
    runs.push(
      new TextRun({
        text,
        bold: style.bold,
        italics: style.italics,
        underline: style.underline ? { type: UnderlineType.SINGLE } : undefined,
        strike: style.strike,
        color: style.color || "000000",
        shading: style.highlight
          ? { type: ShadingType.CLEAR, fill: style.highlight, color: "auto" }
          : undefined,
        font: style.font || (urdu ? "Jameel Noori Nastaleeq" : "Calibri"),
        size: style.size || (urdu ? 24 : 21),
        rightToLeft: urdu || undefined,
      })
    );
    return runs;
  }

  if (node.nodeType !== Node.ELEMENT_NODE) return runs;
  const el = node as HTMLElement;
  const tag = el.tagName.toLowerCase();

  if (tag === "br") {
    runs.push(new TextRun({ break: 1 }));
    return runs;
  }

  const nextStyle: RunStyle = { ...style };
  if (tag === "strong" || tag === "b") nextStyle.bold = true;
  if (tag === "em" || tag === "i") nextStyle.italics = true;
  if (tag === "u") nextStyle.underline = true;
  if (tag === "s" || tag === "del" || tag === "strike") nextStyle.strike = true;
  if (tag === "mark") nextStyle.highlight = rgbToHex(el.style.backgroundColor) || "FEF08A";

  if (el.style.color) {
    const hex = rgbToHex(el.style.color);
    if (hex) nextStyle.color = hex;
  }
  if (el.style.backgroundColor && tag !== "mark") {
    const hex = rgbToHex(el.style.backgroundColor);
    if (hex) nextStyle.highlight = hex;
  }
  if (el.style.fontFamily) {
    nextStyle.font = el.style.fontFamily.replace(/['"]/g, "").split(",")[0].trim();
  }
  if (el.style.fontSize) {
    const px = parseFloat(el.style.fontSize);
    if (!Number.isNaN(px)) nextStyle.size = Math.round(px * 1.5);
  }

  if (tag === "a" && el.getAttribute("href")) {
    const href = el.getAttribute("href")!;
    const linkRuns = Array.from(el.childNodes).flatMap((child) =>
      extractInlineRuns(child, { ...nextStyle, color: "065F46", underline: true })
    );
    runs.push(
      new ExternalHyperlink({
        link: href,
        children: linkRuns.filter((r): r is TextRun => r instanceof TextRun),
      })
    );
    return runs;
  }

  for (const child of Array.from(el.childNodes)) {
    runs.push(...extractInlineRuns(child, nextStyle));
  }
  return runs;
}

function htmlToDocxBlocks(html: string): DocxBlock[] {
  const parser = new DOMParser();
  const parsed = parser.parseFromString(html || "<p></p>", "text/html");
  const blocks: DocxBlock[] = [];

  const convertElement = (el: HTMLElement) => {
    const tag = el.tagName.toLowerCase();

    if (tag === "p" || /^h[1-6]$/.test(tag)) {
      const textContent = el.textContent || "";
      const dirAttr = el.getAttribute("dir");
      const isRtl = dirAttr === "rtl" || (dirAttr !== "ltr" && hasUrdu(textContent));
      const indentLevel = parseInt(el.getAttribute("data-indent") || "0", 10) || 0;
      const baseStyle: RunStyle = /^h[1-6]$/.test(tag)
        ? { bold: true, color: "000000", size: 24 }
        : {};
      const children = extractInlineRuns(el, baseStyle);

      blocks.push(
        new Paragraph({
          alignment: parseAlignment(el.style.textAlign, isRtl),
          bidirectional: isRtl,
          indent: indentLevel > 0 ? { left: indentLevel * 360 } : undefined,
          spacing: { after: 120 },
          children: children.length > 0 ? children : [new TextRun("")],
        })
      );
      return;
    }

    if (tag === "ul" || tag === "ol") {
      const items = Array.from(el.children).filter((c) => c.tagName.toLowerCase() === "li") as HTMLElement[];
      items.forEach((li, idx) => {
        const textContent = li.textContent || "";
        const isRtl = hasUrdu(textContent);
        const prefix = tag === "ol" ? `${idx + 1}. ` : "• ";
        const children = [
          new TextRun({ text: prefix, bold: true, color: "000000", size: 21 }),
          ...extractInlineRuns(li),
        ];
        blocks.push(
          new Paragraph({
            alignment: isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
            bidirectional: isRtl,
            indent: { left: 360 },
            spacing: { after: 80 },
            children,
          })
        );
      });
      return;
    }

    if (tag === "table") {
      const rows = Array.from(el.querySelectorAll("tr"));
      if (rows.length === 0) return;
      const tableRows = rows.map((tr) => {
        const cells = Array.from(tr.children).filter((c) =>
          ["td", "th"].includes(c.tagName.toLowerCase())
        ) as HTMLElement[];
        return new TableRow({
          children: cells.map((cell) => {
            const isHeader = cell.tagName.toLowerCase() === "th";
            const cellText = cell.textContent || "";
            const isRtl = hasUrdu(cellText);
            return new TableCell({
              shading: isHeader
                ? { type: ShadingType.CLEAR, fill: "F3F4F6", color: "auto" }
                : undefined,
              margins: { top: 80, bottom: 80, left: 100, right: 100 },
              children: [
                new Paragraph({
                  alignment: isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
                  bidirectional: isRtl,
                  children: extractInlineRuns(cell, isHeader ? { bold: true } : {}),
                }),
              ],
            });
          }),
        });
      });

      blocks.push(
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: tableRows,
        })
      );
      blocks.push(new Paragraph({ text: "", spacing: { after: 80 } }));
      return;
    }

    for (const child of Array.from(el.children) as HTMLElement[]) {
      convertElement(child);
    }
  };

  for (const child of Array.from(parsed.body.children) as HTMLElement[]) {
    convertElement(child);
  }

  return blocks.length > 0 ? blocks : [new Paragraph({ text: "" })];
}

export async function downloadDocumentDocx(docInput: DocumentInput): Promise<void> {
  const logoBytes = await getCleanLogoBytes();

  const noBorder = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };
  const greenBorder = { style: BorderStyle.SINGLE, size: 12, color: "065F46" };
  const subtleBorder = { style: BorderStyle.SINGLE, size: 4, color: "9CA3AF" };
  const blackBorder = { style: BorderStyle.SINGLE, size: 6, color: "000000" };

  // EXACT APPROVED LETTERHEAD HEADER (UNCHANGED)
  const headerTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: {
      top: noBorder,
      left: noBorder,
      right: noBorder,
      insideHorizontal: noBorder,
      insideVertical: noBorder,
      bottom: greenBorder,
    },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: 22, type: WidthType.PERCENTAGE },
            verticalAlign: VerticalAlign.CENTER,
            margins: { bottom: 120 },
            borders: { top: noBorder, left: noBorder, right: noBorder, bottom: greenBorder },
            children: [
              new Paragraph({
                alignment: AlignmentType.LEFT,
                children: [
                  new ImageRun({
                    data: logoBytes,
                    transformation: { width: 100, height: 100 },
                    type: "png",
                  }),
                ],
              }),
            ],
          }),
          new TableCell({
            width: { size: 78, type: WidthType.PERCENTAGE },
            verticalAlign: VerticalAlign.CENTER,
            margins: { bottom: 120 },
            borders: { top: noBorder, left: noBorder, right: noBorder, bottom: greenBorder },
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 60 },
                children: [
                  new TextRun({ text: "Dast-e-Umeed Welfare   ", bold: true, size: 32, color: "065F46", font: "Calibri" }),
                  new TextRun({ text: "دستِ امید ویلفیئر", bold: true, size: 30, color: "065F46", font: "Jameel Noori Nastaleeq", rightToLeft: true }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 40 },
                children: [new TextRun({ text: "Village Hund, Swabi, Khyber Pakhtunkhwa, Pakistan", size: 18, color: "4B5563", font: "Calibri" })],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [new TextRun({ text: "WhatsApp: 03401820187   |   Email: dasteumeedofficial@gmail.com", size: 18, color: "4B5563", font: "Calibri" })],
              }),
            ],
          }),
        ],
      }),
    ],
  });

  const bodyBlocks: DocxBlock[] = [];
  const richBlocks = htmlToDocxBlocks(docInput.contentHtml);

  if (docInput.templateId === "ration_slip") {
    bodyBlocks.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        border: { bottom: blackBorder },
        spacing: { after: 160 },
        children: [
          new TextRun({ text: "OFFICIAL BENEFICIARY RECEIPT", bold: true, size: 28, color: "000000", font: "Calibri" }),
        ],
      }),
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [
          new TableRow({
            children: [
              new TableCell({
                width: { size: 50, type: WidthType.PERCENTAGE },
                margins: { top: 70, bottom: 70, left: 100, right: 100 },
                children: [
                  new Paragraph({
                    children: [
                      new TextRun({ text: "Receiving Date: ", bold: true, size: 20, color: "000000" }),
                      new TextRun({ text: docInput.date || "____/____/2027", size: 20, color: "000000" }),
                    ],
                  }),
                ],
              }),
              new TableCell({
                width: { size: 50, type: WidthType.PERCENTAGE },
                margins: { top: 70, bottom: 70, left: 100, right: 100 },
                children: [
                  new Paragraph({
                    children: [
                      new TextRun({ text: "Slip Reference No.: ", bold: true, size: 20, color: "000000" }),
                      new TextRun({ text: docInput.referenceNo || "___________", size: 20, color: "000000" }),
                    ],
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
      new Paragraph({ text: "", spacing: { after: 120 } }),
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [
          new TableRow({
            children: [
              new TableCell({
                width: { size: 42, type: WidthType.PERCENTAGE },
                margins: { top: 80, bottom: 80, left: 100, right: 100 },
                children: [new Paragraph({ children: [new TextRun({ text: "Field Name", bold: true, size: 20, color: "000000" })] })],
              }),
              new TableCell({
                width: { size: 58, type: WidthType.PERCENTAGE },
                margins: { top: 80, bottom: 80, left: 100, right: 100 },
                children: [new Paragraph({ children: [new TextRun({ text: "Beneficiary Information / Details", bold: true, size: 20, color: "000000" })] })],
              }),
            ],
          }),
          ...[
            ["1. Beneficiary Name", "راشن وصول کرنے والے کا نام", docInput.recipientName || ""],
            ["2. Mobile Number", "موبائل نمبر", docInput.recipientPhone || ""],
            ["3. Complete Address", "مکمل پتہ", docInput.recipientAddress || ""],
          ].map(
            ([en, ur, val]) =>
              new TableRow({
                children: [
                  new TableCell({
                    width: { size: 42, type: WidthType.PERCENTAGE },
                    margins: { top: 80, bottom: 80, left: 100, right: 100 },
                    children: [
                      new Paragraph({ children: [new TextRun({ text: en, bold: true, size: 20, color: "000000" })] }),
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        bidirectional: true,
                        children: [new TextRun({ text: ur, bold: true, size: 22, color: "000000", font: "Jameel Noori Nastaleeq", rightToLeft: true })],
                      }),
                    ],
                  }),
                  new TableCell({
                    width: { size: 58, type: WidthType.PERCENTAGE },
                    verticalAlign: VerticalAlign.CENTER,
                    margins: { top: 80, bottom: 80, left: 100, right: 100 },
                    children: [
                      new Paragraph({
                        alignment: hasUrdu(val) ? AlignmentType.RIGHT : AlignmentType.LEFT,
                        bidirectional: hasUrdu(val),
                        children: [new TextRun({ text: val, size: 21, color: "000000", font: hasUrdu(val) ? "Jameel Noori Nastaleeq" : "Calibri" })],
                      }),
                    ],
                  }),
                ],
              })
          ),
          new TableRow({
            children: [
              new TableCell({
                width: { size: 42, type: WidthType.PERCENTAGE },
                margins: { top: 80, bottom: 80, left: 100, right: 100 },
                children: [
                  new Paragraph({ children: [new TextRun({ text: "4. Ration Details", bold: true, size: 20, color: "000000" })] }),
                  new Paragraph({
                    alignment: AlignmentType.RIGHT,
                    bidirectional: true,
                    children: [new TextRun({ text: "راشن کی تفصیلات", bold: true, size: 22, color: "000000", font: "Jameel Noori Nastaleeq", rightToLeft: true })],
                  }),
                ],
              }),
              new TableCell({
                width: { size: 58, type: WidthType.PERCENTAGE },
                margins: { top: 80, bottom: 80, left: 100, right: 100 },
                children: richBlocks,
              }),
            ],
          }),
        ],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        bidirectional: true,
        border: { top: subtleBorder, bottom: subtleBorder },
        spacing: { before: 160, after: 180 },
        children: [
          new TextRun({
            text: "میں تصدیق کرتا/کرتی ہوں کہ مجھے دستِ امید ویلفیئر کی جانب سے مذکورہ بالا راشن مکمل طور پر اور باعزت طریقے سے موصول ہو گیا ہے۔",
            bold: true,
            size: 22,
            color: "000000",
            font: "Jameel Noori Nastaleeq",
            rightToLeft: true,
          }),
        ],
      }),
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [
          new TableRow({
            children: [
              new TableCell({
                width: { size: 50, type: WidthType.PERCENTAGE },
                margins: { top: 100, bottom: 100, left: 120, right: 120 },
                children: [
                  new Paragraph({ children: [new TextRun({ text: "Recipient Signature / Thumb Impression", bold: true, size: 18, color: "000000" })] }),
                  new Paragraph({
                    alignment: AlignmentType.RIGHT,
                    bidirectional: true,
                    children: [new TextRun({ text: "وصول کنندہ کے دستخط / انگوٹھے کا نشان", bold: true, size: 20, color: "000000", font: "Jameel Noori Nastaleeq", rightToLeft: true })],
                  }),
                  new Paragraph({ text: "", spacing: { after: 550 } }),
                ],
              }),
              new TableCell({
                width: { size: 50, type: WidthType.PERCENTAGE },
                margins: { top: 100, bottom: 100, left: 120, right: 120 },
                children: [
                  new Paragraph({ children: [new TextRun({ text: "Authorized Representative / Delivery Person", bold: true, size: 18, color: "000000" })] }),
                  new Paragraph({
                    alignment: AlignmentType.RIGHT,
                    bidirectional: true,
                    children: [new TextRun({ text: "نمائندہ / راشن پہنچانے والے کے دستخط", bold: true, size: 20, color: "000000", font: "Jameel Noori Nastaleeq", rightToLeft: true })],
                  }),
                  new Paragraph({ text: "", spacing: { after: 420 } }),
                  new Paragraph({ children: [new TextRun({ text: docInput.representativeName || "Authorized Representative", size: 18, color: "374151" })] }),
                ],
              }),
            ],
          }),
        ],
      })
    );
  } else if (docInput.templateId === "meeting_minutes") {
    // MINUTES OF MEETING (Black & White Professional Corporate Style)
    const participants = [
      ...(docInput.selectedParticipants || []),
      ...(docInput.customParticipants ? docInput.customParticipants.split(",").map((s) => s.trim()).filter(Boolean) : []),
    ].join(", ");
    const agenda = (docInput.agendaItems || []).map((a) => a.trim()).filter(Boolean);
    const formattedTime = formatMeetingTime(docInput.meetingTime);

    bodyBlocks.push(
      new Paragraph({
        border: { bottom: blackBorder },
        spacing: { after: 160 },
        children: [new TextRun({ text: docInput.title || "Minutes of Meeting", bold: true, size: 28, color: "000000", font: "Calibri" })],
      }),
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [
          new TableRow({
            children: [
              new TableCell({
                width: { size: 50, type: WidthType.PERCENTAGE },
                margins: { top: 70, bottom: 70, left: 100, right: 100 },
                children: [
                  new Paragraph({
                    children: [
                      new TextRun({ text: "Meeting Date: ", bold: true, size: 20, color: "000000" }),
                      new TextRun({ text: docInput.date || "—", size: 20, color: "000000" }),
                    ],
                  }),
                ],
              }),
              new TableCell({
                width: { size: 50, type: WidthType.PERCENTAGE },
                margins: { top: 70, bottom: 70, left: 100, right: 100 },
                children: [
                  new Paragraph({
                    children: [
                      new TextRun({ text: "Meeting Time: ", bold: true, size: 20, color: "000000" }),
                      new TextRun({ text: formattedTime, size: 20, color: "000000" }),
                    ],
                  }),
                ],
              }),
            ],
          }),
          new TableRow({
            children: [
              new TableCell({
                width: { size: 50, type: WidthType.PERCENTAGE },
                margins: { top: 70, bottom: 70, left: 100, right: 100 },
                children: [
                  new Paragraph({
                    children: [
                      new TextRun({ text: "Reference No.: ", bold: true, size: 20, color: "000000" }),
                      new TextRun({ text: docInput.referenceNo || "—", size: 20, color: "000000" }),
                    ],
                  }),
                ],
              }),
              new TableCell({
                width: { size: 50, type: WidthType.PERCENTAGE },
                margins: { top: 70, bottom: 70, left: 100, right: 100 },
                children: [
                  new Paragraph({
                    children: [
                      new TextRun({ text: "Venue / Platform: ", bold: true, size: 20, color: "000000" }),
                      new TextRun({ text: docInput.meetingLocation || "—", size: 20, color: "000000" }),
                    ],
                  }),
                ],
              }),
            ],
          }),
          new TableRow({
            children: [
              new TableCell({
                columnSpan: 2,
                margins: { top: 70, bottom: 70, left: 100, right: 100 },
                children: [
                  new Paragraph({
                    children: [
                      new TextRun({ text: "Participants: ", bold: true, size: 20, color: "000000" }),
                      new TextRun({ text: participants || "—", size: 20, color: "000000" }),
                    ],
                  }),
                ],
              }),
            ],
          }),
        ],
      })
    );

    if (agenda.length > 0) {
      bodyBlocks.push(
        new Paragraph({
          border: { bottom: subtleBorder },
          spacing: { before: 180, after: 80 },
          children: [new TextRun({ text: "MEETING AGENDA", bold: true, size: 21, color: "000000" })],
        }),
        ...agenda.map(
          (item, idx) =>
            new Paragraph({
              indent: { left: 300 },
              spacing: { after: 60 },
              children: [new TextRun({ text: `${idx + 1}. ${item}`, size: 20, color: "000000" })],
            })
        )
      );
    }

    bodyBlocks.push(
      new Paragraph({
        border: { bottom: subtleBorder },
        spacing: { before: 180, after: 80 },
        children: [new TextRun({ text: "DISCUSSION & DECISIONS", bold: true, size: 21, color: "000000" })],
      }),
      ...richBlocks
    );

    if (docInput.decisions || docInput.actionItems || docInput.nextMeeting) {
      if (docInput.decisions) {
        bodyBlocks.push(
          new Paragraph({
            spacing: { before: 120, after: 60 },
            children: [
              new TextRun({ text: "Key Decisions: ", bold: true, size: 20, color: "000000" }),
              new TextRun({ text: docInput.decisions, size: 20, color: "000000" }),
            ],
          })
        );
      }
      if (docInput.actionItems) {
        bodyBlocks.push(
          new Paragraph({
            spacing: { after: 60 },
            children: [
              new TextRun({ text: "Action Items & Responsibilities: ", bold: true, size: 20, color: "000000" }),
              new TextRun({ text: docInput.actionItems, size: 20, color: "000000" }),
            ],
          })
        );
      }
      if (docInput.nextMeeting) {
        bodyBlocks.push(
          new Paragraph({
            spacing: { after: 100 },
            children: [
              new TextRun({ text: "Next Meeting: ", bold: true, size: 20, color: "000000" }),
              new TextRun({ text: docInput.nextMeeting, size: 20, color: "000000" }),
            ],
          })
        );
      }
    }

    const showPres = docInput.includePresidentSignature !== false;
    const showSec = docInput.includeSecretarySignature !== false;
    if (showPres || showSec) {
      const sigCells: TableCell[] = [];
      if (showPres) {
        sigCells.push(
          new TableCell({
            width: { size: showSec ? 46 : 50, type: WidthType.PERCENTAGE },
            borders: { top: noBorder, bottom: noBorder, left: noBorder, right: noBorder },
            children: [
              new Paragraph({
                border: { bottom: subtleBorder },
                spacing: { after: 80 },
                children: [new TextRun({ text: "PRESIDENT", bold: true, size: 20, color: "000000" })],
              }),
              new Paragraph({
                spacing: { after: 200 },
                children: [
                  new TextRun({ text: "Name: ", bold: true, size: 20, color: "000000" }),
                  new TextRun({ text: docInput.presidentName || "Komail Ali Khan", size: 20, color: "000000" }),
                ],
              }),
              new Paragraph({
                children: [new TextRun({ text: "Signature: ________________________", size: 20, color: "000000" })],
              }),
            ],
          })
        );
      }
      if (showPres && showSec) {
        sigCells.push(
          new TableCell({
            width: { size: 8, type: WidthType.PERCENTAGE },
            borders: { top: noBorder, bottom: noBorder, left: noBorder, right: noBorder },
            children: [new Paragraph("")],
          })
        );
      }
      if (showSec) {
        sigCells.push(
          new TableCell({
            width: { size: showPres ? 46 : 50, type: WidthType.PERCENTAGE },
            borders: { top: noBorder, bottom: noBorder, left: noBorder, right: noBorder },
            children: [
              new Paragraph({
                border: { bottom: subtleBorder },
                spacing: { after: 80 },
                children: [new TextRun({ text: "INFORMATION SECRETARY", bold: true, size: 20, color: "000000" })],
              }),
              new Paragraph({
                spacing: { after: 200 },
                children: [
                  new TextRun({ text: "Name: ", bold: true, size: 20, color: "000000" }),
                  new TextRun({ text: docInput.secretaryName || "Danyal Siraj", size: 20, color: "000000" }),
                ],
              }),
              new Paragraph({
                children: [new TextRun({ text: "Signature: ________________________", size: 20, color: "000000" })],
              }),
            ],
          })
        );
      }
      bodyBlocks.push(
        new Paragraph({ text: "", spacing: { after: 320 } }),
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          borders: { top: noBorder, bottom: noBorder, left: noBorder, right: noBorder, insideHorizontal: noBorder, insideVertical: noBorder },
          rows: [new TableRow({ children: sigCells })],
        })
      );
    }
  } else {
    // OFFICIAL NOTES (Unchanged)
    bodyBlocks.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [
          new TableRow({
            children: [
              new TableCell({
                width: { size: 50, type: WidthType.PERCENTAGE },
                margins: { top: 60, bottom: 60, left: 100, right: 100 },
                children: [new Paragraph({ children: [new TextRun({ text: `Date: ${docInput.date || "—"}`, bold: true, size: 20 })] })],
              }),
              new TableCell({
                width: { size: 50, type: WidthType.PERCENTAGE },
                margins: { top: 60, bottom: 60, left: 100, right: 100 },
                children: [new Paragraph({ children: [new TextRun({ text: `Reference No.: ${docInput.referenceNo || "—"}`, bold: true, size: 20 })] })],
              }),
            ],
          }),
        ],
      }),
      new Paragraph({
        spacing: { before: 120, after: 160 },
        children: [
          new TextRun({ text: "Subject / موضوع: ", bold: true, size: 22, color: "065F46" }),
          new TextRun({ text: docInput.subject || docInput.title || "—", bold: true, size: 22 }),
        ],
      }),
      ...richBlocks,
      new Paragraph({ text: "", spacing: { after: 360 } }),
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: { top: noBorder, bottom: noBorder, left: noBorder, right: noBorder, insideHorizontal: noBorder, insideVertical: noBorder },
        rows: [
          new TableRow({
            children: [
              new TableCell({
                width: { size: 45, type: WidthType.PERCENTAGE },
                borders: { top: subtleBorder, bottom: noBorder, left: noBorder, right: noBorder },
                children: [
                  new Paragraph({ spacing: { before: 80 }, children: [new TextRun({ text: `Prepared By: ${docInput.preparedBy || "Authorized Officer"}`, bold: true, size: 20 })] }),
                  new Paragraph({ children: [new TextRun({ text: docInput.designation || "Designation", size: 18, color: "6B7280" })] }),
                ],
              }),
              new TableCell({ width: { size: 10, type: WidthType.PERCENTAGE }, borders: { top: noBorder, bottom: noBorder, left: noBorder, right: noBorder }, children: [new Paragraph("")] }),
              new TableCell({
                width: { size: 45, type: WidthType.PERCENTAGE },
                borders: docInput.approvedBy ? { top: subtleBorder, bottom: noBorder, left: noBorder, right: noBorder } : { top: noBorder, bottom: noBorder, left: noBorder, right: noBorder },
                children: docInput.approvedBy
                  ? [
                      new Paragraph({ spacing: { before: 80 }, children: [new TextRun({ text: `Approved By: ${docInput.approvedBy}`, bold: true, size: 20 })] }),
                      new Paragraph({ children: [new TextRun({ text: "Signature & Date", size: 18, color: "6B7280" })] }),
                    ]
                  : [new Paragraph("")],
              }),
            ],
          }),
        ],
      })
    );
  }

  const wordDoc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: {
              width: convertMillimetersToTwip(210),
              height: convertMillimetersToTwip(297),
            },
            margin: {
              top: convertInchesToTwip(0.55),
              bottom: convertInchesToTwip(0.55),
              left: convertInchesToTwip(0.65),
              right: convertInchesToTwip(0.65),
              header: convertInchesToTwip(0.35),
              footer: convertInchesToTwip(0.35),
            },
          },
        },
        headers: {
          default: new Header({
            children: [
              headerTable,
              new Paragraph({ spacing: { before: 120, after: 0 }, text: "" }),
            ],
          }),
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                border: { top: greenBorder },
                spacing: { before: 100 },
                children: [
                  new TextRun({ text: "Dast-e-Umeed Welfare", bold: true, size: 22, color: "065F46", font: "Calibri" }),
                ],
              }),
            ],
          }),
        },
        children: bodyBlocks,
      },
    ],
  });

  const blob = await Packer.toBlob(wordDoc);
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `Dast-e-Umeed-${docInput.templateId}-${docInput.date || "document"}.docx`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}


