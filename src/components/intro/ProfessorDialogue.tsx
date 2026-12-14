import gsap from "gsap";
import React, { useEffect, useRef, useState } from "react";
import { soundManager } from "../../game/audio/SoundManager";
import { prefersReducedMotion } from "../../utils/animations";
import { ProfessorSkyePortrait } from "./ProfessorSkyePortrait";

interface ProfessorDialogueProps {
  lines: string[];
  speaker?: string;
  continueLabel?: string;
  onComplete: () => void;
  showProfessor?: boolean;
  children?: React.ReactNode;
  testId?: string;
}

export const ProfessorDialogue: React.FC<ProfessorDialogueProps> = ({
  lines,
  speaker = "Professor Skye",
  continueLabel = "Continue",
  onComplete,
  showProfessor = true,
  children,
  testId = "professor-dialogue",
}) => {
  const [lineIndex, setLineIndex] = useState(0);
  const currentLine = lines[lineIndex] ?? "";
  const [typedCount, setTypedCount] = useState(() =>
    prefersReducedMotion() ? currentLine.length : 0
  );
  const rootRef = useRef<HTMLDivElement | null>(null);
  const isTyping = typedCount < currentLine.length;
  const isLastLine = lineIndex >= lines.length - 1;

  // Reset typing whenever lines array changes or line advances
  useEffect(() => {
    if (prefersReducedMotion()) {
      setTypedCount(currentLine.length);
      return;
    }
    setTypedCount(0);
    const interval = window.setInterval(() => {
      setTypedCount((prev) => {
        if (prev >= currentLine.length) {
          window.clearInterval(interval);
          return prev;
        }
        return prev + 1;
      });
    }, 22);
    return () => window.clearInterval(interval);
  }, [currentLine, lineIndex]);

  useEffect(() => {
    const el = rootRef.current;
    if (!el || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      if (showProfessor) {
        gsap.fromTo(
          ".prof-stage",
          { opacity: 0, y: 18, scale: 0.94 },
          { opacity: 1, y: 0, scale: 1, duration: 0.45, ease: "power2.out" }
        );
      }
      gsap.fromTo(
        ".rpg-dialogue-box",
        { opacity: 0, y: 16 },
        { opacity: 1, y: 0, duration: 0.35, ease: "power2.out" }
      );
    }, el);
    return () => ctx.revert();
  }, [showProfessor]);

  const handleAdvance = () => {
    if (isTyping) {
      setTypedCount(currentLine.length);
      return;
    }
    soundManager.playDialogueAdvance();
    if (!isLastLine) {
      setLineIndex((i) => i + 1);
    } else {
      onComplete();
    }
  };

  return (
    <div ref={rootRef} className="intro-stage" data-testid={testId}>
      {showProfessor && (
        <div className="prof-stage">
          <ProfessorSkyePortrait size={168} className="prof-float" />
          <div className="prof-nameplate">{speaker}</div>
        </div>
      )}

      {children}

      <div
        className="rpg-dialogue-box"
        role="button"
        tabIndex={0}
        aria-label={`${speaker} dialogue. ${isTyping ? "Click to finish line." : "Click to continue."}`}
        onClick={handleAdvance}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            handleAdvance();
          }
        }}
      >
        <div className="rpg-dialogue-speaker">{speaker}</div>
        <p className="rpg-dialogue-text" data-testid="dialogue-text">
          {currentLine.slice(0, typedCount)}
          {isTyping && <span className="rpg-cursor" aria-hidden="true">|</span>}
        </p>
        <div className="rpg-dialogue-footer">
          <span className="rpg-dialogue-progress">
            {lines.length > 1 ? `${lineIndex + 1} / ${lines.length}` : ""}
          </span>
          <button
            type="button"
            className="rpg-continue-btn"
            data-testid="dialogue-continue-btn"
            onClick={(e) => {
              e.stopPropagation();
              handleAdvance();
            }}
          >
            {isTyping ? "Skip" : isLastLine ? `${continueLabel} ▸` : "Continue ▾"}
          </button>
        </div>
      </div>
    </div>
  );
};
