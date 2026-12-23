import { describe, expect, it } from 'vitest';

import { smartTab } from '@/lib/note-numbering';

describe('note smart numbering', () => {
  it('turns a bare number into the first marker and opens the next one', () => {
    expect(smartTab('1', 1)).toEqual({ value: '1. \n2. ', cursor: 7 });
    expect(smartTab('1.', 2)).toEqual({ value: '1. \n2. ', cursor: 7 });
  });

  it('continues a numbered line with the incremented marker', () => {
    const value = '1. Buy milk';
    expect(smartTab(value, value.length)).toEqual({
      value: '1. Buy milk\n2. ',
      cursor: '1. Buy milk\n2. '.length,
    });
  });

  it('keeps the delimiter, indentation and multi-digit numbers', () => {
    const paren = '1) First\n2) Second';
    expect(smartTab(paren, paren.length)).toEqual({
      value: '1) First\n2) Second\n3) ',
      cursor: '1) First\n2) Second\n3) '.length,
    });

    const indented = '  9. Ninth';
    expect(smartTab(indented, indented.length)).toEqual({
      value: '  9. Ninth\n  10. ',
      cursor: '  9. Ninth\n  10. '.length,
    });
  });

  it('splits a line at the cursor when Tab is pressed mid-line', () => {
    const value = '1. milk';
    expect(smartTab(value, 2)).toEqual({
      value: '1. \n2. milk',
      cursor: '1. \n2. '.length,
    });
  });

  it('indents ordinary lines with two spaces instead of numbering them', () => {
    expect(smartTab('hello', 5)).toEqual({ value: 'hello  ', cursor: 7 });
    expect(smartTab('2026 was a long year', 20)).toEqual({
      value: '2026 was a long year  ',
      cursor: 22,
    });
    expect(smartTab('', 0)).toEqual({ value: '  ', cursor: 2 });
  });

  it('replaces a selection on an ordinary line', () => {
    expect(smartTab('hello world', 6, 11)).toEqual({
      value: 'hello   ',
      cursor: 8,
    });
  });
});
