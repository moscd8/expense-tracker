import React from 'react';

export default function StatCards({ stats }) {
  const {
    total, periodLabel,
    avgTx, txCount,
    avgDay, daySpan,
    biggest, biggestName,
    standingTotal, standingCount,
    topCatName, topCatSub,
    merchantCount, topMerchantSub,
    busiestDay, busiestAmt,
  } = stats;

  return (
    <div className="stats-wrap">
      <div className="stats-row stats-row1">
        <div className="stat-card">
          <div className="stat-label">Total Spent</div>
          <div className="stat-value">{total}</div>
          <div className="stat-sub">{periodLabel}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Avg per Transaction</div>
          <div className="stat-value">{avgTx}</div>
          <div className="stat-sub">{txCount}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Avg Daily Spend</div>
          <div className="stat-value">{avgDay}</div>
          <div className="stat-sub">{daySpan}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Biggest Purchase</div>
          <div className="stat-value">{biggest}</div>
          <div className="stat-sub">{biggestName}</div>
        </div>
      </div>
      <div className="stats-row stats-row2">
        <div className="stat-card">
          <div className="stat-label">Standing Orders</div>
          <div className="stat-value">{standingTotal}</div>
          <div className="stat-sub">{standingCount}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Top Category</div>
          <div className="stat-value">{topCatName}</div>
          <div className="stat-sub">{topCatSub}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Unique Merchants</div>
          <div className="stat-value">{merchantCount}</div>
          <div className="stat-sub">{topMerchantSub}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Busiest Day</div>
          <div className="stat-value">{busiestDay}</div>
          <div className="stat-sub">{busiestAmt}</div>
        </div>
      </div>
    </div>
  );
}
