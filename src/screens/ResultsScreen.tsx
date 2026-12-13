import React, { useEffect, useRef } from "react";
import { TopBar } from "../components/TopBar";
import { getPokemonById } from "../data/pokemon";
import { GameOverPayload } from "../game/bridge/EventBus";
import { MODES } from "../game/config";
import { animateCountUp, animateScreenEnter } from "../utils/animations";

interface ResultsScreenProps {
  result: GameOverPayload;
  bestScore: number;
  isNewBest: boolean;
  onRetry: () => void;
  onChangePokemon: () => void;
  onMainMenu: () => void;
}

export const ResultsScreen: React.FC<ResultsScreenProps> = ({
  result,
  bestScore,
  isNewBest,
  onRetry,
  onChangePokemon,
  onMainMenu,
}) => {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const scoreRef = useRef<HTMLSpanElement | null>(null);
  const coinsRef = useRef<HTMLSpanElement | null>(null);
  const ballsRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    const ctx = animateScreenEnter(rootRef.current);
    const t1 = animateCountUp(scoreRef.current, result.score);
    const t2 = animateCountUp(coinsRef.current, result.coinsEarned, "+");
    const t3 = animateCountUp(ballsRef.current, result.ballsEarned, "+");
    return () => {
      ctx?.revert();
      t1?.kill();
      t2?.kill();
      t3?.kill();
    };
  }, [result]);

  const pokemon = getPokemonById(result.pokemonId);
  const mode = MODES[result.mode];

  return (
    <div ref={rootRef} className="screen-shell">
      <TopBar title="Results" />
      <div className="screen-body results-body">
        <div className="results-card">
          <h2 className="results-title">{result.title}</h2>
          {result.subText && <p className="results-sub">{result.subText}</p>}
          <p className="results-meta">
            {mode.icon} {mode.name} • {pokemon.name}
          </p>

          <div className="score-board">
            <div className="score-row">
              <span className="score-label">Score</span>
              <span ref={scoreRef} className="score-value" data-testid="result-score">
                {result.score}
              </span>
            </div>
            <div className="score-row">
              <span className="score-label">
                Best {isNewBest && <span className="badge">NEW</span>}
              </span>
              <span className="score-value" data-testid="result-best">
                {bestScore}
              </span>
            </div>
            <div className="score-row">
              <span className="score-label">Coins Earned</span>
              <span ref={coinsRef} className="score-value" data-testid="result-coins">
                +{result.coinsEarned}
              </span>
            </div>
            <div className="score-row">
              <span className="score-label">Poké Balls</span>
              <span ref={ballsRef} className="score-value" data-testid="result-balls">
                +{result.ballsEarned}
              </span>
            </div>
          </div>

          <div className="results-actions">
            <button type="button" className="primary-cta" onClick={onRetry}>
              Retry
            </button>
            <button type="button" className="secondary-cta" onClick={onChangePokemon}>
              Change Pokémon
            </button>
            <button type="button" className="secondary-cta" onClick={onMainMenu}>
              Main Menu
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
