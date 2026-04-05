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

export default function WeeklyChart({ data, allTx }) {
  // Determine mode: single month = 4 calendar weeks, multi = one bar per month
  const monthsInAll = useMemo(() => {
    return [...new Set(allTx.map(t => monthKey(t.date)))].sort();
  }, [allTx]);

  const catTotals = useMemo(() => {
    const m = {};
    data.forEach(t => { m[t.categoryHeb] = (m[t.categoryHeb] || 0) + t.amount; });
    return m;
  }, [data]);

  const sortedCats = useMemo(
    () => Object.entries(catTotals).sort((a, b) => b[1] - a[1]).map(([k]) => k),
    [catTotals]
  );

  const { weekLabels, weekBuckets } = useMemo(() => {
    const monthsInData = [...new Set(data.map(t => monthKey(t.date)))].sort();

    if (monthsInData.length === 1) {
      // single month: calendar weeks
      const [y, m] = monthsInData[0].split('-');
      const daysInMonth = new Date(+y, +m, 0).getDate();
      const splits = [[1, 7], [8, 14], [15, 21], [22, daysInMonth]];
      const shortMonth = new Date(+y, +m - 1, 1).toLocaleDateString('en-GB', { month: 'short' });
      const labels = splits.map(([s, e]) => `${s}–${e} ${shortMonth}`);
      const buckets = splits.map(([s, e]) =>
        data.filter(t => t.date.getDate() >= s && t.date.getDate() <= e)
      );
      return { weekLabels: labels, weekBuckets: buckets };
    } else {
      // multiple months: one bucket per month
      const labels = monthsInData.map(mk => monthLabel(mk));
      const buckets = monthsInData.map(mk => data.filter(t => monthKey(t.date) === mk));
      return { weekLabels: labels, weekBuckets: buckets };
    }
  }, [data]);

  const chartData = useMemo(() => {
    const datasets = sortedCats.map(k => ({
      label: catInfo(k).en,
      data: weekBuckets.map(bucket =>
        bucket.filter(t => t.categoryHeb === k).reduce((s, t) => s + t.amount, 0)
      ),
      backgroundColor: catInfo(k).color + 'bb',
      borderWidth: 0,
      borderRadius: 5,
    }));
    return { labels: weekLabels, datasets };
  }, [sortedCats, weekLabels, weekBuckets]);

  const options = useMemo(() => ({
    responsive: true,
    scales: {
      x: {
        stacked: true,
        grid: { color: 'rgba(255,255,255,.025)' },
        ticks: { color: '#7a85a3', font: { size: 11, weight: '500' } },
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
        footerFont: { size: 13, weight: '700' },
      },
    },
    animation: { duration: 500 },
  }), []);

  return <Bar data={chartData} options={options} height={110} />;
}
