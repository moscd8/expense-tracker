import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Doughnut } from 'react-chartjs-2';
import { catInfo } from '../constants.js';
import { fmt, fmtD } from '../utils.js';

const TOOLTIP_STYLE = {
  backgroundColor: '#1a1f3a',
  borderColor: 'rgba(255,255,255,.1)',
  borderWidth: 1,
  padding: 13,
  titleFont: { size: 12, weight: '600' },
  bodyFont: { size: 11 },
};

export default function DonutChart({ data, onFilterCat }) {
  const [centerVal, setCenterVal] = useState('');
  const [centerLbl, setCenterLbl] = useState('total');

  const catTotals = useMemo(() => {
    const m = {};
    data.forEach(t => { m[t.categoryHeb] = (m[t.categoryHeb] || 0) + t.amount; });
    return m;
  }, [data]);

  const total = useMemo(() => data.reduce((s, t) => s + t.amount, 0), [data]);

  const sortedCats = useMemo(
    () => Object.entries(catTotals).sort((a, b) => b[1] - a[1]),
    [catTotals]
  );

  const catLabels = sortedCats.map(([k]) => catInfo(k).en);
  const catAmounts = sortedCats.map(([, v]) => v);
  const catColors = sortedCats.map(([k]) => catInfo(k).color);

  // Update center default whenever total changes
  useEffect(() => {
    setCenterVal(fmt(total));
    setCenterLbl('total');
  }, [total]);

  const chartData = useMemo(() => ({
    labels: catLabels,
    datasets: [{
      data: catAmounts,
      backgroundColor: catColors,
      borderColor: '#0f1224',
      borderWidth: 3,
      hoverBorderWidth: 0,
      hoverOffset: 10,
    }],
  }), [catLabels, catAmounts, catColors]);

  const options = useMemo(() => ({
    cutout: '68%',
    plugins: {
      legend: { display: false },
      datalabels: { display: false },
      tooltip: {
        ...TOOLTIP_STYLE,
        callbacks: {
          label: ctx => {
            const pct = ((ctx.parsed / total) * 100).toFixed(1);
            return `  ${fmtD(ctx.parsed)}  (${pct}%)`;
          },
        },
      },
    },
    animation: { duration: 600 },
    onHover(e, els) {
      if (els.length) {
        const i = els[0].index;
        setCenterVal(fmt(catAmounts[i]));
        setCenterLbl(catLabels[i]);
      } else {
        setCenterVal(fmt(total));
        setCenterLbl('total');
      }
    },
  }), [total, catAmounts, catLabels]);

  return (
    <>
      <div className="donut-wrap">
        <Doughnut data={chartData} options={options} />
        <div className="donut-center">
          <div className="donut-center-value">{centerVal || fmt(total)}</div>
          <div className="donut-center-label">{centerLbl}</div>
        </div>
      </div>
      <div className="legend-grid">
        {sortedCats.map(([k, v]) => (
          <div
            key={k}
            className="legend-item"
            onClick={() => onFilterCat(k)}
          >
            <span className="legend-dot" style={{ background: catInfo(k).color }} />
            <span className="legend-name">{catInfo(k).en}</span>
            <span className="legend-amt">{fmt(v)}</span>
          </div>
        ))}
      </div>
    </>
  );
}
