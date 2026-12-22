import { useEffect } from 'react';
import { textToBraille } from '../game/braille';

interface TitleScreenProps {
  onStart: (accessibleStart?: boolean) => void;
  brailleGrade: 1 | 2;
}

export function TitleScreen({ onStart, brailleGrade }: TitleScreenProps) {
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onStart(false);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onStart]);

  const subtitleBraille = textToBraille('winchester', brailleGrade);

  return (
    <div
      className="fixed inset-0 z-30 flex flex-col justify-between p-6 sm:p-10 pointer-events-none"
      role="region"
      aria-label="Porchlight and Paws Title Screen"
    >
      {/* Gentle left-side gradient scrim for crisp legibility over live 3D porch */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(95deg, rgba(22,19,16,0.82) 0%, rgba(22,19,16,0.48) 42%, rgba(22,19,16,0.08) 76%, rgba(22,19,16,0.0) 100%)',
        }}
      />

      <div className="relative z-10 max-w-lg mt-6 sm:mt-12 pointer-events-auto">
        <p className="text-sm text-parchment-200 tracking-wide mb-3">
          Winchester, Kentucky · <span className="braille-cell" aria-label={`Braille for Winchester: grade ${brailleGrade}`}>{subtitleBraille}</span>
        </p>

        {/* Bespoke inline SVG Title Lockup */}
        <h1 className="m-0">
          <span className="sr-only">Porchlight &amp; Paws</span>
          <svg
            viewBox="0 0 460 132"
            className="w-full max-w-[430px] h-auto block"
            aria-hidden="true"
          >
            {/* Warm lantern emblem */}
            <g transform="translate(8, 12)">
              <line x1="22" y1="0" x2="22" y2="16" stroke="#c4b59b" strokeWidth="2.5" />
              <path d="M12 16 H32 L36 24 H8 Z" fill="#3d342c" stroke="#e39a3b" strokeWidth="2" />
              <rect x="11" y="24" width="22" height="30" rx="5" fill="#f0b15a" opacity="0.92" />
              <circle cx="22" cy="39" r="6" fill="#fff6db" />
              <path d="M8 54 H36 L33 60 H11 Z" fill="#3d342c" stroke="#e39a3b" strokeWidth="2" />
            </g>
            {/* Serif heirloom title text */}
            <text
              x="60"
              y="62"
              fill="#faf6ee"
              fontFamily="Fraunces, Georgia, serif"
              fontSize="54"
              fontWeight="700"
              letterSpacing="-1"
            >
              Porchlight
            </text>
            <text
              x="62"
              y="112"
              fill="#f0b15a"
              fontFamily="Fraunces, Georgia, serif"
              fontSize="44"
              fontWeight="500"
              letterSpacing="-0.5"
            >
              &amp; Paws
            </text>
            {/* Subtle raised Braille motif dots underneath */}
            <g fill="#f3ece0" opacity="0.72" transform="translate(232, 92)">
              <circle cx="0" cy="0" r="3" />
              <circle cx="0" cy="9" r="3" />
              <circle cx="9" cy="0" r="3" />
              <circle cx="24" cy="0" r="3" />
              <circle cx="24" cy="9" r="3" />
              <circle cx="33" cy="0" r="3" />
              <circle cx="33" cy="9" r="3" />
            </g>
          </svg>
        </h1>

        <p className="mt-4 text-base sm:text-lg leading-relaxed text-parchment-100 max-w-md">
          Craft art from rescued treasures, bake garden treats, and stitch wildlife clothing with Denver the rat terrier while learning Grade 1 and Grade 2 Braille.
        </p>

        <div className="mt-7 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => onStart(false)}
            className="min-h-[48px] px-7 py-3 rounded-lg bg-amber-glow text-walnut-950 font-bold text-base hover:bg-amber-warm transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Start Playing
          </button>
          <button
            type="button"
            onClick={() => onStart(true)}
            className="min-h-[48px] px-5 py-3 rounded-lg bg-walnut-900/90 border border-parchment-300/40 text-parchment-50 font-medium text-sm hover:border-amber-warm transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Start in Braille Display Mode
          </button>
        </div>
      </div>

      {/* Single flat control-hint line */}
      <div className="relative z-10 pointer-events-auto">
        <p className="text-xs sm:text-sm text-parchment-200 tracking-wide">
          WASD / Touch / Tap Yard · 1–7 Jump to Stations · D Ask Denver · I Pet Ivan · B Braille Notebook · Enter to Start
        </p>
      </div>
    </div>
  );
}
