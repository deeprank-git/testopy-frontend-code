// Splits CMS text into runs of Hindi (Devanagari) and Bengali script, so a
// view can wrap them in <span lang="hi|bn"> for screen readers and fonts
// without the admin typing any markup.
export type ScriptPiece = { text: string; lang?: "hi" | "bn" };

const RUN = /[\u0900-\u097F]+(?:\s+[\u0900-\u097F]+)*|[\u0980-\u09FF]+(?:\s+[\u0980-\u09FF]+)*/g;

export function splitScripts(text: string): ScriptPiece[] {
  const out: ScriptPiece[] = [];
  let last = 0;
  for (const m of text.matchAll(RUN)) {
    const at = m.index ?? 0;
    if (at > last) out.push({ text: text.slice(last, at) });
    const lang = /[\u0900-\u097F]/.test(m[0]) ? "hi" : "bn";
    out.push({ text: m[0], lang });
    last = at + m[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last) });
  return out;
}
