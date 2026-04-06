import * as XLSX from 'xlsx';
import { catInfo, CARD_REGISTRY } from './constants.js';

export const LS_KEY = 'expense_dashboard_v1';

// ── Formatters ───────────────────────────────────────────────
export const fmt = n => '₪' + Math.round(n).toLocaleString('en-US');
export const fmtD = n => '₪' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const fmtDate = d => d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
export const fmtShortDate = d => d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });

// ── Date helpers ─────────────────────────────────────────────
export function parseDate(s) {
  const [d, m, y] = s.split('-');
  return new Date(+y, +m - 1, +d);
}

export function monthKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function monthLabel(key) {
  const [y, m] = key.split('-');
  return new Date(+y, +m - 1, 1).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
}

// Billing-period month key: the YYYY-MM when the period *starts*
export function billingMonthKey(date, billingDay = 6) {
  const d = date.getDate(), m = date.getMonth(), y = date.getFullYear();
  if (d >= billingDay) return `${y}-${String(m + 1).padStart(2, '0')}`;
  const prev = new Date(y, m - 1, 1);
  return `${prev.getFullYear()}-${String(prev.getMonth() + 1).padStart(2, '0')}`;
}

// Human-readable label for a billing period key, e.g. "6 Mar – 5 Apr 2026"
export function billingMonthLabel(key, billingDay = 6) {
  const [y, m] = key.split('-').map(Number);
  const start = new Date(y, m - 1, billingDay);
  const end   = new Date(y, m, billingDay - 1);
  const f = d => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  return `${f(start)} – ${f(end)} ${end.getFullYear()}`;
}

// Returns {start, end} Date objects for the current billing period
export function currentBillingPeriod(billingDay = 6) {
  const today = new Date();
  const d = today.getDate(), m = today.getMonth(), y = today.getFullYear();
  if (d >= billingDay) {
    return { start: new Date(y, m, billingDay), end: new Date(y, m + 1, billingDay - 1) };
  }
  return { start: new Date(y, m - 1, billingDay), end: new Date(y, m, billingDay - 1) };
}

// ── Build transaction object ─────────────────────────────────
export function makeTx([dateStr, merchant, categoryHeb, card, amount, isStanding]) {
  const date = parseDate(dateStr);
  const info = catInfo(categoryHeb);
  return {
    date,
    dateStr,
    merchant,
    categoryHeb,
    category: info.en,
    color: info.color,
    card,
    amount,
    isStanding: !!isStanding,
  };
}

// ── CSV line parser ──────────────────────────────────────────
export function parseCSVLine(line) {
  const fields = [];
  let cur = '', inQ = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQ && line[i + 1] === '"') { cur += '"'; i++; }
      else inQ = !inQ;
    } else if (ch === ',' && !inQ) {
      fields.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  fields.push(cur.trim());
  return fields;
}

// ── Max CSV parser ───────────────────────────────────────────
export function parseMaxCSV(text) {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/);

  // Extract card registry from line 1 (index 1)
  const cardLine = (lines[1] || '').replace(/"/g, '');
  const colorPool = ['#7c6aff', '#06d6a0', '#ffd166', '#ff6b9d'];
  cardLine.split(',').forEach(part => {
    const m = part.trim().match(/^(\d{4})[- ](.+)$/);
    if (m && !CARD_REGISTRY[m[1]]) {
      const prod = m[2].trim();
      CARD_REGISTRY[m[1]] = {
        company: 'Max',
        product: prod.charAt(0).toUpperCase() + prod.slice(1),
        color: colorPool[Object.keys(CARD_REGISTRY).length % colorPool.length],
      };
    }
  });

  // Find header row containing "תאריך עסקה"
  let dataStart = -1;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].includes('תאריך עסקה')) { dataStart = i + 1; break; }
  }
  if (dataStart === -1) return [];

  const txs = [];
  for (let i = dataStart; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) break;
    if (line.startsWith('סך')) break;
    const f = parseCSVLine(line);
    if (f.length < 6) continue;
    const dateStr = f[0].trim();
    if (!/^\d{2}-\d{2}-\d{4}$/.test(dateStr)) continue;
    const merchant = f[1].trim();
    const categoryHeb = f[2].trim();
    const card = f[3].trim();
    const amount = parseFloat(f[5]) || 0;
    const notes = (f[10] || '').trim();
    const isStanding = notes.includes('הוראת קבע');
    if (!merchant || !amount) continue;
    txs.push([dateStr, merchant, categoryHeb, card, amount, isStanding]);
  }
  return txs;
}

// ── Max XLSX parser ──────────────────────────────────────────
export function parseMaxXLSX(buffer) {
  const wb = XLSX.read(new Uint8Array(buffer), { type: 'array', codepage: 1255 });
  const sheet = wb.Sheets[wb.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, raw: false, defval: '' });

  // Extract card info from row 1 (same position as CSV)
  const cardLine = (rows[1] || []).join(',');
  const colorPool = ['#7c6aff', '#06d6a0', '#ffd166', '#ff6b9d'];
  cardLine.split(',').forEach(part => {
    const m = part.trim().match(/^(\d{4})[- ](.+)$/);
    if (m && !CARD_REGISTRY[m[1]]) {
      const prod = m[2].trim();
      CARD_REGISTRY[m[1]] = {
        company: 'Max',
        product: prod.charAt(0).toUpperCase() + prod.slice(1),
        color: colorPool[Object.keys(CARD_REGISTRY).length % colorPool.length],
      };
    }
  });

  // Find header row containing "תאריך עסקה"
  let dataStart = -1;
  for (let i = 0; i < rows.length; i++) {
    if (rows[i].some(c => String(c).includes('תאריך עסקה'))) {
      dataStart = i + 1;
      break;
    }
  }
  if (dataStart === -1) return [];

  const txs = [];
  for (let i = dataStart; i < rows.length; i++) {
    const f = rows[i];
    if (!f || !f.length) break;
    const dateStr = String(f[0] || '').trim();
    if (!dateStr) break;
    if (dateStr.startsWith('סך')) break;
    if (!/^\d{2}-\d{2}-\d{4}$/.test(dateStr)) continue;
    const merchant    = String(f[1] || '').trim();
    const categoryHeb = String(f[2] || '').trim();
    const card        = String(f[3] || '').trim();
    const amount      = parseFloat(String(f[5] || '0').replace(/[^\d.]/g, '')) || 0;
    const notes       = String(f[10] || '').trim();
    const isStanding  = notes.includes('הוראת קבע');
    if (!merchant || !amount) continue;
    txs.push([dateStr, merchant, categoryHeb, card, amount, isStanding]);
  }
  return txs;
}

// ── Encoding detection ───────────────────────────────────────
export function decodeBuffer(buffer) {
  const bytes = new Uint8Array(buffer);
  // UTF-8 BOM (EF BB BF)
  if (bytes[0] === 0xEF && bytes[1] === 0xBB && bytes[2] === 0xBF)
    return new TextDecoder('utf-8').decode(buffer);
  // UTF-16 LE BOM (FF FE)
  if (bytes[0] === 0xFF && bytes[1] === 0xFE)
    return new TextDecoder('utf-16le').decode(buffer);
  // Try UTF-8 — if it contains Hebrew (U+05xx) it's valid UTF-8
  const utf8 = new TextDecoder('utf-8').decode(buffer);
  if (/[\u0590-\u05FF]/.test(utf8)) return utf8;
  // Fallback: Windows-1255 (legacy Hebrew encoding)
  try { return new TextDecoder('windows-1255').decode(buffer); } catch (_) {}
  // Last resort: latin-1 passthrough
  return new TextDecoder('iso-8859-1').decode(buffer);
}

// ── localStorage persistence ─────────────────────────────────
export function saveToStorage(allTx) {
  const rows = allTx.map(t => [t.dateStr, t.merchant, t.categoryHeb, t.card, t.amount, t.isStanding]);
  localStorage.setItem(LS_KEY, JSON.stringify(rows));
}

export function loadFromStorage() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return [];
    return JSON.parse(raw).map(makeTx);
  } catch (e) {
    return [];
  }
}
