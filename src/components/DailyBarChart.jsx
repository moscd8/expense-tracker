import React, { useMemo } from 'react';
import { Bar } from 'react-chartjs-2';
import { catInfo } from '../constants.js';
import { fmtD } from '../utils.js';

const TOOLTIP_STYLE = {
  backgroundColor: '#1a1f3a',
  borderColor: 'rgba(255,255,255,.1)',
  borderWidth: 1,
  padding: 13,
  titleFont: { size: 12, weight: '600' },
  bodyFont: { size: 11 },
};

export default function DailyBarChart({ data }) {
  const catTotals = useMemo(() => {
    const m = {};
    data.forEach(t => { m[t.categoryHeb] = (m[t.categoryHeb] || 0) + t.amount; });
    return m;
  }, [data]);

  const sortedCats = useMemo(
    () => Object.entries(catTotals).sort((a, b) => b[1] - a[1]).map(([k]) => k),
    [catTotals]
  );

  const days = useMemo(() => {
    const dayMap = {};
    data.forEach(t => { dayMap[t.dateStr] = true; });
    return Object.keys(dayMap).sort();
  }, [data]);

  const dayLabels = useMemo(() => days.map(ds => {
    const [dd, mm, yy] = ds.split('-');
    const mo = new Date(+yy, +mm - 1, 1).toLocaleDateString('en-GB', { month: 'short' });
    return `${dd} ${mo}`;
  }), [days]);

  const chartData = useMemo(() => {
    const datasets = sortedCats.map(k => ({
      label: catInfo(k).en,
      data: days.map(d =>
        data.filter(t => t.dateStr === d && t.categoryHeb === k).reduce((s, t) => s + t.amount, 0)
      ),
      backgroundColor: catInfo(k).color + 'bb',
      borderWidth: 0,
      borderRadius: 3,
    }));
    return { labels: dayLabels, datasets };
  }, [sortedCats, days, dayLabels, data]);

  const options = useMemo(() => ({
    responsive: true,
    scales: {
      x: {
        stacked: true,
        grid: { color: 'rgba(255,255,255,.025)' },
        ticks: { color: '#7a85a3', font: { size: 10 } },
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
          footer: items => `Total: ${fmtD(items.reduce((s, i) => s + i.parsed.y, 0))}`,
        },
        footerFont: { size: 12, weight: '700' },
      },
    },
    animation: { duration: 500 },
  }), []);

  return <Bar data={chartData} options={options} height={260} />;
}
