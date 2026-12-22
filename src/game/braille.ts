export type BrailleGrade = 1 | 2;
export type DisplayStreamMode = 'english' | 'unicode' | 'dots';

export interface BrailleEntry {
  id: string;
  label: string;
  grade: BrailleGrade;
  category: 'alphabet' | 'wordsign' | 'groupsign' | 'lower-groupsign' | 'number';
  dots: number[]; // 1..6
  unicode: string;
  ascii: string; // BRF-friendly ASCII equivalent
  hint: string;
  exampleWord: string;
  exampleContracted?: string;
}

export function dotsToBitmask(dots: number[]): number {
  let mask = 0;
  for (const d of dots) {
    if (d >= 1 && d <= 6) mask |= 1 << (d - 1);
  }
  return mask;
}

export function dotsToUnicode(dots: number[]): string {
  return String.fromCharCode(0x2800 + dotsToBitmask(dots));
}

export function dotsEqual(a: number[], b: number[]): boolean {
  return dotsToBitmask(a) === dotsToBitmask(b);
}

export function formatDotsSpoken(dots: number[]): string {
  const sorted = [...new Set(dots)].sort((x, y) => x - y);
  if (sorted.length === 0) return 'no dots (space)';
  if (sorted.length === 1) return `dot ${sorted[0]}`;
  if (sorted.length === 2) return `dots ${sorted[0]} and ${sorted[1]}`;
  return `dots ${sorted.slice(0, -1).join(', ')}, and ${sorted[sorted.length - 1]}`;
}

export const LETTER_DOTS: Record<string, number[]> = {
  a: [1],
  b: [1, 2],
  c: [1, 4],
  d: [1, 4, 5],
  e: [1, 5],
  f: [1, 2, 4],
  g: [1, 2, 4, 5],
  h: [1, 2, 5],
  i: [2, 4],
  j: [2, 4, 5],
  k: [1, 3],
  l: [1, 2, 3],
  m: [1, 3, 4],
  n: [1, 3, 4, 5],
  o: [1, 3, 5],
  p: [1, 2, 3, 4],
  q: [1, 2, 3, 4, 5],
  r: [1, 2, 3, 5],
  s: [2, 3, 4],
  t: [2, 3, 4, 5],
  u: [1, 3, 6],
  v: [1, 2, 3, 6],
  w: [2, 4, 5, 6],
  x: [1, 3, 4, 6],
  y: [1, 3, 4, 5, 6],
  z: [1, 3, 5, 6],
};

// Punctuation (UEB)
const PUNCT_DOTS: Record<string, number[]> = {
  ',': [2],
  ';': [2, 3],
  ':': [2, 5],
  '.': [2, 5, 6],
  '!': [2, 3, 5],
  '?': [2, 3, 6],
  "'": [3],
  '-': [3, 6],
  ' ': [],
};

// Number indicator and digits (mapped to a-j)
export const NUMBER_INDICATOR = [3, 4, 5, 6];
const DIGIT_MAP: Record<string, string> = {
  '1': 'a',
  '2': 'b',
  '3': 'c',
  '4': 'd',
  '5': 'e',
  '6': 'f',
  '7': 'g',
  '8': 'h',
  '9': 'i',
  '0': 'j',
};

// UEB Grade 2 strong wordsigns (whole word)
export const STRONG_WORDSIGNS: Record<string, number[]> = {
  and: [1, 2, 3, 4, 6],
  for: [1, 2, 3, 4, 5, 6],
  of: [1, 2, 3, 5, 6],
  the: [2, 3, 4, 6],
  with: [2, 3, 4, 5, 6],
};

// UEB Grade 2 alphabetic wordsigns (whole standalone word)
export const ALPHA_WORDSIGNS: Record<string, number[]> = {
  but: LETTER_DOTS.b,
  can: LETTER_DOTS.c,
  do: LETTER_DOTS.d,
  every: LETTER_DOTS.e,
  from: LETTER_DOTS.f,
  go: LETTER_DOTS.g,
  have: LETTER_DOTS.h,
  just: LETTER_DOTS.j,
  knowledge: LETTER_DOTS.k,
  like: LETTER_DOTS.l,
  more: LETTER_DOTS.m,
  not: LETTER_DOTS.n,
  people: LETTER_DOTS.p,
  quite: LETTER_DOTS.q,
  rather: LETTER_DOTS.r,
  so: LETTER_DOTS.s,
  that: LETTER_DOTS.t,
  us: LETTER_DOTS.u,
  very: LETTER_DOTS.v,
  will: LETTER_DOTS.w,
  it: LETTER_DOTS.x,
  you: LETTER_DOTS.y,
  as: LETTER_DOTS.z,
};

// UEB Grade 2 strong groupsigns (can appear inside words)
export const STRONG_GROUPSIGNS: Array<[string, number[]]> = [
  ['ing', [3, 4, 6]],
  ['and', [1, 2, 3, 4, 6]],
  ['for', [1, 2, 3, 4, 5, 6]],
  ['of', [1, 2, 3, 5, 6]],
  ['the', [2, 3, 4, 6]],
  ['with', [2, 3, 4, 5, 6]],
  ['ch', [1, 6]],
  ['gh', [1, 2, 6]],
  ['sh', [1, 4, 6]],
  ['th', [1, 4, 5, 6]],
  ['wh', [1, 5, 6]],
  ['ed', [1, 2, 4, 6]],
  ['er', [1, 2, 4, 5, 6]],
  ['ou', [1, 2, 5, 6]],
  ['ow', [2, 4, 6]],
  ['st', [3, 4]],
  ['ar', [3, 4, 5]],
];

// Mid-word lower groupsigns
const LOWER_MID_GROUPSIGNS: Array<[string, number[]]> = [
  ['bb', [2, 3]],
  ['cc', [2, 5]],
  ['ff', [2, 3, 5]],
  ['gg', [2, 3, 5, 6]],
  ['ea', [2]],
];

// Initial/general lower groupsigns
const GENERAL_LOWER_GROUPSIGNS: Array<[string, number[]]> = [
  ['en', [2, 6]],
  ['in', [3, 5]],
];

function encodeWordGrade1(word: string): string {
  let out = '';
  let inNumber = false;
  for (const ch of word) {
    const lower = ch.toLowerCase();
    if (DIGIT_MAP[ch]) {
      if (!inNumber) {
        out += dotsToUnicode(NUMBER_INDICATOR);
        inNumber = true;
      }
      out += dotsToUnicode(LETTER_DOTS[DIGIT_MAP[ch]]);
      continue;
    }
    inNumber = false;
    if (LETTER_DOTS[lower]) {
      out += dotsToUnicode(LETTER_DOTS[lower]);
    } else if (PUNCT_DOTS[ch]) {
      out += dotsToUnicode(PUNCT_DOTS[ch]);
    }
  }
  return out;
}

function encodeWordGrade2(rawWord: string): string {
  const lower = rawWord.toLowerCase();
  if (STRONG_WORDSIGNS[lower]) {
    return dotsToUnicode(STRONG_WORDSIGNS[lower]);
  }
  if (ALPHA_WORDSIGNS[lower]) {
    return dotsToUnicode(ALPHA_WORDSIGNS[lower]);
  }

  let out = '';
  let i = 0;
  let inNumber = false;

  while (i < lower.length) {
    const ch = lower[i];
    if (DIGIT_MAP[ch]) {
      if (!inNumber) {
        out += dotsToUnicode(NUMBER_INDICATOR);
        inNumber = true;
      }
      out += dotsToUnicode(LETTER_DOTS[DIGIT_MAP[ch]]);
      i += 1;
      continue;
    }
    inNumber = false;

    let matched = false;
    // Check strong groupsigns first
    for (const [pattern, dots] of STRONG_GROUPSIGNS) {
      if (lower.startsWith(pattern, i)) {
        // UEB: 'ing' cannot start a word
        if (pattern === 'ing' && i === 0) continue;
        out += dotsToUnicode(dots);
        i += pattern.length;
        matched = true;
        break;
      }
    }
    if (matched) continue;

    // Mid-word lower groupsigns (not at start or end of word)
    if (i > 0 && i < lower.length - 2) {
      for (const [pattern, dots] of LOWER_MID_GROUPSIGNS) {
        if (lower.startsWith(pattern, i)) {
          out += dotsToUnicode(dots);
          i += pattern.length;
          matched = true;
          break;
        }
      }
      if (matched) continue;
    }

    // General lower groupsigns 'en' and 'in'
    for (const [pattern, dots] of GENERAL_LOWER_GROUPSIGNS) {
      if (lower.startsWith(pattern, i)) {
        out += dotsToUnicode(dots);
        i += pattern.length;
        matched = true;
        break;
      }
    }
    if (matched) continue;

    if (LETTER_DOTS[ch]) {
      out += dotsToUnicode(LETTER_DOTS[ch]);
    } else if (PUNCT_DOTS[ch]) {
      out += dotsToUnicode(PUNCT_DOTS[ch]);
    }
    i += 1;
  }

  return out;
}

export function textToBraille(text: string, grade: BrailleGrade): string {
  const tokens = text.split(/(\s+|[,.;:!?'-]+)/);
  return tokens
    .map((tok) => {
      if (!tok) return '';
      if (/^\s+$/.test(tok)) return tok.replace(/ /g, '\u2800');
      if (/^[,.;:!?'-]+$/.test(tok)) {
        return tok
          .split('')
          .map((p) => (PUNCT_DOTS[p] ? dotsToUnicode(PUNCT_DOTS[p]) : ''))
          .join('');
      }
      return grade === 1 ? encodeWordGrade1(tok) : encodeWordGrade2(tok);
    })
    .join('');
}

export function textToBrailleBreakdown(text: string, grade: BrailleGrade): string {
  const cleaned = text.trim();
  if (!cleaned) return '';
  const uni = textToBraille(cleaned, grade);
  return `${cleaned} (${uni})`;
}

export function formatForRefreshableDisplay(
  message: string,
  mode: DisplayStreamMode,
  grade: BrailleGrade,
): string {
  const clean = message.replace(/\s+/g, ' ').trim();
  if (mode === 'english') return clean;
  if (mode === 'unicode') return textToBraille(clean, grade);
  return `${clean} | Grade ${grade}: ${textToBraille(clean, grade)}`;
}

// Curated Grade 1 alphabet entries (for Notebook & teaching)
export const GRADE_1_ENTRIES: BrailleEntry[] = Object.entries(LETTER_DOTS).map(
  ([letter, dots]) => ({
    id: `g1-${letter}`,
    label: letter.toUpperCase(),
    grade: 1,
    category: 'alphabet',
    dots,
    unicode: dotsToUnicode(dots),
    ascii: letter.toUpperCase(),
    hint: `Letter ${letter.toUpperCase()} uses ${formatDotsSpoken(dots)}.`,
    exampleWord:
      {
        a: 'acorn',
        b: 'berry',
        c: 'cardinal',
        d: 'Denver',
        e: 'easel',
        f: 'fox',
        g: 'garden',
        h: 'hearth',
        i: 'ink',
        j: 'jam',
        k: 'Kentucky',
        l: 'lantern',
        m: 'mint',
        n: 'needle',
        o: 'owl',
        p: 'porch',
        q: 'quilt',
        r: 'raccoon',
        s: 'scarf',
        t: 'tart',
        u: 'upcycle',
        v: 'vest',
        w: 'Winchester',
        x: 'box',
        y: 'yarn',
        z: 'breeze',
      }[letter] ?? letter,
  }),
);

// Curated Grade 2 contraction entries
export const GRADE_2_ENTRIES: BrailleEntry[] = [
  {
    id: 'g2-the',
    label: 'the',
    grade: 2,
    category: 'wordsign',
    dots: [2, 3, 4, 6],
    unicode: dotsToUnicode([2, 3, 4, 6]),
    ascii: '!',
    hint: 'The word or group "the" is one cell: dots 2, 3, 4, and 6.',
    exampleWord: 'the porch',
    exampleContracted: `${dotsToUnicode([2, 3, 4, 6])}\u2800porch`,
  },
  {
    id: 'g2-and',
    label: 'and',
    grade: 2,
    category: 'wordsign',
    dots: [1, 2, 3, 4, 6],
    unicode: dotsToUnicode([1, 2, 3, 4, 6]),
    ascii: '&',
    hint: 'The word or group "and" uses dots 1, 2, 3, 4, and 6.',
    exampleWord: 'art and tea',
    exampleContracted: `${textToBraille('art and tea', 2)}`,
  },
  {
    id: 'g2-for',
    label: 'for',
    grade: 2,
    category: 'wordsign',
    dots: [1, 2, 3, 4, 5, 6],
    unicode: dotsToUnicode([1, 2, 3, 4, 5, 6]),
    ascii: '=',
    hint: 'The full cell — all six dots 1, 2, 3, 4, 5, and 6 — stands for "for".',
    exampleWord: 'for Denver',
    exampleContracted: `${textToBraille('for Denver', 2)}`,
  },
  {
    id: 'g2-of',
    label: 'of',
    grade: 2,
    category: 'wordsign',
    dots: [1, 2, 3, 5, 6],
    unicode: dotsToUnicode([1, 2, 3, 5, 6]),
    ascii: '(',
    hint: 'The contraction "of" uses dots 1, 2, 3, 5, and 6.',
    exampleWord: 'bowl of jam',
    exampleContracted: `${textToBraille('bowl of jam', 2)}`,
  },
  {
    id: 'g2-with',
    label: 'with',
    grade: 2,
    category: 'wordsign',
    dots: [2, 3, 4, 5, 6],
    unicode: dotsToUnicode([2, 3, 4, 5, 6]),
    ascii: ')',
    hint: 'The contraction "with" uses dots 2, 3, 4, 5, and 6.',
    exampleWord: 'with care',
    exampleContracted: `${textToBraille('with care', 2)}`,
  },
  {
    id: 'g2-ch',
    label: 'ch',
    grade: 2,
    category: 'groupsign',
    dots: [1, 6],
    unicode: dotsToUnicode([1, 6]),
    ascii: '*',
    hint: 'The groupsign "ch" uses dots 1 and 6, like in porch and Winchester.',
    exampleWord: 'porch',
    exampleContracted: `${textToBraille('porch', 2)}`,
  },
  {
    id: 'g2-sh',
    label: 'sh',
    grade: 2,
    category: 'groupsign',
    dots: [1, 4, 6],
    unicode: dotsToUnicode([1, 4, 6]),
    ascii: '%',
    hint: 'The groupsign "sh" uses dots 1, 4, and 6, like in shawl and brush.',
    exampleWord: 'shawl',
    exampleContracted: `${textToBraille('shawl', 2)}`,
  },
  {
    id: 'g2-th',
    label: 'th',
    grade: 2,
    category: 'groupsign',
    dots: [1, 4, 5, 6],
    unicode: dotsToUnicode([1, 4, 5, 6]),
    ascii: '?',
    hint: 'The groupsign "th" uses dots 1, 4, 5, and 6, like in hearth and thread.',
    exampleWord: 'hearth',
    exampleContracted: `${textToBraille('hearth', 2)}`,
  },
  {
    id: 'g2-wh',
    label: 'wh',
    grade: 2,
    category: 'groupsign',
    dots: [1, 5, 6],
    unicode: dotsToUnicode([1, 5, 6]),
    ascii: ':',
    hint: 'The groupsign "wh" uses dots 1, 5, and 6, like in white and wheat.',
    exampleWord: 'wheat',
    exampleContracted: `${textToBraille('wheat', 2)}`,
  },
  {
    id: 'g2-er',
    label: 'er',
    grade: 2,
    category: 'groupsign',
    dots: [1, 2, 4, 5, 6],
    unicode: dotsToUnicode([1, 2, 4, 5, 6]),
    ascii: ']',
    hint: 'The groupsign "er" uses dots 1, 2, 4, 5, and 6, like in Denver and berry.',
    exampleWord: 'Denver',
    exampleContracted: `${textToBraille('Denver', 2)}`,
  },
  {
    id: 'g2-ar',
    label: 'ar',
    grade: 2,
    category: 'groupsign',
    dots: [3, 4, 5],
    unicode: dotsToUnicode([3, 4, 5]),
    ascii: '>',
    hint: 'The groupsign "ar" uses dots 3, 4, and 5, like in tart, yarn, and star.',
    exampleWord: 'yarn',
    exampleContracted: `${textToBraille('yarn', 2)}`,
  },
  {
    id: 'g2-st',
    label: 'st',
    grade: 2,
    category: 'groupsign',
    dots: [3, 4],
    unicode: dotsToUnicode([3, 4]),
    ascii: '/',
    hint: 'The groupsign "st" uses dots 3 and 4, like in star and vest.',
    exampleWord: 'vest',
    exampleContracted: `${textToBraille('vest', 2)}`,
  },
  {
    id: 'g2-ing',
    label: 'ing',
    grade: 2,
    category: 'groupsign',
    dots: [3, 4, 6],
    unicode: dotsToUnicode([3, 4, 6]),
    ascii: '+',
    hint: 'The groupsign "ing" uses dots 3, 4, and 6 at the middle or end of a word.',
    exampleWord: 'sewing',
    exampleContracted: `${textToBraille('sewing', 2)}`,
  },
  {
    id: 'g2-ou',
    label: 'ou',
    grade: 2,
    category: 'groupsign',
    dots: [1, 2, 5, 6],
    unicode: dotsToUnicode([1, 2, 5, 6]),
    ascii: '\\',
    hint: 'The groupsign "ou" uses dots 1, 2, 5, and 6, like in house and mouse.',
    exampleWord: 'house',
    exampleContracted: `${textToBraille('house', 2)}`,
  },
  {
    id: 'g2-ow',
    label: 'ow',
    grade: 2,
    category: 'groupsign',
    dots: [2, 4, 6],
    unicode: dotsToUnicode([2, 4, 6]),
    ascii: '[',
    hint: 'The groupsign "ow" uses dots 2, 4, and 6, like in owl and bowl.',
    exampleWord: 'owl',
    exampleContracted: `${textToBraille('owl', 2)}`,
  },
  {
    id: 'g2-ed',
    label: 'ed',
    grade: 2,
    category: 'groupsign',
    dots: [1, 2, 4, 6],
    unicode: dotsToUnicode([1, 2, 4, 6]),
    ascii: '$',
    hint: 'The groupsign "ed" uses dots 1, 2, 4, and 6, like in bed and red.',
    exampleWord: 'bed',
    exampleContracted: `${textToBraille('bed', 2)}`,
  },
  {
    id: 'g2-en',
    label: 'en',
    grade: 2,
    category: 'lower-groupsign',
    dots: [2, 6],
    unicode: dotsToUnicode([2, 6]),
    ascii: '5',
    hint: 'The lower groupsign "en" uses dots 2 and 6, like in garden and Denver.',
    exampleWord: 'garden',
    exampleContracted: `${textToBraille('garden', 2)}`,
  },
  {
    id: 'g2-in',
    label: 'in',
    grade: 2,
    category: 'lower-groupsign',
    dots: [3, 5],
    unicode: dotsToUnicode([3, 5]),
    ascii: '9',
    hint: 'The lower groupsign "in" uses dots 3 and 5, like in mint and Winchester.',
    exampleWord: 'mint',
    exampleContracted: `${textToBraille('mint', 2)}`,
  },
  {
    id: 'g2-ea',
    label: 'ea',
    grade: 2,
    category: 'lower-groupsign',
    dots: [2],
    unicode: dotsToUnicode([2]),
    ascii: '1',
    hint: 'Mid-word "ea" is just dot 2, like in hearth or bead.',
    exampleWord: 'hearth',
    exampleContracted: `${textToBraille('hearth', 2)}`,
  },
];

export const ALL_BRAILLE_ENTRIES: BrailleEntry[] = [
  ...GRADE_1_ENTRIES,
  ...GRADE_2_ENTRIES,
];

export function getBrailleEntryById(id: string): BrailleEntry {
  return ALL_BRAILLE_ENTRIES.find((e) => e.id === id) ?? GRADE_1_ENTRIES[0];
}
