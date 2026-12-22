import { useCallback, useEffect, useRef, useState } from 'react';
import { X, Sparkles, Check, Music } from 'lucide-react';
import type { AsmrAudioEngine } from '../game/audio';
import type { MiniGameVariant, RecipeDef } from '../game/types';

interface CraftingMiniGameProps {
  recipe: RecipeDef;
  audio: AsmrAudioEngine;
  onComplete: () => void;
  onAnnounce: (msg: string) => void;
  onCancel: () => void;
}

const ART_PIECES = [
  { id: 0, label: 'Gold Tin Cap', bg: '#e6a83a', icon: '●' },
  { id: 1, label: 'Pressed Foil Star', bg: '#c5d6e2', icon: '✦' },
  { id: 2, label: 'Pearl Button', bg: '#f4e6d0', icon: '◎' },
  { id: 3, label: 'Calico Tile', bg: '#d97373', icon: '◆' },
];

const CHIMES = [
  { id: 0, label: 'Low Tin Chime', note: 'C', bg: '#d9a157', height: 'h-36' },
  { id: 1, label: 'Mid-Low Chime', note: 'D', bg: '#e8c47a', height: 'h-32' },
  { id: 2, label: 'Mid-High Chime', note: 'E', bg: '#a8cbe0', height: 'h-28' },
  { id: 3, label: 'High Bell Chime', note: 'G', bg: '#d9e7f0', height: 'h-24' },
];

const SEW_COLORS = ['#de7a97', '#7cb2e0', '#f2b149', '#7cc476'];

const WEAVE_PATTERN: Array<'over' | 'under'> = ['over', 'under', 'over', 'under'];

function getBakeSteps(recipeId: string) {
  if (recipeId === 'garden-skewers') {
    return [
      { id: 0, label: 'Slice Tomatoes', bg: '#e06753' },
      { id: 1, label: 'Thread Herbs', bg: '#6cab69' },
      { id: 2, label: 'Brush Herb Oil', bg: '#e8c266' },
      { id: 3, label: 'Warm Over Embers', bg: '#d98948' },
    ];
  }
  if (recipeId === 'country-cobbler') {
    return [
      { id: 0, label: 'Toss Berries', bg: '#9b4d7c' },
      { id: 1, label: 'Spoon Crust', bg: '#e6be7e' },
      { id: 2, label: 'Pinch Mint', bg: '#73b37a' },
      { id: 3, label: 'Golden Bake', bg: '#d99848' },
    ];
  }
  return [
    { id: 0, label: 'Fold Crust', bg: '#e2bd7e' },
    { id: 1, label: 'Add Filling', bg: '#e06753' },
    { id: 2, label: 'Pinch Spice', bg: '#77b073' },
    { id: 3, label: 'Brush Honey', bg: '#edb855' },
  ];
}

function getGameHeader(variant: MiniGameVariant) {
  switch (variant) {
    case 'mosaic':
      return 'Art Easel · Mosaic Placement';
    case 'chime':
      return 'Art Easel · Porch Chime Tuning';
    case 'stir':
      return 'Camp Stove · Kettle Stir & Simmer';
    case 'bake':
      return 'Camp Stove · Recipe Step Toss';
    case 'stitch':
      return 'Sewing Table · Quilt Stitch-Along';
    case 'weave':
      return 'Sewing Table · Loom Weave Pattern';
  }
}

export function CraftingMiniGame({
  recipe,
  audio,
  onComplete,
  onAnnounce,
  onCancel,
}: CraftingMiniGameProps) {
  const [placed, setPlaced] = useState<number[]>([]);
  const [stirCount, setStirCount] = useState(0);
  const [spoonAngle, setSpoonAngle] = useState(0);
  const [weaveRows, setWeaveRows] = useState<Array<'over' | 'under'>>([]);
  const [finished, setFinished] = useState(false);
  const completeTimerRef = useRef<number | null>(null);

  const variant: MiniGameVariant = recipe.miniGame;
  const totalSteps = 4;
  const bakeSteps = getBakeSteps(recipe.id);

  useEffect(() => {
    return () => {
      if (completeTimerRef.current !== null) {
        window.clearTimeout(completeTimerRef.current);
      }
    };
  }, []);

  const finishCraft = useCallback(
    (msg: string) => {
      setFinished(true);
      onAnnounce(msg);
      if (completeTimerRef.current !== null) {
        window.clearTimeout(completeTimerRef.current);
      }
      completeTimerRef.current = window.setTimeout(onComplete, 550);
    },
    [onAnnounce, onComplete],
  );

  // 1. MOSAIC (Art)
  const advanceMosaic = useCallback(
    (idx: number) => {
      if (finished || placed.includes(idx)) return;
      const next = [...placed, idx];
      setPlaced(next);
      audio.playMiniGameStep(next.length - 1, 'art');
      const piece = ART_PIECES[idx];
      if (next.length >= totalSteps) {
        finishCraft(`Placed ${piece.label}. Your ${recipe.name} mosaic is sparkling and complete.`);
      } else {
        onAnnounce(`Placed ${piece.label}. ${totalSteps - next.length} pieces left.`);
      }
    },
    [audio, finishCraft, finished, onAnnounce, placed, recipe.name],
  );

  // 2. CHIME TUNING (Art) — ascending order 1 -> 2 -> 3 -> 4
  const advanceChime = useCallback(
    (idx: number) => {
      if (finished) return;
      const expected = placed.length;
      if (idx !== expected) {
        const expectedChime = CHIMES[expected];
        audio.playBrailleTryAgain();
        onAnnounce(
          `Tap chime ${expected + 1}, ${expectedChime.label} (${expectedChime.note}), next in ascending order.`,
        );
        return;
      }
      const next = [...placed, idx];
      setPlaced(next);
      audio.playMiniGameStep(idx, 'art');
      const chime = CHIMES[idx];
      if (next.length >= totalSteps) {
        finishCraft(`Tuned ${chime.label}! All 4 porch chimes ring in harmony for ${recipe.name}.`);
      } else {
        const upcoming = CHIMES[next.length];
        onAnnounce(
          `Tuned ${chime.label} (${chime.note}). Next tap chime ${next.length + 1}: ${upcoming.label}.`,
        );
      }
    },
    [audio, finishCraft, finished, onAnnounce, placed, recipe.name],
  );

  // 3. KETTLE STIR (Food)
  const advanceStir = useCallback(() => {
    if (finished) return;
    const next = Math.min(totalSteps, stirCount + 1);
    setStirCount(next);
    setSpoonAngle((a) => a + 90);
    audio.playMiniGameStep(next - 1, 'food');
    if (next >= totalSteps) {
      finishCraft(`Stir 4 of 4! Your ${recipe.name} smells cozy and delicious.`);
    } else {
      onAnnounce(`Gentle stir ${next} of 4. Keep stirring the pot.`);
    }
  }, [audio, finishCraft, finished, onAnnounce, recipe.name, stirCount]);

  // 4. RECIPE STEP TOSS / BAKE (Food)
  const advanceBake = useCallback(
    (idx: number) => {
      if (finished) return;
      const expected = placed.length;
      if (idx !== expected) {
        const step = bakeSteps[expected];
        audio.playBrailleTryAgain();
        onAnnounce(`Step ${expected + 1} is next: ${step.label}.`);
        return;
      }
      const next = [...placed, idx];
      setPlaced(next);
      audio.playMiniGameStep(idx, 'food');
      const step = bakeSteps[idx];
      if (next.length >= totalSteps) {
        finishCraft(`Completed ${step.label}! Your ${recipe.name} is warm and ready.`);
      } else {
        onAnnounce(`Completed ${step.label}. Next step ${next.length + 1}: ${bakeSteps[next.length].label}.`);
      }
    },
    [audio, bakeSteps, finishCraft, finished, onAnnounce, placed, recipe.name],
  );

  // 5. QUILT STITCH (Clothing)
  const advanceStitch = useCallback(
    (idx: number) => {
      if (finished || placed.includes(idx)) return;
      const next = [...placed, idx];
      setPlaced(next);
      audio.playMiniGameStep(next.length - 1, 'clothing');
      if (next.length >= totalSteps) {
        finishCraft(`Stitch 4 of 4! Your ${recipe.name} is neatly sewn and cozy.`);
      } else {
        onAnnounce(`Stitched eyelet ${idx + 1}. ${totalSteps - next.length} stitches left.`);
      }
    },
    [audio, finishCraft, finished, onAnnounce, placed, recipe.name],
  );

  // 6. LOOM WEAVE (Clothing) — alternate Over (O/1) and Under (U/2)
  const advanceWeave = useCallback(
    (choice: 'over' | 'under') => {
      if (finished) return;
      const expected = WEAVE_PATTERN[weaveRows.length];
      if (choice !== expected) {
        audio.playBrailleTryAgain();
        onAnnounce(
          `Row ${weaveRows.length + 1} needs ${expected === 'over' ? 'Over (key O or 1)' : 'Under (key U or 2)'}.`,
        );
        return;
      }
      const next = [...weaveRows, choice];
      setWeaveRows(next);
      audio.playMiniGameStep(next.length - 1, 'clothing');
      if (next.length >= totalSteps) {
        finishCraft(`Wove row 4 ${choice}! Your ${recipe.name} fabric is snug and finished.`);
      } else {
        const nextMove = WEAVE_PATTERN[next.length];
        onAnnounce(
          `Wove row ${next.length} ${choice}. Next row ${next.length + 1}: choose ${nextMove === 'over' ? 'Over (O or 1)' : 'Under (U or 2)'}.`,
        );
      }
    },
    [audio, finishCraft, finished, onAnnounce, recipe.name, weaveRows],
  );

  // Full keyboard + refreshable Braille display shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCancel();
        return;
      }
      if (finished) return;
      const lower = e.key.toLowerCase();

      if (variant === 'stir') {
        if (e.key === ' ' || e.key === 'Enter' || ['1', '2', '3', '4'].includes(e.key)) {
          if (
            (e.key === ' ' || e.key === 'Enter') &&
            document.activeElement?.tagName === 'BUTTON'
          ) {
            return;
          }
          e.preventDefault();
          advanceStir();
        }
        return;
      }

      if (variant === 'weave') {
        if (lower === 'o' || e.key === '1') {
          e.preventDefault();
          advanceWeave('over');
          return;
        }
        if (lower === 'u' || e.key === '2') {
          e.preventDefault();
          advanceWeave('under');
          return;
        }
        if (e.key === ' ' || e.key === 'Enter') {
          if (document.activeElement?.tagName === 'BUTTON') return;
          e.preventDefault();
          const expected = WEAVE_PATTERN[weaveRows.length];
          if (expected) advanceWeave(expected);
        }
        return;
      }

      const num = Number(e.key);
      if (num >= 1 && num <= 4) {
        e.preventDefault();
        if (variant === 'mosaic') advanceMosaic(num - 1);
        else if (variant === 'chime') advanceChime(num - 1);
        else if (variant === 'bake') advanceBake(num - 1);
        else advanceStitch(num - 1);
        return;
      }

      if (e.key === ' ' || e.key === 'Enter') {
        if (document.activeElement?.tagName === 'BUTTON') return;
        e.preventDefault();
        if (variant === 'chime') {
          advanceChime(placed.length);
        } else if (variant === 'bake') {
          advanceBake(placed.length);
        } else {
          const nextIdx = [0, 1, 2, 3].find((i) => !placed.includes(i));
          if (nextIdx !== undefined) {
            if (variant === 'mosaic') advanceMosaic(nextIdx);
            else advanceStitch(nextIdx);
          }
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    advanceBake,
    advanceChime,
    advanceMosaic,
    advanceStir,
    advanceStitch,
    advanceWeave,
    finished,
    onCancel,
    placed,
    variant,
    weaveRows.length,
  ]);

  const progressCount =
    variant === 'stir' ? stirCount : variant === 'weave' ? weaveRows.length : placed.length;

  const kettleGradient =
    recipe.id === 'tomato-galette'
      ? 'radial-gradient(circle, #e86b52 0%, #b83d2c 75%)'
      : recipe.id === 'mint-lemonade'
        ? 'radial-gradient(circle, #f5e27c 0%, #c9a432 78%)'
        : recipe.id === 'country-cobbler'
          ? 'radial-gradient(circle, #f0ab6e 0%, #b5602d 78%)'
          : 'radial-gradient(circle, #a84e82 0%, #5e244c 78%)';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-walnut-950/80"
      role="dialog"
      aria-modal="true"
      aria-labelledby="craft-minigame-title"
    >
      <div className="w-full max-w-lg rounded-2xl bg-walnut-900 border-2 border-amber-warm/50 text-parchment-50 p-6 shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-parchment-300/20 pb-3.5 mb-5">
          <div>
            <p className="text-xs text-amber-warm font-bold">
              {getGameHeader(variant)} · Step {progressCount} of {totalSteps}
            </p>
            <h2 id="craft-minigame-title" className="font-display text-2xl font-bold mt-0.5">
              Make {recipe.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Cancel crafting mini-game"
            className="min-h-[44px] min-w-[44px] rounded-lg bg-walnut-800 border border-parchment-300/25 flex items-center justify-center text-parchment-100 hover:bg-walnut-700 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 1. ART: 2x2 Mosaic Tile Placement */}
        {variant === 'mosaic' && (
          <div className="flex flex-col items-center gap-4">
            <p className="text-sm text-parchment-200 text-center">
              Tap each rescued treasure slot (or press keys 1–4, or Space for the next piece) to snap it into your mosaic frame.
            </p>
            <div className="grid grid-cols-2 gap-3.5 p-4 rounded-2xl bg-walnut-950 border-2 border-parchment-300/25">
              {ART_PIECES.map((piece) => {
                const isPlaced = placed.includes(piece.id);
                return (
                  <button
                    key={piece.id}
                    type="button"
                    onClick={() => advanceMosaic(piece.id)}
                    aria-pressed={isPlaced}
                    aria-label={`${piece.label} (key ${piece.id + 1})${isPlaced ? ', placed' : ', activate to place'}`}
                    className={`w-28 h-28 sm:w-32 sm:h-32 rounded-xl border-2 flex flex-col items-center justify-center gap-1 cursor-pointer transition-transform active:scale-95 ${
                      isPlaced
                        ? 'scale-100 border-parchment-50 shadow-lg text-walnut-950'
                        : 'bg-walnut-800 border-dashed border-amber-warm/60 text-parchment-200 hover:bg-walnut-700'
                    }`}
                    style={isPlaced ? { backgroundColor: piece.bg } : undefined}
                  >
                    <span className="text-3xl leading-none" aria-hidden="true">
                      {isPlaced ? piece.icon : piece.id + 1}
                    </span>
                    <span className="text-xs font-bold text-center px-1.5 leading-tight">
                      {isPlaced ? piece.label : `Place ${piece.id + 1}`}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* 2. ART: Porch Chime Tuning (Low -> High) */}
        {variant === 'chime' && (
          <div className="flex flex-col items-center gap-4">
            <p className="text-sm text-parchment-200 text-center">
              Tune the 4 tin chimes from low to high (keys 1–4, or press Space for the next chime).
            </p>
            <div className="w-full max-w-sm rounded-2xl bg-walnut-950 border-2 border-parchment-300/25 p-5 flex items-start justify-around gap-2">
              {CHIMES.map((chime, i) => {
                const tuned = placed.includes(i);
                const isNext = placed.length === i;
                return (
                  <button
                    key={chime.id}
                    type="button"
                    onClick={() => advanceChime(i)}
                    aria-pressed={tuned}
                    aria-label={`Chime ${i + 1}: ${chime.label}, note ${chime.note}${tuned ? ', tuned' : isNext ? ', tap next' : ', waiting'}`}
                    className={`w-16 ${chime.height} rounded-b-xl rounded-t-md border-2 flex flex-col items-center justify-between py-2.5 px-1 cursor-pointer transition-transform active:scale-95 ${
                      tuned
                        ? 'border-parchment-50 text-walnut-950 shadow-lg'
                        : isNext
                          ? 'bg-walnut-800 border-amber-warm text-parchment-50 hover:bg-walnut-700'
                          : 'bg-walnut-900 border-parchment-300/25 text-parchment-300 hover:bg-walnut-800'
                    }`}
                    style={tuned ? { backgroundColor: chime.bg } : undefined}
                  >
                    <Music className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span className="text-sm font-bold leading-none tabular-nums">
                      {tuned ? chime.note : i + 1}
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-amber-warm font-bold">
              {finished
                ? 'All chimes tuned!'
                : `Next chime: ${placed.length + 1} — ${CHIMES[placed.length].label} (${CHIMES[placed.length].note})`}
            </p>
          </div>
        )}

        {/* 3. FOOD: Cozy Stir & Simmer Kettle */}
        {variant === 'stir' && (
          <div className="flex flex-col items-center gap-5">
            <p className="text-sm text-parchment-200 text-center">
              Give the warm kettle 4 gentle stirs (tap the pot or press Space) until the aroma blooms.
            </p>
            <button
              type="button"
              onClick={advanceStir}
              aria-label={`Stir kettle, ${stirCount} of 4 stirs done`}
              className="relative w-44 h-44 rounded-full bg-walnut-950 border-8 border-walnut-700 flex items-center justify-center cursor-pointer shadow-inner active:scale-95 transition-transform"
            >
              <div
                className="w-32 h-32 rounded-full flex items-center justify-center transition-transform duration-300"
                style={{
                  background: kettleGradient,
                  transform: `rotate(${spoonAngle}deg)`,
                }}
              >
                <div className="w-3 h-24 rounded-full bg-[#d8a165] border border-[#6e4522] -translate-y-4 shadow" />
              </div>
              <span className="sr-only">Stir</span>
            </button>
            <button
              type="button"
              onClick={advanceStir}
              className="min-h-[48px] px-7 py-2.5 rounded-xl bg-amber-glow text-walnut-950 font-bold text-sm hover:bg-amber-warm cursor-pointer inline-flex items-center gap-2"
            >
              <Sparkles className="w-4 h-4" />
              {finished ? 'Simmered Perfectly!' : 'Stir Kettle (Space)'}
            </button>
          </div>
        )}

        {/* 4. FOOD: Recipe Step Toss / Bake */}
        {variant === 'bake' && (
          <div className="flex flex-col items-center gap-4">
            <p className="text-sm text-parchment-200 text-center">
              Complete the 4 recipe steps in order (keys 1–4, or press Space for the next step).
            </p>
            <div className="grid grid-cols-2 gap-3 w-full max-w-md">
              {bakeSteps.map((step, i) => {
                const done = placed.includes(i);
                const isNext = placed.length === i;
                return (
                  <button
                    key={step.id}
                    type="button"
                    onClick={() => advanceBake(i)}
                    aria-pressed={done}
                    aria-label={`Step ${i + 1}: ${step.label}${done ? ', completed' : isNext ? ', do next' : ', waiting'}`}
                    className={`min-h-[76px] p-3.5 rounded-xl border-2 flex items-center justify-between gap-2 text-left cursor-pointer transition-transform active:scale-95 ${
                      done
                        ? 'border-parchment-50 text-walnut-950 shadow-md'
                        : isNext
                          ? 'bg-walnut-800 border-amber-warm text-parchment-50 hover:bg-walnut-700'
                          : 'bg-walnut-950 border-parchment-300/20 text-parchment-300 hover:bg-walnut-800'
                    }`}
                    style={done ? { backgroundColor: step.bg } : undefined}
                  >
                    <div>
                      <span className="text-xs font-bold opacity-80 block tabular-nums">
                        Step {i + 1}
                      </span>
                      <span className="text-sm font-bold leading-tight">{step.label}</span>
                    </div>
                    {done && <Check className="w-5 h-5 shrink-0" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* 5. CLOTHING: Quilt Stitch-Along */}
        {variant === 'stitch' && (
          <div className="flex flex-col items-center gap-5">
            <p className="text-sm text-parchment-200 text-center">
              Tap each eyelet from left to right (or press keys 1–4, or Space) to stitch your cozy seam.
            </p>
            <div className="relative w-full max-w-sm rounded-2xl bg-[#4d6e8f] border-2 border-parchment-200/40 p-6 flex items-center justify-between gap-2 shadow-inner">
              <div
                aria-hidden="true"
                className="absolute left-8 right-8 top-1/2 -translate-y-1/2 border-t-4 border-dashed border-parchment-100/60"
              />
              {[0, 1, 2, 3].map((idx) => {
                const done = placed.includes(idx);
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => advanceStitch(idx)}
                    aria-pressed={done}
                    aria-label={`Stitch eyelet ${idx + 1}${done ? ', stitched' : ', activate to stitch'}`}
                    className={`relative z-10 w-14 h-14 sm:w-16 sm:h-16 rounded-full border-2 flex items-center justify-center font-bold text-base cursor-pointer transition-transform active:scale-90 ${
                      done
                        ? 'text-walnut-950 border-parchment-50 scale-105 shadow-md'
                        : 'bg-walnut-950/90 text-parchment-50 border-parchment-100 hover:bg-walnut-800'
                    }`}
                    style={done ? { backgroundColor: SEW_COLORS[idx] } : undefined}
                  >
                    {done ? <Check className="w-6 h-6" /> : idx + 1}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* 6. CLOTHING: Loom Weave Pattern (Over / Under) */}
        {variant === 'weave' && (
          <div className="flex flex-col items-center gap-4">
            <p className="text-sm text-parchment-200 text-center">
              Weave the wooden shuttle in an alternating pattern: Over, Under, Over, Under (keys O and U, 1 and 2, or Space for the next row).
            </p>
            <div
              className="w-full max-w-sm rounded-2xl bg-walnut-950 border-2 border-parchment-300/25 p-4 space-y-2.5"
              aria-label={`Loom progress: ${weaveRows.length} of 4 rows woven`}
            >
              {WEAVE_PATTERN.map((target, rIdx) => {
                const done = rIdx < weaveRows.length;
                const isNext = rIdx === weaveRows.length;
                return (
                  <div
                    key={rIdx}
                    className={`h-9 rounded-lg border px-3 flex items-center justify-between text-xs font-bold ${
                      done
                        ? target === 'over'
                          ? 'bg-[#e3b15c] border-parchment-50 text-walnut-950'
                          : 'bg-[#7ba8c7] border-parchment-50 text-walnut-950'
                        : isNext
                          ? 'bg-walnut-800 border-amber-warm text-parchment-50'
                          : 'bg-walnut-900 border-parchment-300/15 text-parchment-300'
                    }`}
                  >
                    <span className="tabular-nums">Row {rIdx + 1}</span>
                    <span>
                      {done
                        ? `Woven ${target === 'over' ? 'Over' : 'Under'}`
                        : isNext
                          ? `Next: ${target === 'over' ? 'Over (O)' : 'Under (U)'}`
                          : target === 'over'
                            ? 'Over'
                            : 'Under'}
                    </span>
                  </div>
                );
              })}
            </div>
            <div className="grid grid-cols-2 gap-3 w-full max-w-sm">
              <button
                type="button"
                onClick={() => advanceWeave('over')}
                disabled={finished}
                aria-label="Weave Over (key O or 1)"
                className="min-h-[48px] px-4 py-2.5 rounded-xl bg-[#e3b15c] text-walnut-950 font-bold text-sm hover:brightness-105 cursor-pointer disabled:opacity-60"
              >
                Over (O / 1)
              </button>
              <button
                type="button"
                onClick={() => advanceWeave('under')}
                disabled={finished}
                aria-label="Weave Under (key U or 2)"
                className="min-h-[48px] px-4 py-2.5 rounded-xl bg-[#7ba8c7] text-walnut-950 font-bold text-sm hover:brightness-105 cursor-pointer disabled:opacity-60"
              >
                Under (U / 2)
              </button>
            </div>
          </div>
        )}

        {/* Footer helper */}
        <div className="mt-5 flex items-center justify-between gap-3 text-xs text-parchment-300">
          <span>Bonus: +4 acorns for crafting hands-on</span>
          <button
            type="button"
            onClick={() => {
              if (!finished) {
                setFinished(true);
                onComplete();
              }
            }}
            className="text-amber-warm hover:underline cursor-pointer"
          >
            Finish &amp; Stamp Braille Tag
          </button>
        </div>
      </div>
    </div>
  );
}
