import React from 'react';
import { catInfo, cardInfo } from '../constants.js';
import { fmt } from '../utils.js';
import { maskCard } from '../settings.js';

export default function CardBreakdown({ data, settings }) {
  const cardTotals = {};
  const cardCounts = {};
  const cardCats = {};

  data.forEach(t => {
    cardTotals[t.card] = (cardTotals[t.card] || 0) + t.amount;
    cardCounts[t.card] = (cardCounts[t.card] || 0) + 1;
    if (!cardCats[t.card]) cardCats[t.card] = {};
    cardCats[t.card][t.categoryHeb] = (cardCats[t.card][t.categoryHeb] || 0) + t.amount;
  });

  const cards = Object.keys(cardTotals).sort();

  if (!cards.length) return null;

  return (
    <div className="cards-section">
      <h2>Credit Cards</h2>
      <div className="cards-row">
        {cards.map(c => {
          const info = cardInfo(c);
          const topCatEntries = Object.entries(cardCats[c] || {}).sort((a, b) => b[1] - a[1]);
          const topCatEntry = topCatEntries[0] || ['—', 0];
          const topCatName = catInfo(topCatEntry[0]).en;
          const topCatColor = catInfo(topCatEntry[0]).color;
          return (
            <div className="credit-card" key={c}>
              <div
                className="credit-card-glow"
                style={{ background: `radial-gradient(circle,${info.color},transparent)` }}
              />
              <div
                className="card-chip-display"
                style={{
                  background: `${info.color}20`,
                  border: `1px solid ${info.color}40`,
                  color: info.color,
                }}
              >
                <span className="card-chip-dot" style={{ background: info.color }} />
                ···{settings ? maskCard(c, settings) : c}
              </div>
              <div className="card-company" style={{ color: info.color }}>{info.company}</div>
              <div className="card-product">{info.product}</div>
              <div className="card-stats">
                <div>
                  <div className="card-stat-val" style={{ color: info.color }}>{fmt(cardTotals[c])}</div>
                  <div className="card-stat-lbl">Total spent</div>
                </div>
                <div>
                  <div className="card-stat-val" style={{ color: 'var(--text)' }}>{cardCounts[c]}</div>
                  <div className="card-stat-lbl">Transactions</div>
                </div>
              </div>
              <div className="card-top-cat">
                Top: <span style={{ color: topCatColor }}>{topCatName}</span> · {fmt(topCatEntry[1])}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
