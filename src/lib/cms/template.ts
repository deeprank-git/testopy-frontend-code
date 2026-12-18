// {token} placeholders in CMS text, e.g. "Explore all {count} exams".

/** Text with {token} replaced; an empty value also drops the extra space. */
export function fillToken(text: string, token: string, value: string): string {
  return text
    .split(`{${token}}`)
    .join(value)
    .replace(/\s{2,}/g, " ")
    .trim();
}

/** [before, after] around the first {token}, or null if the text has none. */
export function splitToken(text: string, token: string): [string, string] | null {
  const at = text.indexOf(`{${token}}`);
  if (at === -1) return null;
  return [text.slice(0, at), text.slice(at + token.length + 2)];
}
