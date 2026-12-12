/**
 * "Print or save as PDF" on the report.
 * In the app this is the browser's own print dialog, which gives a vector PDF and follows the print styles.
 * Where that dialog is not available (the standalone demo runs in a sandboxed frame, where window.print()
 * does nothing), a host can install another handler that builds the PDF itself: see scripts/demo/pdf.ts.
 */
export type PrintHandler = (report: HTMLElement, filename: string) => void | Promise<void>;

let handler: PrintHandler = () => window.print();

export function setPrintHandler(next: PrintHandler) {
  handler = next;
}

export async function printReport(report: HTMLElement, filename: string) {
  await handler(report, filename);
}
