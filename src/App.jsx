import React, { useState, useMemo } from 'react';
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
import MonthManager from './components/MonthManager.jsx';
import SettingsModal from './components/SettingsModal.jsx';
import MonthProgress from './components/MonthProgress.jsx';
import {
  fmt, fmtDate, fmtShortDate,
  parseDate, monthKey,
  billingMonthKey, billingMonthLabel,
  makeTx, decodeBuffer, parseMaxCSV, parseMaxXLSX,
} from './utils.js';
import { loadSettings, saveSettings } from './settings.js';

export default function App() {
  const [allTx, setAllTx] = useState([]);
  const [mode, setMode] = useState('dashboard');
  const [isLoading, setIsLoading] = useState(false);
  const [isAwake, setIsAwake] = useState(false);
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
  const [showSettings, setShowSettings] = useState(false);
  const [settings, setSettings] = useState(loadSettings);

  function handleSettingsSave(s) {
    setSettings(s);
    saveSettings(s);
  }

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

  // ── Manual wake — fetch from Supabase on demand ──────────
  async function handleWake() {
    setIsLoading(true);
    setIsAwake(true);
    try {
      const txs = await dbFetchAll();
      setAllTx(txs);
      setDateRangeFromTx(txs);
    } catch (err) {
      showToast(`Failed to load data: ${err.message}`);
      setIsAwake(false);
    } finally {
      setIsLoading(false);
    }
  }

  // ── Available months (billing periods) ──────────────────
  const availableMonths = useMemo(
    () => [...new Set(allTx.map(t => billingMonthKey(t.date, settings.billingDay)))].sort(),
    [allTx, settings.billingDay]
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
      if (selectedMonth && billingMonthKey(t.date, settings.billingDay) !== selectedMonth) return false;
      if (activeCat !== 'all' && t.categoryHeb !== activeCat) return false;
      if (dateFrom && t.date < new Date(dateFrom)) return false;
      if (dateTo   && t.date > new Date(dateTo + 'T23:59:59')) return false;
      if (searchQ) {
        const q = searchQ.toLowerCase();
        if (!t.merchant.toLowerCase().includes(q) && !t.category.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [allTx, selectedMonth, activeCat, dateFrom, dateTo, searchQ, settings.billingDay]);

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
      const [y, m] = mk.split('-').map(Number);
      const start = new Date(y, m - 1, settings.billingDay);
      const end   = new Date(y, m, settings.billingDay - 1);
      setDateFrom(start.toISOString().split('T')[0]);
      setDateTo(end.toISOString().split('T')[0]);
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
      const isXLSX = /\.xlsx?$/i.test(file.name);
      reader.onload = async e => {
        let rawRows;
        try {
          rawRows = isXLSX
            ? parseMaxXLSX(e.target.result)
            : parseMaxCSV(decodeBuffer(e.target.result));
        } catch (err) { showToast(`Could not read ${file.name}: ${err.message}`); return; }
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

  async function handleAddManual(tx) {
    setAllTx(prev => [...prev, tx]);
  }

  // ── Sleep screen — shown until user wakes the app ────────
  if (!isAwake) {
    return (
      <div style={{
        position: 'fixed', inset: 0, display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center', gap: 24,
        background: '#080a14',
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{
            fontSize: 32, fontWeight: 900, letterSpacing: '-1px',
            background: 'linear-gradient(130deg,#fff 0%,#a5b4fc 100%)',
            WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
            marginBottom: 8,
          }}>
            Expense Dashboard
          </div>
          <div style={{ fontSize: 13, color: '#7a85a3' }}>
            {isLoading ? 'Connecting to Supabase…' : 'Ready to load your data'}
          </div>
        </div>

        {isLoading ? (
          <div className="db-spinner" />
        ) : (
          <button onClick={handleWake} style={{
            display: 'flex', alignItems: 'center', gap: 10,
            background: 'rgba(124,106,255,.15)', border: '1px solid rgba(124,106,255,.4)',
            borderRadius: 14, padding: '14px 32px', fontSize: 15, fontWeight: 700,
            color: '#a5b4fc', cursor: 'pointer', fontFamily: 'Inter,sans-serif',
            transition: 'all .2s', letterSpacing: '-.2px',
          }}
          onMouseEnter={e => e.currentTarget.style.background = 'rgba(124,106,255,.28)'}
          onMouseLeave={e => e.currentTarget.style.background = 'rgba(124,106,255,.15)'}
          >
            <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/>
            </svg>
            Wake up
          </button>
        )}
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
        onSettings={() => setShowSettings(true)}
        hasData={hasData}
        mode={mode}
        onModeChange={setMode}
        settings={settings}
      />

      {!hasData && (
        <EmptyState onLoad={() => document.querySelector('input[type="file"]').click()} />
      )}

      {hasData && mode === 'manager' && (
        <MonthManager allTx={allTx} onAdd={handleAddManual} />
      )}

      {hasData && mode === 'dashboard' && (
        <>
          <MonthProgress allTx={allTx} settings={settings} />
          <StatCards stats={stats} />
          <CardBreakdown data={filteredTx} settings={settings} />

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
            settings={settings}
          />
        </>
      )}

      {showShare && <ShareModal filteredTx={filteredTx} onClose={() => setShowShare(false)} />}
      {showSettings && (
        <SettingsModal
          settings={settings}
          onSave={handleSettingsSave}
          onClose={() => setShowSettings(false)}
        />
      )}

      <Toast key={toastKey} message={toastMsg} />
    </>
  );
}
