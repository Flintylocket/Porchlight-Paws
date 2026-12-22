import { useEffect, useState, useCallback } from 'react';
import { X, Volume2, RotateCcw, Check, HelpCircle } from 'lucide-react';
import {
  ALL_BRAILLE_ENTRIES,
  GRADE_1_ENTRIES,
  GRADE_2_ENTRIES,
  dotsEqual,
  dotsToUnicode,
  formatDotsSpoken,
  textToBraille,
  type BrailleEntry,
  type BrailleGrade,
} from '../game/braille';
import type { AsmrAudioEngine } from '../game/audio';

interface BrailleSlateModalProps {
  mode: 'stamp' | 'notebook';
  targetEntry?: BrailleEntry;
  targetWord?: string;
  brailleGrade: BrailleGrade;
  audio: AsmrAudioEngine;
  masteredIds: string[];
  onGradeChange: (g: BrailleGrade) => void;
  onStampSuccess: (entryId: string) => void;
  onAnnounce: (msg: string) => void;
  onClose: () => void;
}

const DOT_LABELS: Record<number, { label: string; keyHint: string }> = {
  1: { label: 'Dot 1, top left', keyHint: 'F' },
  2: { label: 'Dot 2, middle left', keyHint: 'D' },
  3: { label: 'Dot 3, bottom left', keyHint: 'S' },
  4: { label: 'Dot 4, top right', keyHint: 'J' },
  5: { label: 'Dot 5, middle right', keyHint: 'K' },
  6: { label: 'Dot 6, bottom right', keyHint: 'L' },
};

const KEY_TO_DOT: Record<string, number> = {
  f: 1,
  d: 2,
  s: 3,
  j: 4,
  k: 5,
  l: 6,
  '1': 1,
  '2': 2,
  '3': 3,
  '4': 4,
  '5': 5,
  '6': 6,
};

export function BrailleSlateModal({
  mode,
  targetEntry,
  targetWord,
  brailleGrade,
  audio,
  masteredIds,
  onGradeChange,
  onStampSuccess,
  onAnnounce,
  onClose,
}: BrailleSlateModalProps) {
  const [activeDots, setActiveDots] = useState<number[]>([]);
  const [selectedEntry, setSelectedEntry] = useState<BrailleEntry>(() => {
    if (targetEntry) return targetEntry;
    return brailleGrade === 1 ? GRADE_1_ENTRIES[0] : GRADE_2_ENTRIES[0];
  });
  const [feedback, setFeedback] = useState<string>(
    mode === 'stamp' && targetEntry
      ? `Stamp the cell for "${targetEntry.label}" (${targetEntry.grade === 2 ? 'Grade 2 contraction' : 'Grade 1 letter'}). ${targetEntry.hint}`
      : 'Select a Grade 1 letter or Grade 2 contraction to practice on the tactile 6-dot slate.',
  );
  const [solved, setSolved] = useState(false);

  const currentEntry = mode === 'stamp' && targetEntry ? targetEntry : selectedEntry;

  const toggleDot = useCallback(
    (dot: number) => {
      const exists = activeDots.includes(dot);
      const next = exists
        ? activeDots.filter((d) => d !== dot)
        : [...activeDots, dot].sort((a, b) => a - b);
      setActiveDots(next);
      audio.playBrailleDot(dot, !exists);
      const msg = `${DOT_LABELS[dot].label} ${exists ? 'lowered' : 'raised'}. Cell now has ${formatDotsSpoken(next)}.`;
      onAnnounce(msg);
    },
    [activeDots, audio, onAnnounce],
  );

  const checkStamp = useCallback(() => {
    if (solved) {
      onAnnounce(`Already stamped "${currentEntry.label}". Pick another cell or return to the yard.`);
      return;
    }
    if (dotsEqual(activeDots, currentEntry.dots)) {
      audio.playBrailleEmbossSuccess();
      setSolved(true);
      const msg = `Perfectly embossed "${currentEntry.label}" with ${formatDotsSpoken(currentEntry.dots)}. Unicode cell ${currentEntry.unicode}.`;
      setFeedback(msg);
      onAnnounce(msg);
      onStampSuccess(currentEntry.id);
    } else {
      audio.playBrailleTryAgain();
      const msg = `You entered ${formatDotsSpoken(activeDots)}. Target "${currentEntry.label}" needs ${formatDotsSpoken(currentEntry.dots)}. Ask Denver for help or try again.`;
      setFeedback(msg);
      onAnnounce(msg);
    }
  }, [activeDots, audio, currentEntry, onAnnounce, onStampSuccess, solved]);

  const askDenverHint = useCallback(() => {
    audio.playDenverHint(0);
    setActiveDots([...currentEntry.dots].sort((a, b) => a - b));
    const msg = `Denver gently guides your paws to ${formatDotsSpoken(currentEntry.dots)} for "${currentEntry.label}". Press Emboss to stamp it!`;
    setFeedback(msg);
    onAnnounce(msg);
  }, [audio, currentEntry, onAnnounce]);

  const clearDots = useCallback(() => {
    setActiveDots([]);
    setFeedback('Slate cleared. Ready to raise dots 1 through 6.');
    onAnnounce('Slate cleared.');
  }, [onAnnounce]);

  // Perkins keyboard chord & accessibility shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      const lower = e.key.toLowerCase();
      if (KEY_TO_DOT[lower]) {
        e.preventDefault();
        toggleDot(KEY_TO_DOT[lower]);
        return;
      }
      if (e.key === 'Enter' || e.key === ' ') {
        if (document.activeElement?.tagName === 'BUTTON') return;
        e.preventDefault();
        checkStamp();
        return;
      }
      if (lower === 'h') {
        e.preventDefault();
        askDenverHint();
        return;
      }
      if (lower === 'c' || e.key === 'Backspace') {
        e.preventDefault();
        clearDots();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [askDenverHint, checkStamp, clearDots, onClose, toggleDot]);

  const pool = brailleGrade === 1 ? GRADE_1_ENTRIES : GRADE_2_ENTRIES;
  const wordToCompare = targetWord || currentEntry.exampleWord;

  const chooseEntry = (entry: BrailleEntry) => {
    setSelectedEntry(entry);
    setActiveDots([]);
    setSolved(false);
    const msg = `Practicing ${entry.grade === 2 ? 'Grade 2 contraction' : 'Grade 1 letter'} "${entry.label}". ${entry.hint}`;
    setFeedback(msg);
    onAnnounce(msg);
  };

  const renderDotButton = (dot: number) => {
    const active = activeDots.includes(dot);
    const isHinted = currentEntry.dots.includes(dot);
    return (
      <button
        key={dot}
        type="button"
        role="checkbox"
        aria-checked={active}
        aria-label={`${DOT_LABELS[dot].label} (key ${DOT_LABELS[dot].keyHint})${active ? ', raised' : ', lowered'}`}
        onClick={() => toggleDot(dot)}
        className={`w-16 h-16 sm:w-20 sm:h-20 rounded-full flex flex-col items-center justify-center transition-transform cursor-pointer border-2 active:scale-95 ${
          active
            ? 'bg-amber-glow border-parchment-50 text-walnut-950 shadow-lg scale-105'
            : isHinted && !solved
              ? 'bg-walnut-800 border-amber-warm/60 text-parchment-100 hover:bg-walnut-700'
              : 'bg-walnut-900 border-parchment-300/30 text-parchment-200 hover:bg-walnut-800'
        }`}
      >
        <span className="text-xl font-bold tabular-nums leading-none">{dot}</span>
        <span className="text-[11px] opacity-80 mt-0.5">{DOT_LABELS[dot].keyHint}</span>
      </button>
    );
  };

  const enteredUnicode = dotsToUnicode(activeDots);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-walnut-950/80"
      role="dialog"
      aria-modal="true"
      aria-labelledby="braille-slate-title"
    >
      <div className="w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-xl bg-walnut-900 border border-parchment-300/30 text-parchment-50 p-5 sm:p-7 shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-parchment-300/20 pb-4">
          <div>
            <p className="text-xs text-amber-warm tracking-wide">
              {mode === 'stamp' ? 'Craft Tag Embossing' : 'Braille Practice Notebook'} · Grade {currentEntry.grade} UEB
            </p>
            <h2 id="braille-slate-title" className="font-display text-2xl sm:text-3xl font-bold mt-0.5">
              {mode === 'stamp'
                ? `Embossed Tag: "${currentEntry.label}"`
                : 'Tactile Braille Slate'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Braille slate"
            className="min-h-[44px] min-w-[44px] rounded-lg bg-walnut-800 border border-parchment-300/25 flex items-center justify-center text-parchment-100 hover:bg-walnut-700 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Grade Switcher (Notebook Mode) */}
        {mode === 'notebook' && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 bg-walnut-950 rounded-lg border border-parchment-300/20" role="group" aria-label="Braille Grade">
              <button
                type="button"
                onClick={() => {
                  onGradeChange(1);
                  chooseEntry(GRADE_1_ENTRIES[0]);
                }}
                aria-pressed={brailleGrade === 1}
                className={`min-h-[40px] px-4 py-1.5 rounded-md text-sm font-medium cursor-pointer transition-colors whitespace-nowrap ${
                  brailleGrade === 1 ? 'bg-amber-glow text-walnut-950 font-bold' : 'text-parchment-200 hover:text-parchment-50'
                }`}
              >
                Grade 1 Alphabet
              </button>
              <button
                type="button"
                onClick={() => {
                  onGradeChange(2);
                  chooseEntry(GRADE_2_ENTRIES[0]);
                }}
                aria-pressed={brailleGrade === 2}
                className={`min-h-[40px] px-4 py-1.5 rounded-md text-sm font-medium cursor-pointer transition-colors whitespace-nowrap ${
                  brailleGrade === 2 ? 'bg-amber-glow text-walnut-950 font-bold' : 'text-parchment-200 hover:text-parchment-50'
                }`}
              >
                Grade 2 Contractions
              </button>
            </div>
            <p className="text-sm text-parchment-300 tabular-nums">
              {masteredIds.length} / {ALL_BRAILLE_ENTRIES.length} cells stamped
            </p>
          </div>
        )}

        {/* Main 2-column Slate Layout */}
        <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
          {/* Interactive 6-Dot Tactile Cell */}
          <div className="rounded-xl bg-walnut-950 border border-parchment-300/20 p-5 flex flex-col items-center">
            <div className="text-center mb-4">
              <p className="text-xs text-parchment-300 mb-1">Perkins keys: F D S (1 2 3) · J K L (4 5 6)</p>
              <div className="flex items-center justify-center gap-4 text-sm">
                <span>
                  Target:{' '}
                  <strong className="braille-cell text-2xl text-amber-warm align-middle" aria-label={`Target Unicode cell for ${currentEntry.label}`}>
                    {currentEntry.unicode}
                  </strong>
                </span>
                <span aria-hidden="true" className="text-parchment-300/40">|</span>
                <span>
                  Yours:{' '}
                  <strong className="braille-cell text-2xl text-parchment-50 align-middle">
                    {enteredUnicode}
                  </strong>
                </span>
              </div>
            </div>

            {/* 2x3 Braille Cell Matrix */}
            <div
              className="grid grid-cols-2 gap-x-8 gap-y-4 my-2"
              role="group"
              aria-label="Six-dot Braille cell"
            >
              {/* Left column: 1,2,3; Right column: 4,5,6 */}
              <div className="flex flex-col gap-4">
                {renderDotButton(1)}
                {renderDotButton(2)}
                {renderDotButton(3)}
              </div>
              <div className="flex flex-col gap-4">
                {renderDotButton(4)}
                {renderDotButton(5)}
                {renderDotButton(6)}
              </div>
            </div>

            {/* Slate Action Buttons */}
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5 w-full">
              <button
                type="button"
                onClick={checkStamp}
                className="min-h-[46px] px-5 py-2.5 rounded-lg bg-amber-glow text-walnut-950 font-bold text-sm hover:bg-amber-warm transition-colors cursor-pointer inline-flex items-center gap-2"
              >
                <Check className="w-4 h-4" />
                Emboss Tag
              </button>
              <button
                type="button"
                onClick={askDenverHint}
                className="min-h-[46px] px-4 py-2.5 rounded-lg bg-walnut-800 border border-parchment-300/25 text-parchment-50 text-sm hover:bg-walnut-700 transition-colors cursor-pointer inline-flex items-center gap-2"
              >
                <HelpCircle className="w-4 h-4 text-amber-warm" />
                Ask Denver (H)
              </button>
              <button
                type="button"
                onClick={clearDots}
                aria-label="Clear all raised dots"
                className="min-h-[46px] px-3.5 py-2.5 rounded-lg bg-walnut-800 border border-parchment-300/20 text-parchment-200 text-sm hover:bg-walnut-700 transition-colors cursor-pointer inline-flex items-center gap-1.5"
              >
                <RotateCcw className="w-4 h-4" />
                Clear
              </button>
            </div>
          </div>

          {/* Explanation, Grade 1 vs Grade 2 Comparison, & Live Feedback */}
          <div className="flex flex-col gap-4">
            <div className="rounded-lg bg-walnut-800 border border-parchment-300/20 p-4">
              <div className="flex items-center justify-between gap-2 mb-1">
                <h3 className="text-sm font-bold text-amber-warm">
                  {currentEntry.label} · {currentEntry.category.replace('-', ' ')}
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    onAnnounce(`${currentEntry.hint} Example word: ${currentEntry.exampleWord}.`);
                    audio.playDenverHint(0);
                  }}
                  aria-label="Read Braille hint aloud to screen reader and Braille display"
                  className="min-h-[36px] px-2.5 py-1 rounded bg-walnut-900 text-parchment-200 text-xs hover:text-parchment-50 inline-flex items-center gap-1 cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  Speak Hint
                </button>
              </div>
              <p className="text-sm leading-relaxed text-parchment-100">{currentEntry.hint}</p>
              <p className="mt-2 text-xs text-parchment-300">
                Dots: {formatDotsSpoken(currentEntry.dots)} · ASCII/BRF symbol: <span className="font-mono text-parchment-50">{currentEntry.ascii}</span>
              </p>
            </div>

            {/* Grade 1 vs Grade 2 Side-by-Side Comparison */}
            <div className="rounded-lg bg-walnut-950 border border-parchment-300/20 p-4">
              <p className="text-xs text-parchment-300 mb-2">
                Side-by-side word comparison: <strong className="text-parchment-50">{wordToCompare}</strong>
              </p>
              <div className="space-y-2 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-parchment-300">Grade 1 (Uncontracted)</span>
                  <span className="braille-cell text-xl text-parchment-50">{textToBraille(wordToCompare, 1)}</span>
                </div>
                <div className="border-t border-parchment-300/15 pt-2 flex items-center justify-between gap-3">
                  <span className="text-parchment-300">Grade 2 (Contracted)</span>
                  <span className="braille-cell text-xl text-amber-warm">{textToBraille(wordToCompare, 2)}</span>
                </div>
              </div>
            </div>

            {/* Feedback Banner */}
            <div
              className={`rounded-lg p-3.5 text-sm leading-relaxed border ${
                solved
                  ? 'bg-sage-leaf/20 border-sage-leaf/60 text-parchment-50'
                  : 'bg-walnut-800/80 border-parchment-300/20 text-parchment-100'
              }`}
              role="status"
            >
              {feedback}
            </div>

            {mode === 'stamp' && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[44px] px-5 py-2 rounded-lg bg-walnut-800 border border-parchment-300/30 text-parchment-50 text-sm font-medium hover:bg-walnut-700 cursor-pointer"
                >
                  {solved ? 'Return to Yard' : 'Skip Tag for Now'}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Notebook Entry Selector Grid */}
        {mode === 'notebook' && (
          <div className="mt-6 border-t border-parchment-300/20 pt-4">
            <h3 className="text-sm font-bold text-parchment-200 mb-3">
              {brailleGrade === 1 ? 'Pick a letter (A–Z)' : 'Pick a Grade 2 contraction'}
            </h3>
            <div className="grid grid-cols-5 sm:grid-cols-8 md:grid-cols-9 gap-2">
              {pool.map((entry) => {
                const isSelected = currentEntry.id === entry.id;
                const isMastered = masteredIds.includes(entry.id);
                return (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => chooseEntry(entry)}
                    aria-pressed={isSelected}
                    aria-label={`${entry.label}${isMastered ? ', stamped' : ''}`}
                    className={`min-h-[54px] p-1.5 rounded-lg border text-center cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-amber-glow border-parchment-50 text-walnut-950 font-bold'
                        : isMastered
                          ? 'bg-sage-leaf/25 border-sage-leaf/60 text-parchment-50 hover:bg-sage-leaf/35'
                          : 'bg-walnut-800 border-parchment-300/20 text-parchment-100 hover:bg-walnut-700'
                    }`}
                  >
                    <div className="braille-cell text-lg leading-none">{entry.unicode}</div>
                    <div className="text-xs mt-1 leading-none">{entry.label}</div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
