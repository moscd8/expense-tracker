import React, { useMemo } from 'react';
import { Bar } from 'react-chartjs-2';
import { catInfo } from '../constants.js';
import { monthKey, monthLabel, fmtD } from '../utils.js';

const TOOLTIP_STYLE = {
  backgroundColor: '#1a1f3a',
  borderColor: 'rgba(255,255,255,.1)',
  borderWidth: 1,
  padding: 13,
  titleFont: { size: 12, weight: '600' },
  bodyFont: { size: 11 },
};

export default function MonthlyChart({ allTx }) {
  const allMonths = useMemo(
    () => [...new Set(allTx.map(t => monthKey(t.date)))].sort(),
    [allTx]
  );

  const catTotals = useMemo(() => {
    const m = {};
    allTx.forEach(t => { m[t.categoryHeb] = (m[t.categoryHeb] || 0) + t.amount; });
    return m;
  }, [allTx]);

  const sortedCats = useMemo(
    () => Object.entries(catTotals).sort((a, b) => b[1] - a[1]).map(([k]) => k),
    [catTotals]
  );

  if (allMonths.length < 2) return null;

  const mLabels = allMonths.map(mk => monthLabel(mk));

  const chartData = {
    labels: mLabels,
    datasets: sortedCats.map(k => ({
      label: catInfo(k).en,
      data: allMonths.map(mk =>
        allTx.filter(t => monthKey(t.date) === mk && t.categoryHeb === k).reduce((s, t) => s + t.amount, 0)
      ),
      backgroundColor: catInfo(k).color + 'aa',
      borderWidth: 0,
      borderRadius: 4,
    })),
  };

  const options = {
    responsive: true,
    scales: {
      x: {
        stacked: true,
        grid: { color: 'rgba(255,255,255,.025)' },
        ticks: { color: '#7a85a3', font: { size: 12 } },
      },
      y: {
        stacked: true,
        grid: { color: 'rgba(255,255,255,.03)' },
        ticks: {
          color: '#7a85a3',
          font: { size: 10 },
          callback: v => v >= 1000 ? '₪' + (v / 1000).toFixed(1) + 'k' : '₪' + v,
        },
      },
    },
    plugins: {
      legend: { display: false },
      datalabels: { display: false },
      tooltip: {
        ...TOOLTIP_STYLE,
        mode: 'index',
        callbacks: {
          label: ctx => ctx.parsed.y ? `  ${ctx.dataset.label}: ${fmtD(ctx.parsed.y)}` : null,
          footer: items => `Month total: ${fmtD(items.reduce((s, i) => s + i.parsed.y, 0))}`,
        },
        footerFont: { size: 13, weight: '700' },
      },
    },
    animation: { duration: 500 },
  };

  return (
    <div className="section">
      <div className="chart-card">
        <div className="chart-title">Month-over-Month</div>
        <div className="chart-sub">Total spending across all loaded months</div>
        <Bar data={chartData} options={options} height={110} />
      </div>
    </div>
  );
}
