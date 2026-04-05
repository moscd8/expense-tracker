import React, { useState, useMemo, useEffect } from 'react';
import { catInfo } from './constants.js';
import { dbFetchAll, dbInsert, dbClear } from './db.js';
import Header from './components/Header.jsx';
import StatCards from './components/StatCards.jsx';
import CardBreakdown from './components/CardBreakdown.jsx';
import FiltersBar from './components/FiltersBar.jsx';
import TransactionTable from './components/TransactionTable.jsx';
import DonutChart from './components/DonutChart.jsx';
import DailyBarChart from './components/DailyBarChart.jsx';
import WeeklyChart from './components/WeeklyChart.jsx';
import MonthlyChart from './components/MonthlyChart.jsx';
import EmptyState from './components/EmptyState.jsx';
import Toast from './components/Toast.jsx';
import ShareModal from './components/ShareModal.jsx';
import {
  fmt, fmtDate, fmtShortDate,
  parseDate, monthKey,
  makeTx, decodeBuffer, parseMaxCSV,
} from './utils.js';

export default function App() {
  const [allTx, setAllTx] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState(null);
  const [activeCat, setActiveCat] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortKey, setSortKey] = useState('date');
  const [sortDir, setSortDir] = useState(1);
  const [searchQ, setSearchQ] = useState('');
  const [toastMsg, setToastMsg] = useState('');
  const [toastKey, setToastKey] = useState(0);
  const [showShare, setShowShare] = useState(false);

  function showToast(msg) {
    setToastMsg(msg);
    setToastKey(k => k + 1);
  }

  function setDateRangeFromTx(txList) {
    if (!txList.length) return;
    const dates = txList.map(t => t.date);
    const minDate = new Date(Math.min(...dates));
    const maxDate = new Date(Math.max(...dates));
    setDateFrom(minDate.toISOString().split('T')[0]);
    setDateTo(maxDate.toISOString().split('T')[0]);
  }

  // ── Load from Supabase on mount ──────────────────────────
  useEffect(() => {
    dbFetchAll()
      .then(txs => {
        setAllTx(txs);
        setDateRangeFromTx(txs);
      })
      .catch(err => showToast(`Failed to load data: ${err.message}`))
      .finally(() => setIsLoading(false));
  }, []);

  // ── Available months ─────────────────────────────────────
  const availableMonths = useMemo(
    () => [...new Set(allTx.map(t => monthKey(t.date)))].sort(),
    [allTx]
  );

  // ── Header subtitle ──────────────────────────────────────
  const subtitle = useMemo(() => {
    const count = availableMonths.length;
    if (!count) return 'Max Credit Cards · Synced with Supabase';
    return `Max Credit Cards · ${count} month${count !== 1 ? 's' : ''} · Supabase`;
  }, [availableMonths]);

  // ── Filtered transactions ────────────────────────────────
  const filteredTx = useMemo(() => {
    return allTx.filter(t => {
      if (selectedMonth && monthKey(t.date) !== selectedMonth) return false;
      if (activeCat !== 'all' && t.categoryHeb !== activeCat) return false;
      if (dateFrom && t.date < new Date(dateFrom)) return false;
      if (dateTo   && t.date > new Date(dateTo + 'T23:59:59')) return false;
      if (searchQ) {
        const q = searchQ.toLowerCase();
        if (!t.merchant.toLowerCase().includes(q) && !t.category.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [allTx, selectedMonth, activeCat, dateFrom, dateTo, searchQ]);

  // ── Stats ────────────────────────────────────────────────
  const stats = useMemo(() => {
    const data = filteredTx;
    if (!data.length) {
      return {
        total: '—', periodLabel: '—',
        avgTx: '—', txCount: '—',
        avgDay: '—', daySpan: '—',
        biggest: '—', biggestName: '—',
        standingTotal: '—', standingCount: '—',
        topCatName: '—', topCatSub: '—',
        merchantCount: '—', topMerchantSub: '—',
        busiestDay: '—', busiestAmt: '—',
      };
    }
    const total = data.reduce((s, t) => s + t.amount, 0);
    const count = data.length;
    const dates = data.map(t => t.date);
    const minD = new Date(Math.min(...dates));
    const maxD = new Date(Math.max(...dates));
    const daySpanNum = Math.max(1, Math.round((maxD - minD) / 86400000) + 1);
    const biggest = data.slice().sort((a, b) => b.amount - a.amount)[0];
    const standing = data.filter(t => t.isStanding);
    const standTotal = standing.reduce((s, t) => s + t.amount, 0);
    const catT = {};
    data.forEach(t => { catT[t.categoryHeb] = (catT[t.categoryHeb] || 0) + t.amount; });
    const [topKey, topAmt] = Object.entries(catT).sort((a, b) => b[1] - a[1])[0] || ['—', 0];
    const merchants = {};
    data.forEach(t => { merchants[t.merchant] = (merchants[t.merchant] || 0) + 1; });
    const topMerchant = Object.entries(merchants).sort((a, b) => b[1] - a[1])[0];
    const dayTotals = {};
    data.forEach(t => { dayTotals[t.dateStr] = (dayTotals[t.dateStr] || 0) + t.amount; });
    const busiestEntry = Object.entries(dayTotals).sort((a, b) => b[1] - a[1])[0];

    return {
      total: fmt(total),
      periodLabel: `${fmtDate(minD)} — ${fmtDate(maxD)}`,
      avgTx: fmt(count ? total / count : 0),
      txCount: `across ${count} transaction${count !== 1 ? 's' : ''}`,
      avgDay: fmt(total / daySpanNum),
      daySpan: `over ${daySpanNum} day${daySpanNum !== 1 ? 's' : ''}`,
      biggest: biggest ? fmt(biggest.amount) : '—',
      biggestName: biggest ? biggest.merchant : '—',
      standingTotal: fmt(standTotal),
      standingCount: `${standing.length} recurring charge${standing.length !== 1 ? 's' : ''}`,
      topCatName: topKey !== '—' ? catInfo(topKey).en : '—',
      topCatSub: topAmt ? `${fmt(topAmt)}  ·  ${total ? (topAmt / total * 100).toFixed(1) : 0}% of total` : '—',
      merchantCount: String(Object.keys(merchants).length),
      topMerchantSub: topMerchant ? `Most: ${topMerchant[0]} (${topMerchant[1]}×)` : '—',
      busiestDay: busiestEntry ? fmtShortDate(parseDate(busiestEntry[0])) : '—',
      busiestAmt: busiestEntry ? `${fmt(busiestEntry[1])} spent` : '—',
    };
  }, [filteredTx]);

  // ── Select month ─────────────────────────────────────────
  function handleSelectMonth(mk) {
    setSelectedMonth(mk);
    if (mk) {
      const [y, m] = mk.split('-');
      setDateFrom(new Date(+y, +m - 1, 1).toISOString().split('T')[0]);
      setDateTo(new Date(+y, +m, 0).toISOString().split('T')[0]);
    }
  }

  function handleFilterCat(cat) {
    setActiveCat(prev => prev === cat ? 'all' : cat);
  }

  function handleSort(key) {
    if (sortKey === key) setSortDir(d => d * -1);
    else { setSortKey(key); setSortDir(1); }
  }

  // ── Load files → parse → insert to Supabase ──────────────
  function handleLoadFiles(files) {
    Array.from(files).forEach(file => {
      const reader = new FileReader();
      reader.onload = async e => {
        let text;
        try { text = decodeBuffer(e.target.result); }
        catch (err) { showToast(`Could not read ${file.name}`); return; }

        const rawRows = parseMaxCSV(text);
        if (!rawRows.length) { showToast(`No transactions found in ${file.name}`); return; }

        const newTxs = rawRows.map(makeTx);
        const existingKeys = new Set(allTx.map(t => `${t.dateStr}|${t.merchant}|${t.amount}`));
        const added = newTxs.filter(t => !existingKeys.has(`${t.dateStr}|${t.merchant}|${t.amount}`));

        if (!added.length) { showToast('No new transactions to add'); return; }

        showToast(`Saving ${added.length} transactions…`);
        try {
          await dbInsert(added);
          const merged = [...allTx, ...added];
          setAllTx(merged);
          setDateRangeFromTx(merged);
          showToast(`✓ ${added.length} transactions saved to Supabase`);
        } catch (err) {
          showToast(`Save failed: ${err.message}`);
        }
      };
      reader.onerror = () => showToast(`Failed to read ${file.name}`);
      reader.readAsArrayBuffer(file);
    });
  }

  // ── Clear all ────────────────────────────────────────────
  async function handleClear() {
    if (!confirm('Delete ALL transactions from the database? This cannot be undone.')) return;
    try {
      await dbClear();
      setAllTx([]);
      setSelectedMonth(null);
      setActiveCat('all');
      setDateFrom(''); setDateTo('');
      setSearchQ('');
      showToast('All data deleted from Supabase');
    } catch (err) {
      showToast(`Clear failed: ${err.message}`);
    }
  }

  const hasData = allTx.length > 0;

  // ── Loading screen ───────────────────────────────────────
  if (isLoading) {
    return (
      <div style={{
        position: 'fixed', inset: 0, display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center', gap: 16,
        background: '#080a14', color: '#7a85a3',
      }}>
        <div className="db-spinner" />
        <div style={{ fontSize: 14, fontWeight: 500 }}>Connecting to Supabase…</div>
      </div>
    );
  }

  return (
    <>
      <Header
        subtitle={subtitle}
        availableMonths={availableMonths}
        selectedMonth={selectedMonth}
        onSelectMonth={handleSelectMonth}
        onLoadFiles={handleLoadFiles}
        onClear={handleClear}
        onShare={() => setShowShare(true)}
        hasData={hasData}
      />

      {!hasData && (
        <EmptyState onLoad={() => document.querySelector('input[type="file"]').click()} />
      )}

      {hasData && (
        <>
          <StatCards stats={stats} />
          <CardBreakdown data={filteredTx} />

          <div className="section">
            <div className="charts-grid">
              <div className="chart-card">
                <div className="chart-title">Category Breakdown</div>
                <div className="chart-sub">Hover to explore — click legend to filter</div>
                {filteredTx.length > 0 && <DonutChart data={filteredTx} onFilterCat={handleFilterCat} />}
              </div>
              <div className="chart-card">
                <div className="chart-title">Daily Spending</div>
                <div className="chart-sub">Stacked by category — hover for breakdown</div>
                {filteredTx.length > 0 && <DailyBarChart data={filteredTx} />}
              </div>
            </div>
          </div>

          <div className="section">
            <div className="chart-card">
              <div className="chart-title">Weekly Summary</div>
              <div className="chart-sub">Spending totals per week — hover for detail</div>
              {filteredTx.length > 0 && <WeeklyChart data={filteredTx} allTx={allTx} />}
            </div>
          </div>

          <MonthlyChart allTx={allTx} />

          <FiltersBar
            allTx={allTx}
            activeCat={activeCat}
            onFilterCat={handleFilterCat}
            dateFrom={dateFrom}
            dateTo={dateTo}
            onDateFromChange={setDateFrom}
            onDateToChange={setDateTo}
          />

          <TransactionTable
            data={filteredTx}
            sortKey={sortKey}
            sortDir={sortDir}
            searchQ={searchQ}
            onSort={handleSort}
            onSearch={setSearchQ}
          />
        </>
      )}

      {showShare && <ShareModal filteredTx={filteredTx} onClose={() => setShowShare(false)} />}

      <Toast key={toastKey} message={toastMsg} />
    </>
  );
}
