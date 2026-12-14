import React, { useEffect, useMemo, useRef, useState } from "react";
import { PokemonSpritePreview } from "../components/PokemonSpritePreview";
import { TopBar } from "../components/TopBar";
import { ABILITIES } from "../data/abilities";
import {
  COIN_PACKAGES,
  COSMETIC_BY_ID,
  COSMETIC_CATALOG,
  COSMETIC_CATEGORIES,
  CosmeticCategory,
  CosmeticItem,
} from "../data/economy";
import { getPokemonById, POKEMON_ROSTER, Pokemon } from "../data/pokemon";
import { RARITIES, RarityId } from "../data/rarity";
import { soundManager } from "../game/audio/SoundManager";
import { useGameStore } from "../state/GameStore";
import { animateCardsStagger, animatePulse, animateScreenEnter } from "../utils/animations";

interface ShopScreenProps {
  onBack: () => void;
  onOpenAuth?: () => void;
}

const RARITY_ORDER: Record<RarityId, number> = {
  common: 1,
  rare: 2,
  epic: 3,
  legendary: 4,
};

export const ShopScreen: React.FC<ShopScreenProps> = ({ onBack, onOpenAuth }) => {
  const {
    state,
    authUser,
    buyPokemon,
    buyAccessory,
    equipAccessory,
    unequipAccessory,
    grantTestCoinPackage,
  } = useGameStore();
  const [shopTab, setShopTab] = useState<"pokemon" | "cosmetics" | "coins">("pokemon");
  const [confirmPokemon, setConfirmPokemon] = useState<Pokemon | null>(null);
  const [confirmCosmetic, setConfirmCosmetic] = useState<CosmeticItem | null>(null);
  const [purchasedId, setPurchasedId] = useState<string | null>(null);
  const [storeNotice, setStoreNotice] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState("");
  const [rarityFilter, setRarityFilter] = useState<"all" | RarityId>("all");
  const [ownedFilter, setOwnedFilter] = useState<"all" | "owned" | "available" | "new">("all");
  const [categoryFilter, setCategoryFilter] = useState<CosmeticCategory | "all">("all");
  const [sortBy, setSortBy] = useState<"price_asc" | "price_desc" | "rarity">("price_asc");
  const [currency, setCurrency] = useState<"INR" | "USD">("INR");

  const rootRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    const c1 = animateScreenEnter(rootRef.current);
    const c2 = animateCardsStagger(rootRef.current, ".shop-card");
    return () => {
      c1?.revert();
      c2?.revert();
    };
  }, [shopTab]);

  const selectedPokemon = getPokemonById(state.selectedPokemonId);
  const equippedIds = Object.values(state.economy.equippedAccessories);

  const filteredPokemon = useMemo(() => {
    const q = search.trim().toLowerCase();
    return POKEMON_ROSTER.filter((p) => {
      if (q && !p.name.toLowerCase().includes(q) && !p.type.includes(q)) return false;
      if (rarityFilter !== "all" && p.rarity !== rarityFilter) return false;
      const owned = state.ownedPokemonIds.includes(p.id);
      if (ownedFilter === "owned" && !owned) return false;
      if (ownedFilter === "available" && owned) return false;
      return true;
    }).sort((a, b) =>
      sortBy === "price_asc"
        ? a.unlockCost - b.unlockCost
        : sortBy === "price_desc"
          ? b.unlockCost - a.unlockCost
          : RARITY_ORDER[b.rarity] - RARITY_ORDER[a.rarity]
    );
  }, [search, rarityFilter, ownedFilter, sortBy, state.ownedPokemonIds]);

  const filteredCosmetics = useMemo(() => {
    const q = search.trim().toLowerCase();
    return COSMETIC_CATALOG.filter((c) => {
      if (c.exclusiveToPass && !state.economy.ownedAccessories.includes(c.id)) return false;
      if (categoryFilter !== "all" && c.category !== categoryFilter) return false;
      if (rarityFilter !== "all" && c.rarity !== rarityFilter) return false;
      const owned = state.economy.ownedAccessories.includes(c.id);
      if (ownedFilter === "owned" && !owned) return false;
      if (ownedFilter === "available" && owned) return false;
      if (ownedFilter === "new" && !c.isNew) return false;
      if (q && !c.name.toLowerCase().includes(q) && !c.description.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    }).sort((a, b) =>
      sortBy === "price_asc"
        ? a.price - b.price
        : sortBy === "price_desc"
          ? b.price - a.price
          : RARITY_ORDER[b.rarity] - RARITY_ORDER[a.rarity]
    );
  }, [
    search,
    rarityFilter,
    ownedFilter,
    categoryFilter,
    sortBy,
    state.economy.ownedAccessories,
  ]);

  const handleConfirmBuyPokemon = () => {
    if (!confirmPokemon) return;
    if (buyPokemon(confirmPokemon.id)) {
      soundManager.playStarterConfirm();
      setPurchasedId(confirmPokemon.id);
      animatePulse(cardRefs.current[confirmPokemon.id] ?? null);
    }
    setConfirmPokemon(null);
  };

  const handleConfirmBuyCosmetic = () => {
    if (!confirmCosmetic) return;
    buyAccessory(confirmCosmetic.id);
    soundManager.playStarterConfirm();
    setPurchasedId(confirmCosmetic.id);
    setConfirmCosmetic(null);
  };

  return (
    <div ref={rootRef} className="screen-shell">
      <TopBar title="Poké Shop" onBack={onBack} onOpenAuth={onOpenAuth} />
      <div className="screen-body">
        {/* Top Shop Tabs */}
        <div className="tab-pill-row" role="tablist" aria-label="Shop Sections">
          <button
            type="button"
            role="tab"
            aria-selected={shopTab === "pokemon"}
            className={`region-tab-chip${shopTab === "pokemon" ? " active" : ""}`}
            onClick={() => setShopTab("pokemon")}
          >
            ⚡ Pokémon ({POKEMON_ROSTER.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={shopTab === "cosmetics"}
            className={`region-tab-chip${shopTab === "cosmetics" ? " active" : ""}`}
            onClick={() => setShopTab("cosmetics")}
          >
            🧢 Cosmetics &amp; Accessories
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={shopTab === "coins"}
            className={`region-tab-chip${shopTab === "coins" ? " active" : ""}`}
            onClick={() => setShopTab("coins")}
          >
            🪙 PokéCoin Store
          </button>
        </div>

        {/* Search & Filter Row */}
        {shopTab !== "coins" && (
          <div className="shop-controls">
            <input
              type="search"
              className="shop-search"
              placeholder={
                shopTab === "pokemon" ? "Search Pokémon..." : "Search accessories & trails..."
              }
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select
              aria-label="Filter by rarity"
              className="shop-select"
              value={rarityFilter}
              onChange={(e) => setRarityFilter(e.target.value as "all" | RarityId)}
            >
              <option value="all">All Rarities</option>
              <option value="common">Common</option>
              <option value="rare">Rare</option>
              <option value="epic">Epic</option>
              <option value="legendary">Legendary</option>
            </select>
            <select
              aria-label="Filter by ownership"
              className="shop-select"
              value={ownedFilter}
              onChange={(e) =>
                setOwnedFilter(e.target.value as "all" | "owned" | "available" | "new")
              }
            >
              <option value="all">All</option>
              <option value="available">Available</option>
              <option value="owned">Owned</option>
              {shopTab === "cosmetics" && <option value="new">New Arrivals</option>}
            </select>
            <select
              aria-label="Sort items"
              className="shop-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as "price_asc" | "price_desc" | "rarity")}
            >
              <option value="price_asc">Price: Low → High</option>
              <option value="price_desc">Price: High → Low</option>
              <option value="rarity">Rarity</option>
            </select>
          </div>
        )}

        {/* TAB 1: Pokémon */}
        {shopTab === "pokemon" && (
          <div className="shop-grid">
            {filteredPokemon.map((p) => {
              const owned = state.ownedPokemonIds.includes(p.id);
              const canAfford = state.coins >= p.unlockCost;
              const rarity = RARITIES[p.rarity];
              const ability = ABILITIES[p.abilityId];

              return (
                <div
                  key={p.id}
                  ref={(el) => {
                    cardRefs.current[p.id] = el;
                  }}
                  className={`shop-card${purchasedId === p.id ? " purchased-flash" : ""}`}
                  style={{ borderColor: rarity.colorHex }}
                >
                  <div className="shop-card-head">
                    <span className="rarity-badge" style={{ backgroundColor: rarity.colorHex }}>
                      {rarity.label}
                    </span>
                    <span className="shop-ability-icon" title={ability.name}>
                      {ability.icon}
                    </span>
                  </div>

                  <PokemonSpritePreview pokemon={p} locked={!owned} size={56} />
                  <div className="shop-name">{p.name}</div>

                  {owned ? (
                    <span className="owned-pill">Owned</span>
                  ) : (
                    <button
                      type="button"
                      className="buy-btn"
                      disabled={!canAfford}
                      onClick={() => setConfirmPokemon(p)}
                    >
                      Buy {p.unlockCost} 🪙
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* TAB 2: Cosmetics & Accessories */}
        {shopTab === "cosmetics" && (
          <>
            <div className="cosmetic-preview-banner">
              <div className="cosmetic-preview-stage">
                <PokemonSpritePreview pokemon={selectedPokemon} size={64} />
                {equippedIds.map((id) => {
                  const item = COSMETIC_BY_ID[id];
                  return item ? (
                    <span key={id} className="equipped-float-icon" title={item.name}>
                      {item.icon}
                    </span>
                  ) : null;
                })}
              </div>
              <div className="cosmetic-preview-info">
                <strong>Partner Preview: {selectedPokemon.name}</strong>
                <span>
                  {equippedIds.length > 0
                    ? `Equipped: ${equippedIds
                        .map((id) => COSMETIC_BY_ID[id]?.name ?? id)
                        .join(", ")}`
                    : "No accessories equipped yet — cosmetic only, no unfair advantage!"}
                </span>
              </div>
            </div>

            <div className="select-region-tabs" role="tablist" aria-label="Cosmetic Categories">
              {COSMETIC_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={categoryFilter === cat.id}
                  className={`region-tab-chip${categoryFilter === cat.id ? " active" : ""}`}
                  onClick={() => setCategoryFilter(cat.id)}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <div className="shop-grid">
              {filteredCosmetics.map((item) => {
                const owned = state.economy.ownedAccessories.includes(item.id);
                const equipped = state.economy.equippedAccessories[item.slot] === item.id;
                const canAfford = state.coins >= item.price;
                const rarity = RARITIES[item.rarity];

                return (
                  <div
                    key={item.id}
                    className={`shop-card cosmetic-card${purchasedId === item.id ? " purchased-flash" : ""}`}
                    style={{ borderColor: rarity.colorHex }}
                  >
                    <div className="shop-card-head">
                      <span className="rarity-badge" style={{ backgroundColor: rarity.colorHex }}>
                        {rarity.label}
                      </span>
                      {item.isNew && <span className="new-tag">NEW</span>}
                    </div>
                    <div className="cosmetic-icon-badge" style={{ borderColor: item.accentColor }}>
                      <span aria-hidden="true">{item.icon}</span>
                    </div>
                    <div className="shop-name">{item.name}</div>
                    <p className="cosmetic-desc">{item.description}</p>

                    {owned ? (
                      <button
                        type="button"
                        className={equipped ? "secondary-cta" : "primary-cta"}
                        onClick={() =>
                          equipped ? unequipAccessory(item.slot) : equipAccessory(item.id)
                        }
                      >
                        {equipped ? "Unequip" : "Equip"}
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="buy-btn"
                        disabled={!canAfford}
                        onClick={() => setConfirmCosmetic(item)}
                      >
                        Buy {item.price} 🪙
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* TAB 3: PokéCoin Store (Test Mode) */}
        {shopTab === "coins" && (
          <div className="coin-store-section">
            <div className="store-banner">
              <div>
                <strong>PokéCoin Store (Test Mode)</strong>
                <p>
                  Production payments require server-side order creation &amp; webhook verification
                  (Razorpay / Stripe). See <code>docs/ECONOMY_AND_PAYMENTS.md</code> for setup.
                </p>
              </div>
              <button
                type="button"
                className="region-tab-chip active"
                onClick={() => setCurrency((c) => (c === "INR" ? "USD" : "INR"))}
              >
                {currency}
              </button>
            </div>

            {!authUser && (
              <div className="streak-broken-banner">
                Real-money purchases require an authenticated account. Guest mode can preview
                packages below; sign in to link purchases to your account.
                {onOpenAuth && (
                  <button type="button" className="mini-buy-btn" onClick={onOpenAuth}>
                    Sign In
                  </button>
                )}
              </div>
            )}

            {storeNotice && (
              <div className="display-notice" role="status">
                {storeNotice}
              </div>
            )}

            <div className="shop-grid coin-pkg-grid">
              {COIN_PACKAGES.map((pkg) => (
                <div
                  key={pkg.id}
                  className={`shop-card coin-pkg-card${pkg.highlight ? " highlighted" : ""}`}
                >
                  {pkg.bonusLabel && <span className="pkg-bonus-badge">{pkg.bonusLabel}</span>}
                  <div className="coin-pkg-icon">🪙</div>
                  <div className="shop-name">{pkg.name}</div>
                  <div className="coin-pkg-amount">{pkg.coins.toLocaleString()} PokéCoins</div>
                  <div className="coin-pkg-price">
                    {currency === "INR" ? `₹${pkg.priceInr}` : `$${pkg.priceUsd.toFixed(2)}`}
                  </div>
                  <button
                    type="button"
                    className="primary-cta"
                    disabled={!authUser}
                    onClick={() => {
                      const orderId = `test_ord_${pkg.id}_${Date.now()}`;
                      grantTestCoinPackage(orderId, pkg.id);
                      soundManager.playStarterConfirm();
                      setStoreNotice(
                        `Test mode: credited ${pkg.coins.toLocaleString()} PokéCoins (Order ${orderId}).`
                      );
                    }}
                  >
                    {authUser ? "Test Purchase" : "Sign In Required"}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {confirmPokemon && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Confirm purchase">
          <div className="modal-card">
            <h3>Unlock {confirmPokemon.name}?</h3>
            <p>
              Spend <strong>{confirmPokemon.unlockCost} 🪙</strong> to unlock {confirmPokemon.name}?
            </p>
            <div className="modal-actions">
              <button
                type="button"
                className="secondary-cta"
                onClick={() => setConfirmPokemon(null)}
              >
                Cancel
              </button>
              <button type="button" className="primary-cta" onClick={handleConfirmBuyPokemon}>
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}

      {confirmCosmetic && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Confirm accessory purchase">
          <div className="modal-card">
            <h3>Buy {confirmCosmetic.name}?</h3>
            <p>
              Spend <strong>{confirmCosmetic.price} 🪙</strong> to unlock{" "}
              {confirmCosmetic.name}?
            </p>
            <div className="modal-actions">
              <button
                type="button"
                className="secondary-cta"
                onClick={() => setConfirmCosmetic(null)}
              >
                Cancel
              </button>
              <button type="button" className="primary-cta" onClick={handleConfirmBuyCosmetic}>
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
