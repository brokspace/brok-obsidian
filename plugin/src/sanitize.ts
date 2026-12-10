// Text that comes from brok (file contents, paths, error output) is data, not
// markup: it is shown with textContent only, and these characters, which can
// reorder or hide what a reader sees, are replaced first.

/** Code point ranges: controls, soft hyphen, bidi marks and isolates, zero width and joiners, BOM, line separators. */
const HIDDEN: ReadonlyArray<readonly [number, number]> = [
  [0x00, 0x08],
  [0x0b, 0x1f],
  [0x7f, 0x9f],
  [0xad, 0xad],
  [0x61c, 0x61c],
  [0x180e, 0x180e],
  [0x200b, 0x200f],
  [0x2028, 0x2029],
  [0x202a, 0x202e],
  [0x2060, 0x206f],
  [0xfeff, 0xfeff],
  [0xfff9, 0xfffb],
];

const REPLACEMENT = String.fromCharCode(0xfffd);
const ELLIPSIS = String.fromCharCode(0x2026);

function hidden(code: number): boolean {
  return HIDDEN.some(([low, high]) => code >= low && code <= high);
}

/** One line, no control, bidi or invisible characters, at most `max` characters. */
export function cleanLine(text: string, max: number): string {
  const chars: string[] = [];
  for (const char of text) {
    const code = char.codePointAt(0) ?? 0;
    if (code === 0x09 || code === 0x0a || code === 0x0d || code === 0x20) {
      if (chars[chars.length - 1] !== ' ') chars.push(' ');
    } else {
      chars.push(hidden(code) ? REPLACEMENT : char);
    }
  }
  const flat = chars.join('').trim();
  const kept = Array.from(flat);
  return kept.length > max ? `${kept.slice(0, max - 1).join('')}${ELLIPSIS}` : flat;
}

/** The first `lines` non-empty lines of `text`, each cleaned, joined with a line break. */
export function snippet(text: string, lines: number, perLine: number): string {
  return text
    .split('\n')
    .map((line) => cleanLine(line, perLine))
    .filter((line) => line.length > 0)
    .slice(0, lines)
    .join('\n');
}
