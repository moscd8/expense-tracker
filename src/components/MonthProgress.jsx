import React from 'react';
import { currentBillingPeriod } from '../utils.js';
import { fmt } from '../utils.js';

export default function MonthProgress({ allTx, settings }) {
  const { billingDay } = settings;
  const { start, end } = currentBillingPeriod(billingDay);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const startDay = new Date(start); startDay.setHours(0, 0, 0, 0);
  const endDay   = new Date(end);   endDay.setHours(23, 59, 59, 999);

  const totalDays = Math.round((endDay - startDay) / 86400000) + 1;
  const elapsed   = Math.min(totalDays, Math.max(0, Math.round((today - startDay) / 86400000) + 1));
  const pct       = Math.round((elapsed / totalDays) * 100);

  // Transactions in current billing period
  const periodTx = allTx.filter(t => t.date >= startDay && t.date <= endDay);
  const spent    = periodTx.reduce((s, t) => s + t.amount, 0);

  // Simple linear projection based on days elapsed
  const projected = elapsed > 0 ? Math.round((spent / elapsed) * totalDays) : 0;
  const remaining = Math.max(0, totalDays - elapsed);

  const fmtDate = d => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

  return (
    <div className="month-progress-wrap">
      <div className="month-progress-header">
        <div>
          <div className="mp-title">Current Billing Period</div>
          <div className="mp-dates">{fmtDate(start)} – {fmtDate(end)}</div>
        </div>
        <div className="mp-stats">
          <div className="mp-stat">
            <div className="mp-stat-val">{fmt(spent)}</div>
            <div className="mp-stat-lbl">Spent so far</div>
          </div>
          <div className="mp-divider" />
          <div className="mp-stat">
            <div className="mp-stat-val">{fmt(projected)}</div>
            <div className="mp-stat-lbl">Projected total</div>
          </div>
          <div className="mp-divider" />
          <div className="mp-stat">
            <div className="mp-stat-val">{remaining}</div>
            <div className="mp-stat-lbl">Days left</div>
          </div>
          <div className="mp-divider" />
          <div className="mp-stat">
            <div className="mp-stat-val">{periodTx.length}</div>
            <div className="mp-stat-lbl">Transactions</div>
          </div>
        </div>
      </div>
      <div className="mp-bar-row">
        <span className="mp-bar-label">{fmtDate(start)}</span>
        <div className="mp-bar-track">
          <div className="mp-bar-fill" style={{ width: `${pct}%` }} />
          <div className="mp-bar-today" style={{ left: `${pct}%` }}>
            <div className="mp-today-dot" />
            <div className="mp-today-label">Day {elapsed}</div>
          </div>
        </div>
        <span className="mp-bar-label">{fmtDate(end)}</span>
      </div>
      <div className="mp-pct">{pct}% through the period · {elapsed} of {totalDays} days</div>
    </div>
  );
}
