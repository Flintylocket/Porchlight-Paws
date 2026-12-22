import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Volume2,
  VolumeX,
  Sun,
  Sunset,
  Sunrise,
  BookOpen,
  Dog,
  Cat,
  ChevronDown,
  ChevronUp,
  Settings2,
  Smartphone,
  Hand,
  X,
} from 'lucide-react';
import { BrailleSlateModal } from './components/BrailleSlateModal';
import { CraftingMiniGame } from './components/CraftingMiniGame';
import { StationDrawer } from './components/StationDrawer';
import { TitleScreen } from './components/TitleScreen';
import { VirtualJoystick } from './components/VirtualJoystick';
import { AsmrAudioEngine } from './game/audio';
import {
  formatForRefreshableDisplay,
  getBrailleEntryById,
  textToBraille,
  type BrailleGrade,
  type DisplayStreamMode,
} from './game/braille';
import { GameEngine } from './game/engine';
import {
  RECIPES,
  RESOURCES,
  STATIONS,
  compassDirectionAndDistance,
  createInitialProgress,
  makeOrder,
  type AccessibilitySettings,
  type EngineSnapshot,
  type GamePhase,
  type LightingMood,
  type PlayerProgress,
  type PorchUpgradeDef,
  type RecipeDef,
  type ResourceId,
  type StationId,
} from './game/types';

const STORAGE_PROGRESS_KEY = 'porchlight-paws-progress-v1';
const STORAGE_SETTINGS_KEY = 'porchlight-paws-settings-v1';

const DEFAULT_SETTINGS: AccessibilitySettings = {
  brailleGrade: 2,
  displayStreamMode: 'english',
  highContrast: false,
  muted: false,
  ambientEnabled: true,
  showTouchControls: false,
  lightingMood: 'golden',
};

function loadProgress(): PlayerProgress {
  try {
    const raw = localStorage.getItem(STORAGE_PROGRESS_KEY);
    if (!raw) return createInitialProgress();
    const parsed = JSON.parse(raw) as Partial<PlayerProgress>;
    const base = createInitialProgress();
    return {
      ...base,
      ...parsed,
      inventory: { ...base.inventory, ...(parsed.inventory ?? {}) },
      crafted: { ...(parsed.crafted ?? {}) },
      upgrades: { ...base.upgrades, ...(parsed.upgrades ?? {}) },
      masteredBrailleIds: Array.isArray(parsed.masteredBrailleIds) ? parsed.masteredBrailleIds : [],
      activeOrder: parsed.activeOrder ?? base.activeOrder,
    };
  } catch {
    return createInitialProgress();
  }
}

function loadSettings(): AccessibilitySettings {
  try {
    const raw = localStorage.getItem(STORAGE_SETTINGS_KEY);
    if (!raw) {
      const coarse =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(pointer: coarse)').matches;
      return { ...DEFAULT_SETTINGS, showTouchControls: Boolean(coarse) };
    }
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<AccessibilitySettings>) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const audioRef = useRef<AsmrAudioEngine | null>(null);
  const progressRef = useRef<PlayerProgress>(loadProgress());

  const [phase, setPhase] = useState<GamePhase>('title');
  const [progress, setProgress] = useState<PlayerProgress>(progressRef.current);
  const [settings, setSettings] = useState<AccessibilitySettings>(loadSettings);
  const [snapshot, setSnapshot] = useState<EngineSnapshot>({
    playerX: 0,
    playerZ: 2.2,
    nearestStationId: null,
    nearestStationDist: 99,
    denverStatus: 'By your side',
    walkingToStationId: null,
    isMoving: false,
  });

  const [openStationId, setOpenStationId] = useState<StationId | null>(null);
  const [activeCraftRecipe, setActiveCraftRecipe] = useState<RecipeDef | null>(null);
  const [slateState, setSlateState] = useState<{
    mode: 'stamp' | 'notebook';
    entryId?: string;
    word?: string;
  } | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [announcement, setAnnouncement] = useState(
    'Welcome to Porchlight and Paws in Winchester, Kentucky. Denver the rat terrier is beside you.',
  );
  const [brailleLineOpen, setBrailleLineOpen] = useState(false);

  const announce = useCallback(
    (msg: string) => {
      const formatted = formatForRefreshableDisplay(
        msg,
        settings.displayStreamMode,
        settings.brailleGrade,
      );
      setAnnouncement(formatted);
    },
    [settings.brailleGrade, settings.displayStreamMode],
  );

  // Persist progress & settings
  useEffect(() => {
    progressRef.current = progress;
    try {
      localStorage.setItem(STORAGE_PROGRESS_KEY, JSON.stringify(progress));
    } catch {
      // Ignore storage quota errors
    }
  }, [progress]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // Ignore
    }
    audioRef.current?.setMuted(settings.muted);
    audioRef.current?.setAmbientEnabled(settings.ambientEnabled);
    engineRef.current?.applyLightingMood(settings.lightingMood);
  }, [settings]);

  // Ask Denver helper (spatial orientation + next goal + Braille preview!)
  const handleAskDenver = useCallback(() => {
    const p = progressRef.current;
    const orderedRecipe = RECIPES.find((r) => r.id === p.activeOrder.recipeId)!;
    const hasOrdered = (p.crafted[orderedRecipe.id] ?? 0) > 0;

    let targetStation: StationId = 'market';
    let tip = '';

    if (hasOrdered) {
      targetStation = 'market';
      tip = `You already crafted ${orderedRecipe.name}! Bring it to ${p.activeOrder.customerName} at the Porch Market Stall.`;
    } else {
      const missing = Object.entries(orderedRecipe.ingredients).find(
        ([resId, need]) => (p.inventory[resId as ResourceId] ?? 0) < (need ?? 0),
      );
      if (missing) {
        const resDef = RESOURCES[missing[0] as ResourceId];
        targetStation =
          resDef.category === 'trash'
            ? 'trash'
            : resDef.category === 'garden'
              ? 'garden'
              : 'clothesline';
        const st = STATIONS.find((s) => s.id === targetStation)!;
        tip = `${p.activeOrder.customerName} wants ${orderedRecipe.name}. First gather ${resDef.name} at the ${st.name}.`;
      } else {
        targetStation =
          orderedRecipe.category === 'art'
            ? 'art'
            : orderedRecipe.category === 'food'
              ? 'stove'
              : 'sewing';
        const st = STATIONS.find((s) => s.id === targetStation)!;
        tip = `You have all ingredients for ${orderedRecipe.name}! Craft it at the ${st.name}.`;
      }
    }

    const stDef = STATIONS.find((s) => s.id === targetStation)!;
    const where = compassDirectionAndDistance(
      snapshot.playerX,
      snapshot.playerZ,
      stDef.x,
      stDef.z,
    );
    engineRef.current?.guideDenverToStation(targetStation);
    announce(
      `Denver says: ${tip} It is ${where} (key ${stDef.hotkey}). Braille for ${orderedRecipe.name}: ${textToBraille(orderedRecipe.name.toLowerCase(), settings.brailleGrade)}.`,
    );
  }, [announce, settings.brailleGrade, snapshot.playerX, snapshot.playerZ]);

  const handleAskDenverRef = useRef(handleAskDenver);
  handleAskDenverRef.current = handleAskDenver;

  const IVAN_TIPS = [
    'Ivan purrs softly from the sunny porch steps: "Remember Grade 2 contractions like THE and AND save space on a Braille display!"',
    'Ivan blinks his warm amber eyes and stretches: "Denver loves guiding you to the market stall when wildlife friends walk up the path."',
    'Ivan taps your paw gently: "Try crafting at the Art Easel, Camp Stove, or Sewing Table — each one has a cozy hands-on step!"',
    'Ivan curls his striped tail and purrs: "Press B anytime to open the Grade 1 and Grade 2 Braille Notebook together."',
  ];
  const ivanTipIdxRef = useRef(0);

  const handlePetIvan = useCallback(() => {
    engineRef.current?.petIvan();
    const tip = IVAN_TIPS[ivanTipIdxRef.current % IVAN_TIPS.length];
    ivanTipIdxRef.current += 1;
    announce(tip);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [announce]);

  const handlePetIvanRef = useRef(handlePetIvan);
  handlePetIvanRef.current = handlePetIvan;

  // Mount isolated WebGL canvas once
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const audio = new AsmrAudioEngine();
    audioRef.current = audio;

    const engine = new GameEngine(mount, audio, {
      onSnapshot: (snap) => setSnapshot(snap),
      onStationClick: (stId) => {
        setOpenStationId(stId);
        const st = STATIONS.find((s) => s.id === stId);
        if (st) announce(`Arrived at ${st.name}. ${st.description}`);
      },
      onDenverClick: () => handleAskDenverRef.current(),
      onIvanClick: () => handlePetIvanRef.current(),
    });
    engineRef.current = engine;

    // Initial world sync
    engine.setUpgrades(progressRef.current.upgrades);
    engine.setCustomerSpecies(progressRef.current.activeOrder.species);

    return () => {
      engine.dispose();
      audio.dispose();
      engineRef.current = null;
      audioRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep engine synced with React phase, modals, upgrades, and customer
  useEffect(() => {
    engineRef.current?.setPhase(phase);
  }, [phase]);

  useEffect(() => {
    engineRef.current?.setModalOpen(
      Boolean(openStationId || activeCraftRecipe || slateState || settingsOpen),
    );
  }, [openStationId, activeCraftRecipe, slateState, settingsOpen]);

  useEffect(() => {
    engineRef.current?.setUpgrades(progress.upgrades);
    engineRef.current?.setCustomerSpecies(progress.activeOrder.species);
  }, [progress.upgrades, progress.activeOrder.species]);

  const handleStart = useCallback(
    (accessibleStart = false) => {
      audioRef.current?.unlock();
      audioRef.current?.playDenverHint(0);
      setPhase('playing');
      if (accessibleStart) {
        setBrailleLineOpen(true);
        setSettings((s) => ({ ...s, displayStreamMode: 'dots' }));
        setAnnouncement(
          `Braille Display Mode ready. You are in the Winchester yard with Denver. Press 1 to 7 to visit stations, D to ask Denver, or B for the Grade 1 and Grade 2 Braille Notebook. Current order: ${progressRef.current.activeOrder.customerName} wants ${RECIPES.find((r) => r.id === progressRef.current.activeOrder.recipeId)?.name}.`,
        );
      } else {
        announce(
          'Welcome to the Winchester backyard! Tap anywhere, use WASD, or press 1 through 7 to visit stations.',
        );
      }
    },
    [announce],
  );

  // Global gameplay keyboard shortcuts (accessible + fast!)
  useEffect(() => {
    if (phase !== 'playing') return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (openStationId || activeCraftRecipe || slateState || settingsOpen) return;

      const lower = e.key.toLowerCase();
      // 1-7 direct jump & open station
      const st = STATIONS.find((s) => s.hotkey === e.key);
      if (st) {
        e.preventDefault();
        audioRef.current?.unlock();
        engineRef.current?.walkToStation(st.id, true);
        announce(`Walking to ${st.name}.`);
        return;
      }
      if (lower === 'd' || lower === 'h') {
        e.preventDefault();
        handleAskDenver();
        return;
      }
      if (lower === 'i') {
        e.preventDefault();
        handlePetIvan();
        return;
      }
      if (lower === 'b') {
        e.preventDefault();
        audioRef.current?.unlock();
        setSlateState({ mode: 'notebook' });
        announce('Opened Braille Practice Notebook.');
        return;
      }
      if (lower === 'm') {
        e.preventDefault();
        setSettings((prev) => ({ ...prev, muted: !prev.muted }));
        return;
      }
      if (lower === 'r') {
        e.preventDefault();
        setAnnouncement((prev) => prev + ' ');
        return;
      }
      if ((e.key === ' ' || e.key === 'Enter') && snapshot.nearestStationId) {
        if (document.activeElement?.tagName === 'BUTTON') return;
        e.preventDefault();
        setOpenStationId(snapshot.nearestStationId);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    activeCraftRecipe,
    announce,
    handleAskDenver,
    handlePetIvan,
    openStationId,
    phase,
    settingsOpen,
    slateState,
    snapshot.nearestStationId,
  ]);

  // Gameplay Actions
  const handleGather = useCallback(
    (resourceIds: ResourceId[]) => {
      const amount = resourceIds.length === 1 ? 2 : 1;
      const cat = RESOURCES[resourceIds[0]].category;
      audioRef.current?.playGather(cat);
      engineRef.current?.celebrateAction(
        cat === 'garden' ? 0x82c47a : cat === 'fabric' ? 0x7eb2db : 0xe3b14d,
      );
      setProgress((prev) => {
        const nextInv = { ...prev.inventory };
        for (const id of resourceIds) {
          nextInv[id] = (nextInv[id] ?? 0) + amount;
        }
        return { ...prev, inventory: nextInv };
      });
      const names = resourceIds.map((id) => `+${amount} ${RESOURCES[id].name}`).join(', ');
      announce(`Gathered ${names}.`);
    },
    [announce],
  );

  const handleCraft = useCallback(
    (recipe: RecipeDef) => {
      setOpenStationId(null);
      setActiveCraftRecipe(recipe);
      const hint =
        recipe.miniGame === 'mosaic'
          ? 'Place 4 mosaic pieces with keys 1 to 4 or Space.'
          : recipe.miniGame === 'chime'
            ? 'Tune 4 chimes from low to high with keys 1 to 4 or Space.'
            : recipe.miniGame === 'stir'
              ? 'Stir the kettle 4 times with Space.'
              : recipe.miniGame === 'bake'
                ? 'Complete 4 recipe steps in order with keys 1 to 4 or Space.'
                : recipe.miniGame === 'stitch'
                  ? 'Stitch 4 eyelets with keys 1 to 4 or Space.'
                  : 'Weave Over then Under 4 times with O, U, or Space.';
      announce(
        `Let's craft ${recipe.name}! ${hint} Then emboss its Braille tag.`,
      );
    },
    [announce],
  );

  const handleMiniGameComplete = useCallback(() => {
    const recipe = activeCraftRecipe;
    if (!recipe) return;
    audioRef.current?.playCraft(recipe.category);
    engineRef.current?.celebrateAction(0xf0b15a);
    setProgress((prev) => {
      const nextInv = { ...prev.inventory };
      for (const [resId, qty] of Object.entries(recipe.ingredients)) {
        nextInv[resId as ResourceId] = Math.max(0, (nextInv[resId as ResourceId] ?? 0) - (qty ?? 0));
      }
      return {
        ...prev,
        acorns: prev.acorns + 4, // Bonus for hands-on crafting!
        inventory: nextInv,
        crafted: {
          ...prev.crafted,
          [recipe.id]: (prev.crafted[recipe.id] ?? 0) + 1,
        },
      };
    });
    setActiveCraftRecipe(null);
    setSlateState({
      mode: 'stamp',
      entryId: recipe.brailleEntryId,
      word: recipe.brailleWord,
    });
    announce(
      `Finished crafting ${recipe.name} and earned 4 bonus acorns! Now emboss its Braille tag.`,
    );
  }, [activeCraftRecipe, announce]);

  const handleStampSuccess = useCallback((entryId: string) => {
    setProgress((prev) => {
      const already = prev.masteredBrailleIds.includes(entryId);
      return {
        ...prev,
        acorns: prev.acorns + (already ? 3 : 6),
        masteredBrailleIds: already
          ? prev.masteredBrailleIds
          : [...prev.masteredBrailleIds, entryId],
      };
    });
  }, []);

  const handleSell = useCallback(
    (recipe: RecipeDef) => {
      audioRef.current?.playSell();
      engineRef.current?.celebrateAction(0xffd166);
      const prev = progressRef.current;
      const isOrdered = prev.activeOrder.recipeId === recipe.id;
      const payout = recipe.sellPrice + (isOrdered ? prev.activeOrder.bonusAcorns : 0);
      const nextCount = Math.max(0, (prev.crafted[recipe.id] ?? 0) - 1);
      const nextOrders = isOrdered ? prev.ordersCompleted + 1 : prev.ordersCompleted;
      const nextOrder = isOrdered ? makeOrder(nextOrders) : prev.activeOrder;
      const nextRecipeName = RECIPES.find((r) => r.id === nextOrder.recipeId)?.name ?? '';
      const nextProgress: PlayerProgress = {
        ...prev,
        acorns: prev.acorns + payout,
        crafted: { ...prev.crafted, [recipe.id]: nextCount },
        ordersCompleted: nextOrders,
        activeOrder: nextOrder,
      };
      progressRef.current = nextProgress;
      setProgress(nextProgress);
      announce(
        isOrdered
          ? `Sold ${recipe.name} to ${prev.activeOrder.customerName} for ${payout} acorns! ${prev.activeOrder.thankYou} Next visitor: ${nextOrder.customerName} would like ${nextRecipeName}.`
          : `Sold ${recipe.name} for ${payout} acorns.`,
      );
    },
    [announce],
  );

  const handleBuyUpgrade = useCallback(
    (upgrade: PorchUpgradeDef) => {
      audioRef.current?.playBrailleEmbossSuccess();
      engineRef.current?.celebrateAction(0xffdf7a);
      setProgress((prev) => ({
        ...prev,
        acorns: Math.max(0, prev.acorns - upgrade.cost),
        upgrades: { ...prev.upgrades, [upgrade.id]: true },
      }));
      announce(`Added ${upgrade.name} to the Winchester porch!`);
    },
    [announce],
  );

  const cycleMood = () => {
    const order: LightingMood[] = ['golden', 'dusk', 'morning'];
    const idx = order.indexOf(settings.lightingMood);
    const next = order[(idx + 1) % order.length];
    setSettings((s) => ({ ...s, lightingMood: next }));
    announce(
      next === 'golden'
        ? 'Lighting set to Kentucky Golden Hour.'
        : next === 'dusk'
          ? 'Lighting set to Porchlight Dusk with fireflies.'
          : 'Lighting set to Morning Mist.',
    );
  };

  const orderedRecipe = RECIPES.find((r) => r.id === progress.activeOrder.recipeId)!;
  const nearestStation = snapshot.nearestStationId
    ? STATIONS.find((s) => s.id === snapshot.nearestStationId)
    : null;

  return (
    <div
      className={`relative w-screen h-screen overflow-hidden select-none ${
        settings.highContrast ? 'bg-black text-white' : 'bg-walnut-950 text-parchment-50'
      }`}
    >
      {/* Isolated WebGL Canvas Container — never re-rendered by HUD state */}
      <div ref={canvasMountRef} className="fixed inset-0 z-0" />

      {/* Screen-Reader & Refreshable Braille Display Live Region */}
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only-live"
      >
        {announcement}
      </div>

      {/* Title Screen over live 3D Winchester porch */}
      {phase === 'title' && (
        <TitleScreen
          onStart={handleStart}
          brailleGrade={settings.brailleGrade}
        />
      )}

      {/* Active Gameplay HUD (minimal perimeter, zero backdrop-blur!) */}
      {phase === 'playing' && (
        <>
          {/* Top-Left Compact Status Cluster (unboxed tabular-nums text) */}
          <header className="fixed top-3 left-3 sm:top-4 sm:left-4 z-20 pointer-events-none max-w-[72vw]">
            <div className="pointer-events-auto rounded-lg bg-walnut-900/92 border border-parchment-300/25 px-3.5 py-2 shadow-lg">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-sm">
                <span className="font-bold text-amber-warm tabular-nums">
                  {progress.acorns} acorns
                </span>
                <span aria-hidden="true" className="text-parchment-300/40">·</span>
                <span className="text-parchment-100 tabular-nums">
                  {progress.ordersCompleted} orders
                </span>
                <span aria-hidden="true" className="text-parchment-300/40">·</span>
                <span className="text-parchment-200 tabular-nums">
                  {progress.masteredBrailleIds.length} Braille tags
                </span>
              </div>
              <p className="text-xs text-parchment-200 mt-0.5 truncate">
                Visitor: <strong className="text-parchment-50">{progress.activeOrder.customerName}</strong> wants {orderedRecipe.name}{' '}
                <span className="braille-cell text-amber-warm ml-1">
                  {textToBraille(orderedRecipe.name.toLowerCase(), settings.brailleGrade)}
                </span>
              </p>
            </div>
          </header>

          {/* Top-Right Utility Controls */}
          <div className="fixed top-3 right-3 sm:top-4 sm:right-4 z-20 flex items-center gap-1.5 pointer-events-auto">
            <button
              type="button"
              onClick={handleAskDenver}
              aria-label="Ask Denver for guidance (key D)"
              title="Ask Denver (D)"
              className="min-h-[44px] min-w-[44px] px-3 rounded-lg bg-walnut-900/92 border border-parchment-300/25 text-amber-warm hover:bg-walnut-800 cursor-pointer flex items-center justify-center gap-1.5 text-xs font-bold"
            >
              <Dog className="w-4 h-4" />
              <span className="hidden sm:inline">Denver</span>
            </button>
            <button
              type="button"
              onClick={handlePetIvan}
              aria-label="Pet Ivan the tabby cat for a purr and tip (key I)"
              title="Pet Ivan (I)"
              className="min-h-[44px] min-w-[44px] px-3 rounded-lg bg-walnut-900/92 border border-parchment-300/25 text-parchment-100 hover:bg-walnut-800 cursor-pointer flex items-center justify-center gap-1.5 text-xs font-bold"
            >
              <Cat className="w-4 h-4 text-berry-plum" />
              <span className="hidden sm:inline">Ivan</span>
            </button>
            <button
              type="button"
              onClick={cycleMood}
              aria-label={`Change lighting mood, currently ${settings.lightingMood}`}
              title="Time of day"
              className="min-h-[44px] min-w-[44px] rounded-lg bg-walnut-900/92 border border-parchment-300/25 text-parchment-100 hover:bg-walnut-800 cursor-pointer flex items-center justify-center"
            >
              {settings.lightingMood === 'golden' ? (
                <Sunset className="w-4 h-4 text-amber-warm" />
              ) : settings.lightingMood === 'dusk' ? (
                <Sunrise className="w-4 h-4 text-chambray-sky" />
              ) : (
                <Sun className="w-4 h-4 text-parchment-50" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setSettings((s) => ({ ...s, muted: !s.muted }))}
              aria-label={settings.muted ? 'Unmute ASMR audio (key M)' : 'Mute ASMR audio (key M)'}
              aria-pressed={!settings.muted}
              className="min-h-[44px] min-w-[44px] rounded-lg bg-walnut-900/92 border border-parchment-300/25 text-parchment-100 hover:bg-walnut-800 cursor-pointer flex items-center justify-center"
            >
              {settings.muted ? <VolumeX className="w-4 h-4 text-parchment-300" /> : <Volume2 className="w-4 h-4 text-sage-leaf" />}
            </button>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label="Open accessibility and display settings"
              className="min-h-[44px] min-w-[44px] rounded-lg bg-walnut-900/92 border border-parchment-300/25 text-parchment-100 hover:bg-walnut-800 cursor-pointer flex items-center justify-center"
            >
              <Settings2 className="w-4 h-4" />
            </button>
          </div>

          {/* Optional Visible Braille Display Stream Banner (for Braille display users & learners) */}
          {brailleLineOpen && (
            <div className="fixed top-20 left-3 right-3 sm:left-4 sm:right-auto sm:max-w-xl z-20 rounded-lg bg-walnut-950/95 border border-amber-warm/50 px-4 py-2.5 text-sm text-parchment-50 flex items-start justify-between gap-3 pointer-events-auto">
              <p className="leading-snug braille-cell">{announcement}</p>
              <button
                type="button"
                onClick={() => setBrailleLineOpen(false)}
                aria-label="Hide Braille status line"
                className="text-parchment-300 hover:text-parchment-50 shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Contextual Nearby Station Prompt (Desktop/Keyboard) */}
          {nearestStation && !openStationId && !slateState && !settings.showTouchControls && (
            <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-20 pointer-events-auto">
              <button
                type="button"
                onClick={() => setOpenStationId(nearestStation.id)}
                className="min-h-[46px] px-5 py-2.5 rounded-lg bg-amber-glow text-walnut-950 font-bold text-sm shadow-lg hover:bg-amber-warm cursor-pointer inline-flex items-center gap-2 whitespace-nowrap"
              >
                <Hand className="w-4 h-4" />
                Open {nearestStation.shortLabel} (Space)
              </button>
            </div>
          )}

          {/* Intuitive Touch Controls (Mobile / Tablet or toggled on) */}
          {settings.showTouchControls && !openStationId && !slateState && !settingsOpen && (
            <VirtualJoystick
              onVectorChange={(x, y) => engineRef.current?.setJoystickVector(x, y)}
              onAction={() => {
                if (snapshot.nearestStationId) {
                  setOpenStationId(snapshot.nearestStationId);
                } else {
                  handleAskDenver();
                }
              }}
              actionLabel={
                nearestStation ? `Open ${nearestStation.name}` : 'Ask Denver for guidance'
              }
            />
          )}

          {/* Collapsible Unified Bottom Control Dock */}
          <nav
            aria-label="Winchester yard stations"
            className="fixed bottom-3 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center max-w-[96vw] pointer-events-none"
          >
            <button
              type="button"
              onClick={() => setDockCollapsed((c) => !c)}
              aria-expanded={!dockCollapsed}
              className="pointer-events-auto min-h-[28px] px-3 py-1 rounded-t-lg bg-walnut-900/92 border border-b-0 border-parchment-300/25 text-xs text-parchment-200 hover:text-parchment-50 inline-flex items-center gap-1 cursor-pointer"
            >
              {dockCollapsed ? (
                <>
                  <ChevronUp className="w-3.5 h-3.5" /> Show Yard Bar
                </>
              ) : (
                <>
                  <ChevronDown className="w-3.5 h-3.5" /> Hide Yard Bar
                </>
              )}
            </button>

            {!dockCollapsed && (
              <div className="pointer-events-auto flex items-center gap-1.5 overflow-x-auto max-w-[96vw] rounded-xl bg-walnut-900/94 border border-parchment-300/25 p-1.5 shadow-xl">
                {STATIONS.map((st) => {
                  const isNear = snapshot.nearestStationId === st.id;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => {
                        audioRef.current?.unlock();
                        engineRef.current?.walkToStation(st.id, true);
                        announce(`Heading to ${st.name}.`);
                      }}
                      className={`min-h-[44px] px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors border ${
                        isNear
                          ? 'bg-amber-glow border-parchment-50 text-walnut-950 font-bold'
                          : 'bg-walnut-950/80 border-parchment-300/15 text-parchment-100 hover:bg-walnut-800'
                      }`}
                    >
                      <span className="opacity-70 mr-1 tabular-nums">{st.hotkey}</span>
                      {st.shortLabel}
                    </button>
                  );
                })}
                <span aria-hidden="true" className="h-7 w-px bg-parchment-300/20 mx-0.5 shrink-0" />
                <button
                  type="button"
                  onClick={() => {
                    audioRef.current?.unlock();
                    setSlateState({ mode: 'notebook' });
                  }}
                  className="min-h-[44px] px-3.5 py-1.5 rounded-lg bg-walnut-800 border border-amber-warm/50 text-amber-warm text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer hover:bg-walnut-700 inline-flex items-center gap-1.5"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  Braille (B)
                </button>
              </div>
            )}
          </nav>
        </>
      )}

      {/* Station Interaction Drawer */}
      {openStationId && (
        <StationDrawer
          stationId={openStationId}
          progress={progress}
          brailleGrade={settings.brailleGrade}
          onGather={handleGather}
          onCraft={handleCraft}
          onSell={handleSell}
          onBuyUpgrade={handleBuyUpgrade}
          onClose={() => setOpenStationId(null)}
        />
      )}

      {/* Interactive Hands-On Crafting Mini-Game */}
      {activeCraftRecipe && audioRef.current && (
        <CraftingMiniGame
          recipe={activeCraftRecipe}
          audio={audioRef.current}
          onComplete={handleMiniGameComplete}
          onAnnounce={announce}
          onCancel={() => setActiveCraftRecipe(null)}
        />
      )}

      {/* Interactive 6-Dot Braille Slate & Practice Notebook */}
      {slateState && audioRef.current && (
        <BrailleSlateModal
          mode={slateState.mode}
          targetEntry={slateState.entryId ? getBrailleEntryById(slateState.entryId) : undefined}
          targetWord={slateState.word}
          brailleGrade={settings.brailleGrade}
          audio={audioRef.current}
          masteredIds={progress.masteredBrailleIds}
          onGradeChange={(g: BrailleGrade) => setSettings((s) => ({ ...s, brailleGrade: g }))}
          onStampSuccess={handleStampSuccess}
          onAnnounce={announce}
          onClose={() => setSlateState(null)}
        />
      )}

      {/* Accessibility, Braille Display & ASMR Settings Modal */}
      {settingsOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-walnut-950/80"
          role="dialog"
          aria-modal="true"
          aria-labelledby="settings-title"
        >
          <div className="w-full max-w-md rounded-xl bg-walnut-900 border border-parchment-300/30 p-6 text-parchment-50 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-parchment-300/20 pb-3">
              <h2 id="settings-title" className="font-display text-2xl font-bold">
                Accessibility &amp; Audio
              </h2>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                aria-label="Close settings"
                className="min-h-[44px] min-w-[44px] rounded-lg bg-walnut-800 border border-parchment-300/25 flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <p className="text-sm font-bold text-parchment-200 mb-2">Default Braille Grade</p>
              <div className="grid grid-cols-2 gap-2">
                {([1, 2] as const).map((g) => (
                  <button
                    key={g}
                    type="button"
                    aria-pressed={settings.brailleGrade === g}
                    onClick={() => setSettings((s) => ({ ...s, brailleGrade: g }))}
                    className={`min-h-[44px] px-3 rounded-lg text-sm font-medium cursor-pointer border ${
                      settings.brailleGrade === g
                        ? 'bg-amber-glow text-walnut-950 border-parchment-50 font-bold'
                        : 'bg-walnut-950 text-parchment-100 border-parchment-300/20'
                    }`}
                  >
                    Grade {g} {g === 1 ? '(Uncontracted)' : '(Contracted)'}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-sm font-bold text-parchment-200 mb-2">
                Refreshable Braille Display Stream
              </p>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    ['english', 'English'],
                    ['unicode', 'Braille Cells'],
                    ['dots', 'Both'],
                  ] as Array<[DisplayStreamMode, string]>
                ).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    aria-pressed={settings.displayStreamMode === mode}
                    onClick={() => setSettings((s) => ({ ...s, displayStreamMode: mode }))}
                    className={`min-h-[44px] px-2 rounded-lg text-xs font-medium cursor-pointer border ${
                      settings.displayStreamMode === mode
                        ? 'bg-amber-glow text-walnut-950 border-parchment-50 font-bold'
                        : 'bg-walnut-950 text-parchment-100 border-parchment-300/20'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2.5 text-sm">
              <label className="flex items-center justify-between gap-3 cursor-pointer min-h-[44px]">
                <span>Show live Braille status banner</span>
                <input
                  type="checkbox"
                  checked={brailleLineOpen}
                  onChange={(e) => setBrailleLineOpen(e.target.checked)}
                  className="w-5 h-5 accent-amber-glow"
                />
              </label>
              <label className="flex items-center justify-between gap-3 cursor-pointer min-h-[44px]">
                <span>Relaxing crickets &amp; breeze ambience</span>
                <input
                  type="checkbox"
                  checked={settings.ambientEnabled}
                  onChange={(e) => setSettings((s) => ({ ...s, ambientEnabled: e.target.checked }))}
                  className="w-5 h-5 accent-amber-glow"
                />
              </label>
              <label className="flex items-center justify-between gap-3 cursor-pointer min-h-[44px]">
                <span className="inline-flex items-center gap-1.5">
                  <Smartphone className="w-4 h-4 text-parchment-300" />
                  On-screen touch joystick &amp; Act button
                </span>
                <input
                  type="checkbox"
                  checked={settings.showTouchControls}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, showTouchControls: e.target.checked }))
                  }
                  className="w-5 h-5 accent-amber-glow"
                />
              </label>
              <label className="flex items-center justify-between gap-3 cursor-pointer min-h-[44px]">
                <span>Extra high contrast surfaces</span>
                <input
                  type="checkbox"
                  checked={settings.highContrast}
                  onChange={(e) => setSettings((s) => ({ ...s, highContrast: e.target.checked }))}
                  className="w-5 h-5 accent-amber-glow"
                />
              </label>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
