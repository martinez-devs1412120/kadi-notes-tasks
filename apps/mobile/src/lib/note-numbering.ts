// Smart numbered lists for the note editor: pressing Tab on a numbered line
// finishes the marker and opens the next number on a new line.

export interface SmartTabResult {
  value: string;
  cursor: number;
}

const MARKER = /^(\s*)(\d+)([.)])?(\s*)(.*)$/;

/**
 * Apply Tab to a note body. A line that starts with a number marker ("1",
 * "1.", "2)") becomes "1. " / keeps its text, and a new line opens with the next
 * number. Any other line simply receives a two-space indent at the cursor.
 */
export function smartTab(
  value: string,
  selectionStart: number,
  selectionEnd: number = selectionStart,
): SmartTabResult {
  const start = Math.max(0, Math.min(selectionStart, value.length));
  const end = Math.max(start, Math.min(selectionEnd, value.length));

  const lineStart = value.lastIndexOf('\n', Math.max(0, start - 1)) + 1;
  const nextBreak = value.indexOf('\n', end);
  const lineEnd = nextBreak === -1 ? value.length : nextBreak;
  const line = value.slice(lineStart, lineEnd);
  const match = MARKER.exec(line);

  // A bare number may have trailing spaces, but not words after it.
  const numbered = !!match && (!!match[3] || match[5] === '');

  if (!match || !numbered) {
    return {
      value: value.slice(0, start) + '  ' + value.slice(end),
      cursor: start + 2,
    };
  }

  const indent = match[1];
  const digits = match[2];
  const num = Number(digits);
  const delim = match[3] || '.';
  const hasDelim = !!match[3];
  const markerEnd = indent.length + digits.length + (hasDelim ? 1 : 0);

  let before = value.slice(lineStart, start);
  let after = value.slice(end, lineEnd);

  if (!hasDelim) {
    // "1" -> "1. " on the current line.
    before = `${indent}${digits}. `;
    after = '';
  } else if (before.length === markerEnd) {
    // Cursor sits right after "1." — add the space before the newline.
    before = `${before} `;
    after = after.replace(/^\s+/, '');
  }

  const nextMarker = `${indent}${num + 1}${delim} `;
  const nextValue =
    value.slice(0, lineStart) +
    before +
    '\n' +
    nextMarker +
    after +
    value.slice(lineEnd);
  const cursor = lineStart + before.length + 1 + nextMarker.length;

  return { value: nextValue, cursor };
}
