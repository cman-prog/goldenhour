import type { LocateSource } from './types';

interface Glyph {
  text: string;
  confidence: number;
  bbox: { x0: number; y0: number; x1: number; y1: number };
}

interface OcrWord extends Glyph {
  symbols: Glyph[];
}

export function indexOcrLines(lines: OcrWord[][]): {
  text: string;
  locate: LocateSource;
} {
  let text = '';
  const positions: { start: number; end: number; glyph: Glyph }[] = [];
  for (const words of lines) {
    if (text) text += '\n';
    for (const [index, word] of words.entries()) {
      if (index) text += ' ';
      const glyphs =
        word.symbols.map((glyph) => glyph.text).join('') === word.text
          ? word.symbols
          : [word];
      for (const glyph of glyphs) {
        const start = text.length;
        text += glyph.text;
        positions.push({ start, end: text.length, glyph });
      }
    }
  }
  return {
    text,
    locate(start, end) {
      const matched = positions.filter(
        (position) => position.start < end && position.end > start,
      );
      if (!matched.length) return null;
      const boxes = matched.map(({ glyph }) => glyph.bbox);
      const x = Math.min(...boxes.map(({ x0 }) => x0));
      const y = Math.min(...boxes.map(({ y0 }) => y0));
      const confidence = Math.min(
        ...matched.map(({ glyph }) => glyph.confidence),
      );
      return {
        sourceSpan: {
          kind: 'image',
          frame: 0,
          x,
          y,
          width: Math.max(...boxes.map(({ x1 }) => x1)) - x,
          height: Math.max(...boxes.map(({ y1 }) => y1)) - y,
        },
        confidence: Number.isFinite(confidence)
          ? Math.max(0, Math.min(1, confidence / 100))
          : 0,
      };
    },
  };
}
