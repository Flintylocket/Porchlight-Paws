import { useEffect } from 'react';
import { X, Sparkles, Check, ShoppingBag } from 'lucide-react';
import { textToBraille, type BrailleGrade } from '../game/braille';
import {
  PORCH_UPGRADES,
  RECIPES,
  RESOURCES,
  STATIONS,
  type PlayerProgress,
  type PorchUpgradeDef,
  type RecipeDef,
  type ResourceId,
  type StationId,
} from '../game/types';

interface StationDrawerProps {
  stationId: StationId;
  progress: PlayerProgress;
  brailleGrade: BrailleGrade;
  onGather: (resourceIds: ResourceId[]) => void;
  onCraft: (recipe: RecipeDef) => void;
  onSell: (recipe: RecipeDef) => void;
  onBuyUpgrade: (upgrade: PorchUpgradeDef) => void;
  onClose: () => void;
}

export function StationDrawer({
  stationId,
  progress,
  brailleGrade,
  onGather,
  onCraft,
  onSell,
  onBuyUpgrade,
  onClose,
}: StationDrawerProps) {
  const station = STATIONS.find((s) => s.id === stationId)!;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const canCraft = (r: RecipeDef) =>
    Object.entries(r.ingredients).every(
      ([resId, need]) => (progress.inventory[resId as ResourceId] ?? 0) >= (need ?? 0),
    );

  const renderGather = (cat: 'trash' | 'garden' | 'fabric') => {
    const items = Object.values(RESOURCES).filter((r) => r.category === cat);
    const label =
      cat === 'trash'
        ? 'Rummage Rescued Supplies'
        : cat === 'garden'
          ? 'Harvest Fresh Ingredients'
          : 'Collect Line Fabrics';
    return (
      <div className="space-y-4">
        <p className="text-sm text-parchment-200 leading-relaxed">{station.description}</p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onGather([item.id])}
              className="min-h-[82px] p-4 rounded-xl bg-walnut-950 border border-parchment-300/25 hover:border-amber-warm text-left transition-colors cursor-pointer flex flex-col justify-between"
            >
              <div>
                <div className="font-bold text-parchment-50 text-sm">{item.name}</div>
                <div className="braille-cell text-base text-amber-warm mt-0.5">
                  {textToBraille(item.name.toLowerCase(), brailleGrade)}
                </div>
              </div>
              <div className="text-xs text-parchment-300 mt-2 tabular-nums">
                In basket: {progress.inventory[item.id] ?? 0} · +2
              </div>
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => onGather(items.map((i) => i.id))}
          className="w-full min-h-[48px] px-5 py-3 rounded-lg bg-amber-glow text-walnut-950 font-bold text-sm hover:bg-amber-warm transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
        >
          <Sparkles className="w-4 h-4" />
          {label} (Grab All +1)
        </button>
      </div>
    );
  };

  const renderCraft = (cat: 'art' | 'food' | 'clothing') => {
    const recipes = RECIPES.filter((r) => r.category === cat);
    return (
      <div className="space-y-3">
        <p className="text-sm text-parchment-200">{station.description}</p>
        <div className="space-y-3">
          {recipes.map((recipe) => {
            const affordable = canCraft(recipe);
            const isOrdered = progress.activeOrder.recipeId === recipe.id;
            const owned = progress.crafted[recipe.id] ?? 0;
            return (
              <div
                key={recipe.id}
                className={`rounded-xl p-4 border ${
                  isOrdered
                    ? 'bg-amber-glow/10 border-amber-warm/60'
                    : 'bg-walnut-950 border-parchment-300/20'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline gap-2">
                      <h3 className="font-bold text-base text-parchment-50">{recipe.name}</h3>
                      {isOrdered && (
                        <span className="text-xs text-amber-warm font-bold">
                          Requested by {progress.activeOrder.customerName}
                        </span>
                      )}
                    </div>
                    <p className="braille-cell text-lg text-amber-warm mt-0.5">
                      {textToBraille(recipe.name.toLowerCase(), brailleGrade)}
                    </p>
                    <p className="text-xs text-parchment-200 mt-1">{recipe.description}</p>
                    <p className="text-xs text-parchment-300 mt-2 tabular-nums">
                      Needs:{' '}
                      {Object.entries(recipe.ingredients)
                        .map(([resId, qty]) => {
                          const def = RESOURCES[resId as ResourceId];
                          const have = progress.inventory[resId as ResourceId] ?? 0;
                          return `${def.name} ${have}/${qty}`;
                        })
                        .join(' · ')}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1.5 shrink-0">
                    <span className="text-xs text-parchment-300 tabular-nums">
                      {recipe.sellPrice} acorns · Owned {owned}
                    </span>
                    <span className="text-[11px] text-parchment-200/80">
                      Game:{' '}
                      {recipe.miniGame === 'mosaic'
                        ? 'Mosaic'
                        : recipe.miniGame === 'chime'
                          ? 'Chime Tune'
                          : recipe.miniGame === 'stir'
                            ? 'Kettle Stir'
                            : recipe.miniGame === 'bake'
                              ? 'Recipe Bake'
                              : recipe.miniGame === 'stitch'
                                ? 'Quilt Stitch'
                                : 'Loom Weave'}
                    </span>
                    <button
                      type="button"
                      disabled={!affordable}
                      onClick={() => onCraft(recipe)}
                      className={`min-h-[44px] px-4 py-2 rounded-lg text-sm font-bold transition-colors whitespace-nowrap ${
                        affordable
                          ? 'bg-amber-glow text-walnut-950 hover:bg-amber-warm cursor-pointer'
                          : 'bg-walnut-800 text-parchment-300/50 border border-parchment-300/15 cursor-not-allowed'
                      }`}
                    >
                      Craft &amp; Stamp Tag
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const renderMarket = () => {
    const order = progress.activeOrder;
    const orderedRecipe = RECIPES.find((r) => r.id === order.recipeId)!;
    const hasOrdered = (progress.crafted[orderedRecipe.id] ?? 0) > 0;
    const otherCrafted = RECIPES.filter(
      (r) => (progress.crafted[r.id] ?? 0) > 0 && r.id !== orderedRecipe.id,
    );

    return (
      <div className="space-y-5">
        {/* Active Wildlife Order */}
        <div className="rounded-xl bg-walnut-950 border border-amber-warm/50 p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs text-amber-warm font-bold">Visiting Customer</p>
              <h3 className="font-display text-xl font-bold text-parchment-50 mt-0.5">
                {order.customerName}
              </h3>
              <p className="text-sm text-parchment-200 mt-1 italic">“{order.greeting}”</p>
              <p className="text-sm text-parchment-100 mt-2">
                Wants: <strong>{orderedRecipe.name}</strong>{' '}
                <span className="braille-cell text-amber-warm ml-1">
                  {textToBraille(orderedRecipe.name.toLowerCase(), brailleGrade)}
                </span>
              </p>
              <p className="text-xs text-parchment-300 mt-1 tabular-nums">
                Reward: {orderedRecipe.sellPrice + order.bonusAcorns} acorns ({orderedRecipe.sellPrice} + {order.bonusAcorns} bonus)
              </p>
            </div>
            <button
              type="button"
              disabled={!hasOrdered}
              onClick={() => onSell(orderedRecipe)}
              className={`min-h-[48px] px-5 py-2.5 rounded-lg text-sm font-bold inline-flex items-center gap-2 shrink-0 ${
                hasOrdered
                  ? 'bg-amber-glow text-walnut-950 hover:bg-amber-warm cursor-pointer'
                  : 'bg-walnut-800 text-parchment-300/60 border border-parchment-300/15 cursor-not-allowed'
              }`}
            >
              <ShoppingBag className="w-4 h-4" />
              {hasOrdered ? 'Deliver Order' : 'Craft Item First'}
            </button>
          </div>
        </div>

        {/* Sell any other crafted goods */}
        {otherCrafted.length > 0 && (
          <div>
            <h4 className="text-sm font-bold text-parchment-200 mb-2">Sell Extra Crafted Goods</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {otherCrafted.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => onSell(r)}
                  className="min-h-[48px] px-4 py-2.5 rounded-lg bg-walnut-950 border border-parchment-300/20 hover:border-amber-warm text-left flex items-center justify-between gap-2 cursor-pointer"
                >
                  <span className="text-sm text-parchment-50">
                    {r.name} <span className="text-parchment-300 tabular-nums">×{progress.crafted[r.id]}</span>
                  </span>
                  <span className="text-xs text-amber-warm font-bold tabular-nums">
                    +{r.sellPrice} acorns
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Winchester Porch Upgrades */}
        <div className="border-t border-parchment-300/20 pt-4">
          <h4 className="text-sm font-bold text-parchment-200 mb-2.5">
            Restore the Winchester Porch ({progress.acorns} acorns)
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {PORCH_UPGRADES.map((up) => {
              const owned = progress.upgrades[up.id];
              const canBuy = !owned && progress.acorns >= up.cost;
              return (
                <button
                  key={up.id}
                  type="button"
                  disabled={!canBuy}
                  onClick={() => onBuyUpgrade(up)}
                  className={`min-h-[60px] p-3 rounded-lg border text-left transition-colors ${
                    owned
                      ? 'bg-sage-leaf/20 border-sage-leaf/50 text-parchment-50 cursor-default'
                      : canBuy
                        ? 'bg-walnut-950 border-amber-warm/60 hover:bg-walnut-800 text-parchment-50 cursor-pointer'
                        : 'bg-walnut-950/60 border-parchment-300/15 text-parchment-300/60 cursor-not-allowed'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold">{up.name}</span>
                    <span className="text-xs tabular-nums inline-flex items-center gap-1">
                      {owned ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-sage-leaf" /> Placed
                        </>
                      ) : (
                        `${up.cost} acorns`
                      )}
                    </span>
                  </div>
                  <p className="text-xs opacity-80 mt-0.5">{up.description}</p>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-end sm:items-center justify-center p-3 sm:p-6 bg-walnut-950/65"
      role="dialog"
      aria-modal="true"
      aria-labelledby="station-drawer-title"
    >
      <div className="w-full max-w-2xl max-h-[86vh] overflow-y-auto rounded-xl bg-walnut-900 border border-parchment-300/30 text-parchment-50 p-5 sm:p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-parchment-300/20 pb-3.5 mb-4">
          <div>
            <p className="text-xs text-amber-warm">
              Key {station.hotkey} · {station.brailleCue}
            </p>
            <h2 id="station-drawer-title" className="font-display text-2xl font-bold mt-0.5">
              {station.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={`Close ${station.name}`}
            className="min-h-[44px] min-w-[44px] rounded-lg bg-walnut-800 border border-parchment-300/25 flex items-center justify-center text-parchment-100 hover:bg-walnut-700 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {stationId === 'trash' && renderGather('trash')}
        {stationId === 'garden' && renderGather('garden')}
        {stationId === 'clothesline' && renderGather('fabric')}
        {stationId === 'art' && renderCraft('art')}
        {stationId === 'stove' && renderCraft('food')}
        {stationId === 'sewing' && renderCraft('clothing')}
        {stationId === 'market' && renderMarket()}
      </div>
    </div>
  );
}
