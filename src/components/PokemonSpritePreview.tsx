import React from "react";
import { Pokemon, TYPE_COLORS } from "../data/pokemon";

interface PokemonSpritePreviewProps {
  pokemon: Pokemon;
  locked?: boolean;
  size?: number;
}

export const PokemonSpritePreview: React.FC<PokemonSpritePreviewProps> = ({
  pokemon,
  locked = false,
  size = 76,
}) => {
  const color = TYPE_COLORS[pokemon.type].hex;

  return (
    <div
      className={`sprite-preview${locked ? " is-locked" : ""}`}
      style={{ width: size, height: size }}
      aria-label={locked ? `${pokemon.name} (locked)` : pokemon.name}
    >
      <div className="sprite-wing" />
      <div className="sprite-body" style={{ backgroundColor: color }}>
        <div className="sprite-eye">
          <div className="sprite-pupil" />
        </div>
      </div>
      {locked && (
        <span className="sprite-lock-badge" aria-hidden="true">
          🔒
        </span>
      )}
    </div>
  );
};
