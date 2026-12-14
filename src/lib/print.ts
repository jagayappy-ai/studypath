const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Plain text to safe HTML paragraphs. */
export const textToHtml = (text: string) =>
  text
    .split(/\n{2,}/)
    .map((p) => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`)
    .join('');

/** Opens a print view so the user can save the page as a PDF. */
export function printHtml(title: string, bodyHtml: string): boolean {
  const w = window.open('', '_blank', 'noopener=no,width=820,height=1000');
  if (!w) return false;
  w.document
    .write(`<!doctype html><html lang="uz"><head><meta charset="utf-8"><title>${esc(title)}</title>
<style>
@page{size:A4;margin:18mm}
body{font-family:Georgia,'Times New Roman',serif;color:#111;font-size:12pt;line-height:1.5;max-width:760px;margin:24px auto;padding:0 16px}
h1{font-size:18pt;margin:0 0 12px}h2{font-size:13pt;margin:16px 0 4px}p{margin:0 0 10px}
.cert{border:6px double #1f2a6b;padding:48px;text-align:center;margin-top:40px}
.cert h1{font-size:26pt;color:#1f2a6b}.big{font-size:22pt;font-weight:bold;margin:20px 0}
.muted{color:#555;font-size:10pt}
</style></head><body>${bodyHtml}</body></html>`);
  w.document.close();
  w.focus();
  setTimeout(() => w.print(), 250);
  return true;
}

export { esc as escapeHtml };

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
