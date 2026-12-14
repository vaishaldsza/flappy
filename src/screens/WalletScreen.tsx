import React, { useEffect, useRef } from "react";
import { TopBar } from "../components/TopBar";
import { useGameStore } from "../state/GameStore";
import { animateScreenEnter } from "../utils/animations";

interface WalletScreenProps {
  onBack: () => void;
  onOpenShop: () => void;
}

export const WalletScreen: React.FC<WalletScreenProps> = ({ onBack, onOpenShop }) => {
  const { state } = useGameStore();
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const ctx = animateScreenEnter(rootRef.current);
    return () => {
      ctx?.revert();
    };
  }, []);

  const txs = [...state.economy.transactions].reverse();

  return (
    <div ref={rootRef} className="screen-shell">
      <TopBar title="Wallet & History" onBack={onBack} />
      <div className="screen-body">
        <div className="wallet-summary-card">
          <div>
            <span className="wallet-label">Current Balance</span>
            <div className="wallet-balance">🪙 {state.coins.toLocaleString()} PokéCoins</div>
            <span className="wallet-sub">
              {state.pokeBalls} Poké Balls • {state.economy.ownedAccessories.length} Cosmetics Owned
            </span>
          </div>
          <button type="button" className="primary-cta" onClick={onOpenShop}>
            Open Shop
          </button>
        </div>

        <div className="setting-card">
          <div className="setting-title">Recent Transactions ({txs.length})</div>
          {txs.length === 0 ? (
            <p className="setting-sub" style={{ marginTop: 8 }}>
              No transactions yet. Play a run, claim a daily reward, or complete a mission!
            </p>
          ) : (
            <ul className="tx-list">
              {txs.map((tx) => (
                <li key={tx.id} className="tx-row">
                  <div className="tx-meta">
                    <span className="tx-reason">{tx.reason}</span>
                    <span className="tx-date">{new Date(tx.timestamp).toLocaleString()}</span>
                  </div>
                  <div className="tx-right">
                    <span className={`tx-amount ${tx.amount >= 0 ? "earned" : "spent"}`}>
                      {tx.amount >= 0 ? `+${tx.amount}` : tx.amount} 🪙
                    </span>
                    <span className="tx-balance">Bal: {tx.balanceAfter}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};
