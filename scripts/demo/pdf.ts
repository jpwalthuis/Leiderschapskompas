/**
 * Builds a PDF of the report inside the page and hands it to the viewer as a file.
 * Used by the standalone demo, which runs in a sandboxed frame where the browser's print dialog is not available.
 *
 * Each report section is drawn to an image at a fixed width and placed on A4 pages; a section moves to the next
 * page when it does not fit, and only a section taller than a page is split. The PDF is always in the light
 * colours, whatever the theme on screen. Text in this PDF is an image: the app's print dialog gives real text.
 */
import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";

/** A4 in millimetres, with margins. */
const PAGE = { width: 210, height: 297, margin: 12, gap: 4, footer: 8 };
/** Width in CSS pixels at which the report is laid out for the PDF. */
const LAYOUT_WIDTH = 800;
const SVG_STYLES = [
  "fill", "fill-opacity", "stroke", "stroke-width", "stroke-opacity", "stroke-dasharray", "stroke-linecap", "stroke-linejoin",
  "opacity", "font-family", "font-size", "font-weight", "text-anchor", "dominant-baseline", "letter-spacing",
];

type Downloads = { save(request: { filename: string; data: Blob }): Promise<unknown> };
type ClaudeRuntime = { use(name: string): Promise<unknown> };

/** Asked once, at load: the answer can take a while and must be ready when the viewer clicks. */
const downloads: Promise<Downloads | null> = (() => {
  const runtime = (window as unknown as { claude?: ClaudeRuntime }).claude;
  if (!runtime?.use) return Promise.resolve(null);
  return runtime.use("downloads").then((d) => (d as Downloads | null) ?? null, () => null);
})();

const within = <T,>(promise: Promise<T>, ms: number, otherwise: T) =>
  Promise.race([promise, new Promise<T>((done) => setTimeout(() => done(otherwise), ms))]);

/** Prepare the copy that is drawn: light colours, everything unfolded, chart styles written onto the SVG itself. */
function prepare(doc: Document, target: HTMLElement) {
  doc.documentElement.setAttribute("data-theme", "light");
  for (const d of Array.from(target.querySelectorAll("details"))) d.setAttribute("open", "");
  for (const hidden of Array.from(target.querySelectorAll<HTMLElement>(".no-print"))) hidden.style.display = "none";
  const view = doc.defaultView;
  if (!view) return;
  // A chart is drawn from its own markup, without the page's stylesheet: copy the styles that apply onto each node.
  for (const node of Array.from(target.querySelectorAll<SVGElement>("svg, svg *"))) {
    const computed = view.getComputedStyle(node);
    for (const name of SVG_STYLES) {
      const value = computed.getPropertyValue(name);
      if (value) node.style.setProperty(name, value);
    }
  }
}

const SCALE = 2;
/** A piece up to this much taller than the page is shrunk to fit instead of being cut. */
const SHRINK = 1.12;

/** Draws one piece. Also returns where it may be cut: the bottom of each block, in canvas pixels. */
async function draw(element: HTMLElement): Promise<{ canvas: HTMLCanvasElement; cuts: number[] }> {
  element.setAttribute("data-pdf-target", "");
  let cuts: number[] = [];
  try {
    const canvas = await html2canvas(element, {
      scale: SCALE,
      backgroundColor: "#ffffff",
      windowWidth: LAYOUT_WIDTH,
      logging: false,
      onclone: (doc) => {
        const target = doc.querySelector<HTMLElement>("[data-pdf-target]");
        if (!target) return;
        prepare(doc, target);
        const top = target.getBoundingClientRect().top;
        const blocks = Array.from(target.querySelectorAll<HTMLElement>(":scope > *, :scope > .meaning > *, :scope > details > *, :scope li, :scope tr"));
        cuts = blocks.map((b) => Math.round((b.getBoundingClientRect().bottom - top) * SCALE)).sort((a, b) => a - b);
      },
    });
    return { canvas, cuts };
  } finally {
    element.removeAttribute("data-pdf-target");
  }
}

export async function saveReportPdf(report: HTMLElement, filename: string) {
  const pieces = [
    ...Array.from(report.querySelectorAll<HTMLElement>("[data-pdf-head]")),
    ...Array.from(report.querySelectorAll<HTMLElement>("[data-section]")),
  ];
  if (!pieces.length) throw new Error("There is nothing to save.");

  const pdf = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait", compress: true });
  const width = PAGE.width - 2 * PAGE.margin;
  const bottom = PAGE.height - PAGE.margin - PAGE.footer;
  let y = PAGE.margin;

  // The copy that is drawn takes its colours from the page, so the page itself is light while the PDF is made.
  const html = document.documentElement;
  const theme = html.getAttribute("data-theme");
  html.setAttribute("data-theme", "light");
  try {
  for (const piece of pieces) {
    const { canvas, cuts } = await draw(piece);
    if (!canvas.width || !canvas.height) continue;
    const height = (canvas.height / canvas.width) * width;
    const room = bottom - PAGE.margin;
    if (height <= room * SHRINK) {
      // Fits on a page, or nearly: a piece that is a little too tall is made slightly smaller instead of cut.
      const fit = Math.min(1, room / height);
      if (y + height * fit > bottom) {
        pdf.addPage();
        y = PAGE.margin;
      }
      pdf.addImage(canvas.toDataURL("image/jpeg", 0.92), "JPEG", PAGE.margin + (width * (1 - fit)) / 2, y, width * fit, height * fit);
      y += height * fit + PAGE.gap;
      continue;
    }
    // Taller than a page: cut it between blocks, as low on the page as possible; inside a block only if one
    // block alone is taller than half a page.
    const strip = Math.floor((room / width) * canvas.width);
    for (let top = 0; top < canvas.height; ) {
      const limit = top + strip;
      const between = cuts.filter((c) => c > top + strip * 0.5 && c <= limit).pop();
      let end = limit >= canvas.height ? canvas.height : (between ?? limit);
      // Never leave only the bottom edge of a section for the next page.
      if (canvas.height - end < strip * (SHRINK - 1)) end = canvas.height;
      const part = document.createElement("canvas");
      part.width = canvas.width;
      part.height = end - top;
      part.getContext("2d")!.drawImage(canvas, 0, top, part.width, part.height, 0, 0, part.width, part.height);
      if (y > PAGE.margin) {
        pdf.addPage();
        y = PAGE.margin;
      }
      const full = (part.height / part.width) * width;
      const fit = Math.min(1, room / full);
      pdf.addImage(part.toDataURL("image/jpeg", 0.92), "JPEG", PAGE.margin + (width * (1 - fit)) / 2, y, width * fit, full * fit);
      y += full * fit + PAGE.gap;
      top = end;
    }
  }
  } finally {
    if (theme === null) html.removeAttribute("data-theme");
    else html.setAttribute("data-theme", theme);
  }

  const pages = pdf.getNumberOfPages();
  pdf.setFontSize(8);
  pdf.setTextColor(38, 56, 74);
  for (let i = 1; i <= pages; i++) {
    pdf.setPage(i);
    pdf.text(`${document.title.split(" · ")[0]}`, PAGE.margin, PAGE.height - PAGE.margin);
    pdf.text(`${i} / ${pages}`, PAGE.width - PAGE.margin, PAGE.height - PAGE.margin, { align: "right" });
  }

  const blob = pdf.output("blob");
  const saver = await within(downloads, 4000, null);
  if (saver) {
    try {
      await saver.save({ filename, data: blob });
    } catch (error) {
      // The viewer said no: that is not a failure.
      if ((error as { code?: string })?.code === "declined") return;
      throw error;
    }
    return;
  }
  // No platform around the page (opened as a file, or hosted elsewhere): an ordinary download.
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
