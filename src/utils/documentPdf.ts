import { toPng } from "html-to-image";
import { jsPDF } from "jspdf";

export async function downloadDocumentPdf(
  sourceContainer: HTMLElement,
  fileName: string
): Promise<void> {
  const sheet =
    (sourceContainer.querySelector(".a4-sheet") as HTMLElement | null) ||
    sourceContainer;

  const widthPx = 794; // A4 width at 96 DPI (210mm)
  const pageHeightPx = 1123; // A4 height at 96 DPI (297mm)

  const host = document.createElement("div");
  host.style.position = "fixed";
  host.style.left = "-99999px";
  host.style.top = "0";
  host.style.width = `${widthPx}px`;
  host.style.background = "#ffffff";
  host.style.zIndex = "-1";

  const clone = sheet.cloneNode(true) as HTMLElement;
  clone.style.width = `${widthPx}px`;
  clone.style.minHeight = `${pageHeightPx}px`;
  clone.style.height = "auto";
  clone.style.transform = "none";
  clone.style.boxShadow = "none";
  clone.style.border = "none";
  clone.style.margin = "0";
  clone.style.overflow = "visible";

  host.appendChild(clone);
  document.body.appendChild(host);

  try {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }

    const images = Array.from(clone.querySelectorAll("img"));
    await Promise.all(
      images.map((img) =>
        img.complete
          ? Promise.resolve()
          : new Promise<void>((resolve) => {
              img.onload = () => resolve();
              img.onerror = () => resolve();
            })
      )
    );

    const totalHeightPx = Math.max(pageHeightPx, clone.scrollHeight);

    const dataUrl = await toPng(clone, {
      width: widthPx,
      height: totalHeightPx,
      pixelRatio: 2,
      backgroundColor: "#ffffff",
      cacheBust: true,
    });

    const pdf = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4",
    });

    const pageWidthMm = 210;
    const pageHeightMm = 297;
    const imgHeightMm = (totalHeightPx * pageWidthMm) / widthPx;

    let heightLeft = imgHeightMm;
    let position = 0;

    pdf.addImage(dataUrl, "PNG", 0, position, pageWidthMm, imgHeightMm);
    heightLeft -= pageHeightMm;

    while (heightLeft > 2) {
      position -= pageHeightMm;
      pdf.addPage();
      pdf.addImage(dataUrl, "PNG", 0, position, pageWidthMm, imgHeightMm);
      heightLeft -= pageHeightMm;
    }

    pdf.save(fileName.endsWith(".pdf") ? fileName : `${fileName}.pdf`);
  } finally {
    host.remove();
  }
}
