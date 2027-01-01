import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  Header,
  ImageRun,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  VerticalAlign,
  WidthType,
  convertInchesToTwip,
  convertMillimetersToTwip,
} from "docx";

export type PaperSize = "A4" | "Legal";

export async function downloadBlankLetterheadDocx(size: PaperSize): Promise<void> {
  const response = await fetch("/assets/logo.png");
  if (!response.ok) {
    throw new Error("Logo file load nahi ho saki.");
  }
  const logoBytes = new Uint8Array(await response.arrayBuffer());

  const pageWidth =
    size === "A4" ? convertMillimetersToTwip(210) : convertInchesToTwip(8.5);
  const pageHeight =
    size === "A4" ? convertMillimetersToTwip(297) : convertInchesToTwip(14);

  const noBorder = {
    style: BorderStyle.NONE,
    size: 0,
    color: "FFFFFF",
  };

  const greenBorder = {
    style: BorderStyle.SINGLE,
    size: 12,
    color: "065F46",
  };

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
            borders: {
              top: noBorder,
              left: noBorder,
              right: noBorder,
              bottom: greenBorder,
            },
            children: [
              new Paragraph({
                alignment: AlignmentType.LEFT,
                children: [
                  new ImageRun({
                    data: logoBytes,
                    transformation: { width: 92, height: 92 },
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
            borders: {
              top: noBorder,
              left: noBorder,
              right: noBorder,
              bottom: greenBorder,
            },
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 60 },
                children: [
                  new TextRun({
                    text: "Dast-e-Umeed Welfare   ",
                    bold: true,
                    size: 32,
                    color: "065F46",
                    font: "Calibri",
                  }),
                  new TextRun({
                    text: "دستِ امید ویلفیئر",
                    bold: true,
                    size: 30,
                    color: "065F46",
                    font: "Jameel Noori Nastaleeq",
                    rightToLeft: true,
                  }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 40 },
                children: [
                  new TextRun({
                    text: "Village Hund, Swabi, Khyber Pakhtunkhwa, Pakistan",
                    size: 18,
                    color: "4B5563",
                    font: "Calibri",
                  }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: "WhatsApp: 03401820187   |   Email: dasteumeedofficial@gmail.com",
                    size: 18,
                    color: "4B5563",
                    font: "Calibri",
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
    ],
  });

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: {
              width: pageWidth,
              height: pageHeight,
            },
            margin: {
              top: convertInchesToTwip(0.5),
              bottom: convertInchesToTwip(0.5),
              left: convertInchesToTwip(0.65),
              right: convertInchesToTwip(0.65),
              header: convertInchesToTwip(0.35),
              footer: convertInchesToTwip(0.35),
            },
          },
        },
        headers: {
          default: new Header({
            children: [headerTable],
          }),
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                border: {
                  top: greenBorder,
                },
                spacing: { before: 100 },
                children: [
                  new TextRun({
                    text: "Dast-e-Umeed Welfare",
                    bold: true,
                    size: 22,
                    color: "065F46",
                    font: "Calibri",
                  }),
                ],
              }),
            ],
          }),
        },
        children: [
          new Paragraph({
            text: "",
          }),
        ],
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `Dast-e-Umeed-Letterhead-${size}.docx`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
