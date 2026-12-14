import React from "react";

interface ProfessorSkyePortraitProps {
  className?: string;
  size?: number;
}

export const ProfessorSkyePortrait: React.FC<ProfessorSkyePortraitProps> = ({
  className = "",
  size = 180,
}) => {
  return (
    <svg
      className={`prof-skye-svg ${className}`}
      width={size}
      height={size}
      viewBox="0 0 200 220"
      fill="none"
      role="img"
      aria-label="Professor Skye"
    >
      <defs>
        <radialGradient id="skyeAura" cx="50%" cy="42%" r="48%">
          <stop offset="0%" stopColor="#bae6fd" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Soft sky glow */}
      <circle cx="100" cy="96" r="88" fill="url(#skyeAura)" />

      {/* Lab coat body */}
      <path
        d="M42 212 C42 162, 66 138, 100 138 C134 138, 158 162, 158 212 Z"
        fill="#f8fafc"
        stroke="#0f172a"
        strokeWidth="3.5"
      />
      {/* Sky-blue inner vest */}
      <path d="M78 140 L100 178 L122 140 L114 138 L100 156 L86 138 Z" fill="#0ea5e9" />
      {/* White collar & lapel */}
      <path
        d="M72 139 L94 176 L76 184 L62 152 Z"
        fill="#e2e8f0"
        stroke="#0f172a"
        strokeWidth="2.5"
      />
      <path
        d="M128 139 L106 176 L124 184 L138 152 Z"
        fill="#e2e8f0"
        stroke="#0f172a"
        strokeWidth="2.5"
      />
      {/* Wing research badge */}
      <circle cx="128" cy="176" r="8" fill="#facc15" stroke="#0f172a" strokeWidth="2" />
      <path d="M123 176 L128 172 L133 176 L128 180 Z" fill="#ffffff" />

      {/* Flowing teal scarf */}
      <path
        d="M66 130 Q100 148 134 130 Q138 142 128 148 Q100 160 72 148 Q62 142 66 130 Z"
        fill="#0284c7"
        stroke="#0f172a"
        strokeWidth="2.5"
      />
      <path
        d="M124 142 C142 152, 154 170, 146 196 L132 192 C137 172, 129 158, 118 148 Z"
        fill="#38bdf8"
        stroke="#0f172a"
        strokeWidth="2.5"
      />

      {/* Neck */}
      <rect x="88" y="118" width="24" height="22" rx="8" fill="#fcd5b5" stroke="#0f172a" strokeWidth="2.5" />

      {/* Ears */}
      <ellipse cx="58" cy="92" rx="9" ry="12" fill="#fcd5b5" stroke="#0f172a" strokeWidth="2.5" />
      <ellipse cx="142" cy="92" rx="9" ry="12" fill="#fcd5b5" stroke="#0f172a" strokeWidth="2.5" />

      {/* Head */}
      <ellipse cx="100" cy="88" rx="41" ry="44" fill="#fde2c7" stroke="#0f172a" strokeWidth="3" />

      {/* Hair (windswept slate-silver) */}
      <path
        d="M54 84 C50 42, 76 24, 102 24 C132 24, 152 44, 146 84 C140 62, 124 54, 108 58 C98 46, 80 48, 68 62 C62 69, 58 76, 54 84 Z"
        fill="#475569"
        stroke="#0f172a"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path d="M98 24 L112 10 L108 26 L124 18 L118 32" fill="#64748b" stroke="#0f172a" strokeWidth="2.5" strokeLinejoin="round" />

      {/* Round researcher glasses */}
      <circle cx="83" cy="88" r="11" fill="#ffffff" fillOpacity="0.45" stroke="#0f172a" strokeWidth="2.8" />
      <circle cx="117" cy="88" r="11" fill="#ffffff" fillOpacity="0.45" stroke="#0f172a" strokeWidth="2.8" />
      <path d="M94 88 L106 88" stroke="#0f172a" strokeWidth="2.8" />
      <path d="M62 84 L72 86" stroke="#0f172a" strokeWidth="2.2" />
      <path d="M128 86 L138 84" stroke="#0f172a" strokeWidth="2.2" />

      {/* Eyes */}
      <circle cx="84" cy="89" r="4" fill="#0f172a" />
      <circle cx="116" cy="89" r="4" fill="#0f172a" />
      <circle cx="85.5" cy="87.5" r="1.4" fill="#ffffff" />
      <circle cx="117.5" cy="87.5" r="1.4" fill="#ffffff" />

      {/* Brows */}
      <path d="M73 73 Q83 69 92 73" stroke="#334155" strokeWidth="3" strokeLinecap="round" />
      <path d="M108 73 Q117 69 127 73" stroke="#334155" strokeWidth="3" strokeLinecap="round" />

      {/* Warm smile */}
      <path d="M88 109 Q100 119 112 109" stroke="#0f172a" strokeWidth="2.8" strokeLinecap="round" fill="none" />
      <ellipse cx="73" cy="103" rx="6" ry="3.2" fill="#fca5a5" fillOpacity="0.55" />
      <ellipse cx="127" cy="103" rx="6" ry="3.2" fill="#fca5a5" fillOpacity="0.55" />
    </svg>
  );
};
