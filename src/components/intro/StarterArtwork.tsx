import React, { useState } from "react";
import { StarterMeta } from "../../data/starters";

interface StarterArtworkProps {
  starter: StarterMeta;
  size?: number;
  className?: string;
}

export const StarterArtwork: React.FC<StarterArtworkProps> = ({
  starter,
  size = 92,
  className = "",
}) => {
  const [failed, setFailed] = useState(false);

  if (failed) {
    const emoji =
      starter.id === "pikachu" ? "⚡" : starter.id === "pidgey" ? "🪶" : "🦉";
    return (
      <div
        className={`starter-art-fallback ${className}`}
        style={{
          width: size,
          height: size,
          borderColor: starter.accentColor,
          background: starter.cardBg,
        }}
        role="img"
        aria-label={starter.pokedex.name}
      >
        <span aria-hidden="true" style={{ fontSize: Math.round(size * 0.48) }}>
          {emoji}
        </span>
      </div>
    );
  }

  return (
    <img
      src={starter.pokedex.artworkUrl}
      alt={starter.pokedex.name}
      width={size}
      height={size}
      className={`starter-art-img ${className}`}
      onError={() => setFailed(true)}
    />
  );
};
