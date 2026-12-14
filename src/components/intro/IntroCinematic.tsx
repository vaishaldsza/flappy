import gsap from "gsap";
import React, { useEffect, useRef } from "react";
import { soundManager } from "../../game/audio/SoundManager";
import { prefersReducedMotion } from "../../utils/animations";

interface IntroCinematicProps {
  onContinue: () => void;
}

export const IntroCinematic: React.FC<IntroCinematicProps> = ({ onContinue }) => {
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = rootRef.current;
    if (!el || prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline();
      tl.fromTo(
        ".intro-dark-curtain",
        { opacity: 1 },
        { opacity: 0, duration: 1.0, ease: "power2.out" }
      )
        .fromTo(
          ".intro-mountains",
          { y: 26, opacity: 0.2 },
          { y: 0, opacity: 1, duration: 0.9, ease: "power2.out" },
          "-=0.7"
        )
        .fromTo(
          ".intro-title-main",
          { y: -20, opacity: 0, scale: 0.92 },
          { y: 0, opacity: 1, scale: 1, duration: 0.65, ease: "back.out(1.4)" },
          "-=0.45"
        )
        .fromTo(
          ".intro-title-sub",
          { y: 12, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.45, ease: "power2.out" },
          "-=0.25"
        )
        .fromTo(
          ".intro-tagline",
          { opacity: 0, y: 8 },
          { opacity: 1, y: 0, duration: 0.5, ease: "power2.out" },
          "-=0.15"
        )
        .fromTo(
          ".intro-start-btn",
          { opacity: 0, scale: 0.9 },
          { opacity: 1, scale: 1, duration: 0.4, ease: "back.out(1.6)" },
          "-=0.1"
        );

      gsap.to(".intro-cloud", {
        x: 34,
        duration: 6,
        repeat: -1,
        yoyo: true,
        stagger: 0.8,
        ease: "sine.inOut",
      });

      gsap.to(".intro-bird-sil", {
        x: 560,
        y: -14,
        duration: 9,
        repeat: -1,
        stagger: 2.2,
        ease: "none",
      });
    }, el);

    return () => ctx.revert();
  }, []);

  const handleStart = () => {
    soundManager.playMenuTransition();
    soundManager.startIntroMusic();
    onContinue();
  };

  return (
    <div ref={rootRef} className="intro-cinematic" data-testid="intro-cinematic">
      <div className="intro-sky-backdrop" aria-hidden="true">
        <div className="intro-sun" />
        <div className="intro-cloud intro-cloud-1" />
        <div className="intro-cloud intro-cloud-2" />
        <div className="intro-cloud intro-cloud-3" />

        {/* Flying Pokémon silhouettes */}
        <svg
          className="intro-bird-sil intro-bird-1"
          viewBox="0 0 64 28"
          width="52"
          height="24"
        >
          <path
            d="M2 18 Q18 2 32 14 Q46 2 62 18 Q48 14 32 22 Q16 14 2 18 Z"
            fill="#0f172a"
            fillOpacity="0.45"
          />
        </svg>
        <svg
          className="intro-bird-sil intro-bird-2"
          viewBox="0 0 64 28"
          width="40"
          height="18"
        >
          <path
            d="M2 18 Q18 2 32 14 Q46 2 62 18 Q48 14 32 22 Q16 14 2 18 Z"
            fill="#0f172a"
            fillOpacity="0.35"
          />
        </svg>
        <svg
          className="intro-bird-sil intro-bird-3"
          viewBox="0 0 64 28"
          width="32"
          height="15"
        >
          <path
            d="M2 18 Q18 2 32 14 Q46 2 62 18 Q48 14 32 22 Q16 14 2 18 Z"
            fill="#0f172a"
            fillOpacity="0.28"
          />
        </svg>

        {/* Distant mountains & green fields */}
        <svg
          className="intro-mountains"
          viewBox="0 0 480 180"
          preserveAspectRatio="none"
        >
          <path d="M0 130 L85 52 L170 112 L255 38 L345 104 L420 56 L480 98 L480 180 L0 180 Z" fill="#1e3a5f" fillOpacity="0.38" />
          <path d="M0 142 Q120 96 240 134 T480 120 L480 180 L0 180 Z" fill="#22c55e" />
          <path d="M0 156 Q160 130 320 158 T480 146 L480 180 L0 180 Z" fill="#16a34a" />
        </svg>
      </div>

      <div className="intro-dark-curtain" aria-hidden="true" />

      <div className="intro-title-overlay">
        <div className="intro-logo-badge" aria-hidden="true">
          ✦ Sky Adventure ✦
        </div>
        <h1 className="intro-title-main">POKÉFLY</h1>
        <div className="intro-title-sub">SKY ADVENTURE</div>
        <p className="intro-tagline">&ldquo;Every great journey begins with a single flight.&rdquo;</p>
        <button
          type="button"
          className="intro-start-btn primary-cta"
          onClick={handleStart}
        >
          Press to Begin
        </button>
      </div>
    </div>
  );
};
