import React from "react";
import { TrainerAvatar } from "../../state/StorageAdapter";

interface TrainerAvatarArtProps {
  avatar: TrainerAvatar;
  size?: number;
  className?: string;
}

export const TrainerAvatarArt: React.FC<TrainerAvatarArtProps> = ({
  avatar,
  size = 132,
  className = "",
}) => {
  if (avatar === "girl") {
    return (
      <svg
        className={`trainer-avatar-svg ${className}`}
        width={size}
        height={size}
        viewBox="0 0 160 176"
        fill="none"
        role="img"
        aria-label="Girl Trainer avatar"
      >
        <circle cx="80" cy="78" r="64" fill="#fef3c7" fillOpacity="0.25" />
        {/* Hair back */}
        <path
          d="M36 74 C30 110, 38 134, 52 146 L108 146 C122 134, 130 110, 124 74 Z"
          fill="#7c2d12"
          stroke="#0f172a"
          strokeWidth="3"
        />
        {/* Jacket */}
        <path
          d="M38 170 C38 130, 56 112, 80 112 C104 112, 122 130, 122 170 Z"
          fill="#0ea5e9"
          stroke="#0f172a"
          strokeWidth="3"
        />
        <path d="M64 114 L80 144 L96 114 Z" fill="#ffffff" />
        <circle cx="102" cy="140" r="6.5" fill="#facc15" stroke="#0f172a" strokeWidth="2" />
        {/* Head */}
        <ellipse cx="80" cy="74" rx="31" ry="33" fill="#fde2c7" stroke="#0f172a" strokeWidth="3" />
        {/* Hat */}
        <path
          d="M44 62 C44 34, 60 22, 80 22 C100 22, 116 34, 116 62 Z"
          fill="#f43f5e"
          stroke="#0f172a"
          strokeWidth="3"
        />
        <path d="M36 62 Q80 54 124 62 L118 70 Q80 62 42 70 Z" fill="#be123c" stroke="#0f172a" strokeWidth="2.5" />
        <circle cx="80" cy="44" r="9" fill="#ffffff" stroke="#0f172a" strokeWidth="2" />
        <path d="M74 44 L80 39 L86 44 L80 49 Z" fill="#38bdf8" />
        {/* Eyes & smile */}
        <circle cx="69" cy="78" r="3.8" fill="#0f172a" />
        <circle cx="91" cy="78" r="3.8" fill="#0f172a" />
        <circle cx="70.2" cy="76.5" r="1.3" fill="#ffffff" />
        <circle cx="92.2" cy="76.5" r="1.3" fill="#ffffff" />
        <path d="M71 92 Q80 99 89 92" stroke="#0f172a" strokeWidth="2.5" strokeLinecap="round" />
        <ellipse cx="59" cy="88" rx="5" ry="2.6" fill="#fda4af" fillOpacity="0.6" />
        <ellipse cx="101" cy="88" rx="5" ry="2.6" fill="#fda4af" fillOpacity="0.6" />
      </svg>
    );
  }

  return (
    <svg
      className={`trainer-avatar-svg ${className}`}
      width={size}
      height={size}
      viewBox="0 0 160 176"
      fill="none"
      role="img"
      aria-label="Boy Trainer avatar"
    >
      <circle cx="80" cy="78" r="64" fill="#bae6fd" fillOpacity="0.28" />
      {/* Jacket */}
      <path
        d="M36 170 C36 128, 56 112, 80 112 C104 112, 124 128, 124 170 Z"
        fill="#ef4444"
        stroke="#0f172a"
        strokeWidth="3"
      />
      <path d="M62 114 L80 144 L98 114 Z" fill="#f8fafc" />
      <rect x="76" y="138" width="8" height="32" fill="#0f172a" fillOpacity="0.16" />
      <circle cx="58" cy="140" r="6.5" fill="#facc15" stroke="#0f172a" strokeWidth="2" />
      {/* Head */}
      <ellipse cx="80" cy="74" rx="31" ry="33" fill="#fde2c7" stroke="#0f172a" strokeWidth="3" />
      {/* Hair tufts */}
      <path
        d="M46 68 L42 84 L54 78 Z"
        fill="#1e293b"
        stroke="#0f172a"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path
        d="M114 68 L118 84 L106 78 Z"
        fill="#1e293b"
        stroke="#0f172a"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      {/* Cap */}
      <path
        d="M44 60 C44 33, 60 22, 80 22 C100 22, 116 33, 116 60 Z"
        fill="#0284c7"
        stroke="#0f172a"
        strokeWidth="3"
      />
      <path d="M40 60 L130 62 L120 71 Q80 61 40 67 Z" fill="#f8fafc" stroke="#0f172a" strokeWidth="2.5" />
      <circle cx="80" cy="43" r="9" fill="#facc15" stroke="#0f172a" strokeWidth="2" />
      <path d="M74 43 L80 38 L86 43 L80 48 Z" fill="#0284c7" />
      {/* Eyes & smile */}
      <circle cx="69" cy="78" r="3.8" fill="#0f172a" />
      <circle cx="91" cy="78" r="3.8" fill="#0f172a" />
      <circle cx="70.2" cy="76.5" r="1.3" fill="#ffffff" />
      <circle cx="92.2" cy="76.5" r="1.3" fill="#ffffff" />
      <path d="M71 92 Q80 99 89 92" stroke="#0f172a" strokeWidth="2.5" strokeLinecap="round" />
      <ellipse cx="59" cy="88" rx="5" ry="2.6" fill="#fca5a5" fillOpacity="0.55" />
      <ellipse cx="101" cy="88" rx="5" ry="2.6" fill="#fca5a5" fillOpacity="0.55" />
    </svg>
  );
};
