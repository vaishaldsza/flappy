import React, { useEffect, useMemo, useRef, useState } from "react";
import { TopBar } from "../components/TopBar";
import { ABILITIES } from "../data/abilities";
import { POKEDEX_ENTRIES } from "../data/pokedex";
import { getPokemonById } from "../data/pokemon";
import {
  DEFAULT_POKEDEX_FILTERS,
  ELEMENT_TYPE_COLORS,
  filterPokedexEntries,
  FLIGHT_CLASS_LABELS,
  isEntryUnlocked,
  PokedexEntry,
  PokedexFilters,
} from "../data/pokemonCategories";
import { RARITIES, RarityId } from "../data/rarity";
import { REGIONS, REGIONS_BY_ID, RegionId } from "../data/regions";
import { canEvolvePokemon, useGameStore } from "../state/GameStore";
import { animatePulse, animateScreenEnter } from "../utils/animations";

interface PokedexScreenProps {
  onBack: () => void;
}

const PokedexArtwork: React.FC<{
  entry: PokedexEntry;
  unlocked: boolean;
  size: number;
}> = ({ entry, unlocked, size }) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [entry.nationalId]);

  if (imgFailed) {
    return (
      <div
        className={`dex-art-fallback${!unlocked && entry.playableId ? " is-locked" : ""}`}
        style={{
          width: size,
          height: size,
          backgroundColor: ELEMENT_TYPE_COLORS[entry.primaryType],
        }}
        aria-label={entry.name}
      >
        <span>#{entry.nationalId}</span>
      </div>
    );
  }

  return (
    <img
      src={entry.artworkUrl}
      alt={entry.name}
      loading="lazy"
      width={size}
      height={size}
      className={`dex-artwork${!unlocked && entry.playableId ? " is-locked" : ""}`}
      onError={() => setImgFailed(true)}
    />
  );
};

export const PokedexScreen: React.FC<PokedexScreenProps> = ({ onBack }) => {
  const { state, evolvePokemon } = useGameStore();
  const [filters, setFilters] = useState<PokedexFilters>(DEFAULT_POKEDEX_FILTERS);
  const [modalEntry, setModalEntry] = useState<PokedexEntry | null>(null);
  const [confirmEvolve, setConfirmEvolve] = useState(false);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const modalRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const ctx = animateScreenEnter(rootRef.current);
    return () => {
      ctx?.revert();
    };
  }, []);

  useEffect(() => {
    if (!modalEntry) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Escape") {
        if (confirmEvolve) setConfirmEvolve(false);
        else setModalEntry(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modalEntry, confirmEvolve]);

  const regionCounts = useMemo(() => {
    const counts: Record<string, number> = { all: POKEDEX_ENTRIES.length };
    for (const r of REGIONS) counts[r.id] = 0;
    for (const e of POKEDEX_ENTRIES) {
      counts[e.region] = (counts[e.region] ?? 0) + 1;
    }
    return counts;
  }, []);

  const filteredEntries = useMemo(
    () => filterPokedexEntries(POKEDEX_ENTRIES, filters, state.ownedPokemonIds),
    [filters, state.ownedPokemonIds]
  );

  const playablePokemon = modalEntry?.playableId ? getPokemonById(modalEntry.playableId) : null;
  const playableOwned = modalEntry ? isEntryUnlocked(modalEntry, state.ownedPokemonIds) : false;
  const playableEvolved =
    playablePokemon !== null && state.evolvedPokemonIds.includes(playablePokemon.id);
  const canEvolve =
    playablePokemon !== null && canEvolvePokemon(state, playablePokemon.id);

  return (
    <div ref={rootRef} className="screen-shell">
      <TopBar title={`Pokédex (${filteredEntries.length})`} onBack={onBack} />

      <div className="screen-body dex-body">
        {/* Search */}
        <div className="dex-search-row">
          <input
            type="search"
            className="auth-input dex-search-input"
            placeholder="Search name, #ID, type, or region..."
            aria-label="Search Pokédex"
            value={filters.search}
            onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
          />
          {(filters.search ||
            filters.region !== "all" ||
            filters.flyingTypeOnly ||
            filters.canFlyNonFlyingOnly ||
            filters.legendaryOnly ||
            filters.mythicalOnly ||
            filters.paradoxOnly ||
            filters.rarity !== "all" ||
            filters.unlockStatus !== "all" ||
            filters.generation !== "all") && (
            <button
              type="button"
              className="mini-btn"
              onClick={() => setFilters(DEFAULT_POKEDEX_FILTERS)}
            >
              Clear
            </button>
          )}
        </div>

        {/* Region Tabs */}
        <div className="dex-region-tabs" role="tablist" aria-label="Regions">
          <button
            type="button"
            role="tab"
            aria-selected={filters.region === "all"}
            className={`dex-tab${filters.region === "all" ? " active" : ""}`}
            onClick={() => setFilters((f) => ({ ...f, region: "all" }))}
          >
            All ({regionCounts.all})
          </button>
          {REGIONS.map((r) => (
            <button
              key={r.id}
              type="button"
              role="tab"
              aria-selected={filters.region === r.id}
              className={`dex-tab${filters.region === r.id ? " active" : ""}`}
              onClick={() => setFilters((f) => ({ ...f, region: r.id as RegionId }))}
            >
              {r.name} ({regionCounts[r.id] ?? 0})
            </button>
          ))}
        </div>

        {/* Filter Chips & Dropdowns */}
        <div className="dex-filter-chips">
          <button
            type="button"
            aria-pressed={filters.flyingTypeOnly}
            className={`dex-chip${filters.flyingTypeOnly ? " active" : ""}`}
            onClick={() => setFilters((f) => ({ ...f, flyingTypeOnly: !f.flyingTypeOnly }))}
          >
            Flying Type
          </button>
          <button
            type="button"
            aria-pressed={filters.canFlyNonFlyingOnly}
            className={`dex-chip${filters.canFlyNonFlyingOnly ? " active" : ""}`}
            onClick={() =>
              setFilters((f) => ({ ...f, canFlyNonFlyingOnly: !f.canFlyNonFlyingOnly }))
            }
          >
            Can Fly (Non-Flying)
          </button>
          <button
            type="button"
            aria-pressed={filters.legendaryOnly}
            className={`dex-chip${filters.legendaryOnly ? " active" : ""}`}
            onClick={() => setFilters((f) => ({ ...f, legendaryOnly: !f.legendaryOnly }))}
          >
            Legendary
          </button>
          <button
            type="button"
            aria-pressed={filters.mythicalOnly}
            className={`dex-chip${filters.mythicalOnly ? " active" : ""}`}
            onClick={() => setFilters((f) => ({ ...f, mythicalOnly: !f.mythicalOnly }))}
          >
            Mythical
          </button>
          <button
            type="button"
            aria-pressed={filters.paradoxOnly}
            className={`dex-chip${filters.paradoxOnly ? " active" : ""}`}
            onClick={() => setFilters((f) => ({ ...f, paradoxOnly: !f.paradoxOnly }))}
          >
            Paradox
          </button>
        </div>

        <div className="dex-select-row">
          <select
            aria-label="Filter by rarity"
            className="lb-select"
            value={filters.rarity}
            onChange={(e) =>
              setFilters((f) => ({ ...f, rarity: e.target.value as RarityId | "all" }))
            }
          >
            <option value="all">All Rarities</option>
            <option value="common">Common</option>
            <option value="rare">Rare</option>
            <option value="epic">Epic</option>
            <option value="legendary">Legendary</option>
          </select>

          <select
            aria-label="Filter by unlock status"
            className="lb-select"
            value={filters.unlockStatus}
            onChange={(e) =>
              setFilters((f) => ({
                ...f,
                unlockStatus: e.target.value as "all" | "unlocked" | "locked",
              }))
            }
          >
            <option value="all">All Status</option>
            <option value="unlocked">Unlocked</option>
            <option value="locked">Locked</option>
          </select>

          <select
            aria-label="Filter by generation"
            className="lb-select"
            value={filters.generation}
            onChange={(e) =>
              setFilters((f) => ({
                ...f,
                generation: e.target.value === "all" ? "all" : Number(e.target.value),
              }))
            }
          >
            <option value="all">All Gens</option>
            {REGIONS.map((r) => (
              <option key={r.generation} value={r.generation}>
                Gen {r.generation}
              </option>
            ))}
          </select>
        </div>

        {/* Cards Grid */}
        {filteredEntries.length === 0 ? (
          <p className="info-note">No Pokémon match the selected filters.</p>
        ) : (
          <div className="dex-grid">
            {filteredEntries.map((entry) => {
              const unlocked = isEntryUnlocked(entry, state.ownedPokemonIds);
              const rarity = RARITIES[entry.rarity];
              const regionDef = REGIONS_BY_ID[entry.region];

              return (
                <button
                  key={entry.nationalId}
                  type="button"
                  className="dex-card"
                  style={{ borderColor: rarity.colorHex }}
                  onClick={() => setModalEntry(entry)}
                >
                  <div className="dex-card-top">
                    <span className="dex-num">#{String(entry.nationalId).padStart(3, "0")}</span>
                    <span className="dex-lock-icon" aria-label={unlocked ? "Unlocked" : "Locked"}>
                      {unlocked ? "✅" : entry.playableId ? "🔒" : "📖"}
                    </span>
                  </div>

                  <PokedexArtwork entry={entry} unlocked={unlocked} size={56} />

                  <div className="dex-card-name">{entry.name}</div>

                  <div className="dex-type-row">
                    <span
                      className="dex-type-pill"
                      style={{ backgroundColor: ELEMENT_TYPE_COLORS[entry.primaryType] }}
                    >
                      {entry.primaryType}
                    </span>
                    {entry.secondaryType && (
                      <span
                        className="dex-type-pill"
                        style={{ backgroundColor: ELEMENT_TYPE_COLORS[entry.secondaryType] }}
                      >
                        {entry.secondaryType}
                      </span>
                    )}
                  </div>

                  <div className="dex-card-foot">
                    <span>{regionDef.name}</span>
                    <span style={{ color: rarity.colorHex }}>{rarity.label}</span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Pokémon Details Modal */}
      {modalEntry && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={`${modalEntry.name} details`}
        >
          <div ref={modalRef} className="modal-card dex-modal-card">
            <div className="auth-header">
              <div>
                <span className="dex-num">
                  #{String(modalEntry.nationalId).padStart(3, "0")}
                </span>{" "}
                <strong style={{ fontSize: 17 }}>{modalEntry.name}</strong>
              </div>
              <button
                type="button"
                className="mini-btn"
                aria-label="Close details"
                onClick={() => setModalEntry(null)}
              >
                ✕
              </button>
            </div>

            <div className="dex-modal-hero">
              <PokedexArtwork entry={modalEntry} unlocked={playableOwned} size={88} />
              <div className="dex-modal-meta">
                <div className="dex-type-row">
                  <span
                    className="dex-type-pill"
                    style={{ backgroundColor: ELEMENT_TYPE_COLORS[modalEntry.primaryType] }}
                  >
                    {modalEntry.primaryType}
                  </span>
                  {modalEntry.secondaryType && (
                    <span
                      className="dex-type-pill"
                      style={{ backgroundColor: ELEMENT_TYPE_COLORS[modalEntry.secondaryType] }}
                    >
                      {modalEntry.secondaryType}
                    </span>
                  )}
                </div>
                <div className="detail-line">
                  {REGIONS_BY_ID[modalEntry.region].name} • Gen {modalEntry.generation}
                </div>
                <div className="detail-line">{FLIGHT_CLASS_LABELS[modalEntry.flightClass]}</div>
                <div className="dex-special-badges">
                  <span
                    className="rarity-badge"
                    style={{ backgroundColor: RARITIES[modalEntry.rarity].colorHex }}
                  >
                    {RARITIES[modalEntry.rarity].label}
                  </span>
                  {modalEntry.isLegendary && <span className="special-tag">Legendary</span>}
                  {modalEntry.isMythical && <span className="special-tag">Mythical</span>}
                  {modalEntry.isParadox && <span className="special-tag">Paradox</span>}
                  {modalEntry.isUltraBeast && <span className="special-tag">Ultra Beast</span>}
                </div>
              </div>
            </div>

            <p className="detail-line">{modalEntry.description}</p>

            <div className="evo-box">
              <strong>Evolution Chain:</strong>{" "}
              <span className="evo-chain-text">{modalEntry.evolutionChain.join(" → ")}</span>
              <div className="detail-line" style={{ marginTop: 4 }}>
                <strong>Status:</strong>{" "}
                {playableOwned
                  ? playableEvolved
                    ? "✨ Unlocked & Evolved"
                    : "✅ Unlocked (Playable)"
                  : modalEntry.unlockCondition}
              </div>
            </div>

            {playablePokemon && (
              <div className="evo-box">
                <strong>
                  Playable Ability: {ABILITIES[playablePokemon.abilityId].icon}{" "}
                  {ABILITIES[playablePokemon.abilityId].name}
                </strong>
                <ul className="evo-checklist">
                  {playablePokemon.evolutions[0].missions.map((m) => {
                    const pStats = state.pokemonStats[playablePokemon.id] ?? {
                      bestScore: 0,
                      abilityUses: 0,
                      bossesDefeated: 0,
                    };
                    const cur = pStats[m.stat];
                    const met = cur >= m.target;
                    return (
                      <li key={m.id} className={met ? "met" : ""}>
                        <span>{met ? "✅" : "⬜"}</span> {m.label} ({Math.min(cur, m.target)}/
                        {m.target})
                      </li>
                    );
                  })}
                </ul>
                {!playableEvolved && playableOwned && (
                  <button
                    type="button"
                    className="primary-cta full-width"
                    style={{ marginTop: 8 }}
                    disabled={!canEvolve}
                    onClick={() => setConfirmEvolve(true)}
                  >
                    {canEvolve
                      ? `✨ Evolve (${playablePokemon.evolutions[0].ballCost} 🔴)`
                      : "Complete Missions & Gather 🔴"}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {confirmEvolve && playablePokemon && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Confirm evolution">
          <div className="modal-card">
            <h3>Evolve {playablePokemon.name}?</h3>
            <p>
              Spend <strong>{playablePokemon.evolutions[0].ballCost} 🔴</strong> to evolve into{" "}
              <strong>{playablePokemon.evolutions[0].name}</strong>?
            </p>
            <div className="modal-actions">
              <button
                type="button"
                className="secondary-cta"
                onClick={() => setConfirmEvolve(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="primary-cta"
                onClick={() => {
                  if (evolvePokemon(playablePokemon.id)) {
                    animatePulse(modalRef.current);
                  }
                  setConfirmEvolve(false);
                }}
              >
                Evolve!
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
