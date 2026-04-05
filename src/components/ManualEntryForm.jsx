import React, { useState, useEffect, useMemo } from 'react';
import { makeTx, fmt, monthKey } from '../utils.js';
import { catInfo, CAT_MAP } from '../constants.js';
import { dbInsert } from '../db.js';

function todayStr() {
  const d = new Date();
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
}

export default function ManualEntryForm({ allTx, prefill, onAdd, onClearPrefill }) {
  const emptyForm = {
    dateStr: todayStr(),
    merchant: '',
    categoryHeb: Object.keys(CAT_MAP)[0],
    card: '',
    amount: '',
    isStanding: false,
  };

  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  // Apply prefill when it changes
  useEffect(() => {
    if (prefill) {
      setForm(prev => ({
        ...prev,
        merchant: prefill.merchant || prev.merchant,
        categoryHeb: prefill.categoryHeb || prev.categoryHeb,
        card: prefill.card || prev.card,
        amount: prefill.typicalAmount ? String(Math.round(prefill.typicalAmount)) : prev.amount,
        isStanding: true,
      }));
      setErrors({});
    }
  }, [prefill]);

  // Known merchants for datalist
  const knownMerchants = useMemo(() => {
    const s = new Set(allTx.map(t => t.merchant));
    return [...s].sort();
  }, [allTx]);

  // Known cards for select
  const knownCards = useMemo(() => {
    const s = new Set(allTx.map(t => t.card).filter(Boolean));
    return [...s].sort();
  }, [allTx]);

  function set(field, val) {
    setForm(prev => ({ ...prev, [field]: val }));
    if (errors[field]) setErrors(prev => ({ ...prev, [field]: null }));
  }

  function validate() {
    const e = {};
    if (!form.dateStr || !/^\d{2}-\d{2}-\d{4}$/.test(form.dateStr)) {
      e.dateStr = 'Enter date as DD-MM-YYYY';
    }
    if (!form.merchant.trim()) e.merchant = 'Merchant is required';
    if (!form.categoryHeb) e.categoryHeb = 'Select a category';
    if (!form.card.trim()) e.card = 'Card number is required';
    const amt = parseFloat(form.amount);
    if (!form.amount || isNaN(amt) || amt <= 0) e.amount = 'Enter a valid positive amount';
    return e;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }

    setSubmitting(true);
    try {
      const tx = makeTx([
        form.dateStr,
        form.merchant.trim(),
        form.categoryHeb,
        form.card.trim(),
        parseFloat(form.amount),
        form.isStanding,
      ]);
      await dbInsert([tx]);
      onAdd(tx);
      setSuccess(true);
      setForm(emptyForm);
      setErrors({});
      if (prefill) onClearPrefill();
      setTimeout(() => setSuccess(false), 2000);
    } catch (err) {
      setErrors({ submit: `Save failed: ${err.message}` });
    } finally {
      setSubmitting(false);
    }
  }

  function handleClearPrefill() {
    setForm(emptyForm);
    setErrors({});
    if (onClearPrefill) onClearPrefill();
  }

  const info = catInfo(form.categoryHeb);

  return (
    <div className="entry-form">
      <div className="entry-form-header">
        <div className="entry-form-title">
          <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path d="M12 5v14M5 12h14" />
          </svg>
          Manual Entry
        </div>
        {prefill && (
          <button className="prefill-clear-btn" onClick={handleClearPrefill} type="button">
            Clear prefill
          </button>
        )}
      </div>

      {prefill && (
        <div className="prefill-banner">
          Pre-filled from recurring: <strong>{prefill.merchant}</strong>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <div className="form-row">
          <div className="form-field">
            <label className="form-label">Date <span className="form-hint">(DD-MM-YYYY)</span></label>
            <input
              className={`form-input${errors.dateStr ? ' form-input-error' : ''}`}
              type="text"
              placeholder="DD-MM-YYYY"
              value={form.dateStr}
              onChange={e => set('dateStr', e.target.value)}
            />
            {errors.dateStr && <span className="form-error">{errors.dateStr}</span>}
          </div>

          <div className="form-field">
            <label className="form-label">Amount (₪)</label>
            <input
              className={`form-input${errors.amount ? ' form-input-error' : ''}`}
              type="number"
              min="0"
              step="0.01"
              placeholder="0.00"
              value={form.amount}
              onChange={e => set('amount', e.target.value)}
            />
            {errors.amount && <span className="form-error">{errors.amount}</span>}
          </div>
        </div>

        <div className="form-field">
          <label className="form-label">Merchant</label>
          <input
            className={`form-input${errors.merchant ? ' form-input-error' : ''}`}
            type="text"
            list="merchant-list"
            placeholder="e.g. Rami Levy"
            value={form.merchant}
            onChange={e => set('merchant', e.target.value)}
          />
          <datalist id="merchant-list">
            {knownMerchants.map(m => <option key={m} value={m} />)}
          </datalist>
          {errors.merchant && <span className="form-error">{errors.merchant}</span>}
        </div>

        <div className="form-row">
          <div className="form-field">
            <label className="form-label">Category</label>
            <select
              className={`form-select${errors.categoryHeb ? ' form-input-error' : ''}`}
              value={form.categoryHeb}
              onChange={e => set('categoryHeb', e.target.value)}
            >
              {Object.entries(CAT_MAP).map(([heb, { en }]) => (
                <option key={heb} value={heb}>{en} — {heb}</option>
              ))}
            </select>
            {errors.categoryHeb && <span className="form-error">{errors.categoryHeb}</span>}
          </div>

          <div className="form-field">
            <label className="form-label">Card (last 4 digits)</label>
            {knownCards.length > 0 ? (
              <select
                className={`form-select${errors.card ? ' form-input-error' : ''}`}
                value={form.card}
                onChange={e => set('card', e.target.value)}
              >
                <option value="">Select card…</option>
                {knownCards.map(c => <option key={c} value={c}>••••{c}</option>)}
              </select>
            ) : (
              <input
                className={`form-input${errors.card ? ' form-input-error' : ''}`}
                type="text"
                maxLength={4}
                placeholder="1234"
                value={form.card}
                onChange={e => set('card', e.target.value)}
              />
            )}
            {errors.card && <span className="form-error">{errors.card}</span>}
          </div>
        </div>

        <label className="form-toggle-row">
          <input
            type="checkbox"
            checked={form.isStanding}
            onChange={e => set('isStanding', e.target.checked)}
          />
          <span className="form-toggle-label">Recurring charge (הוראת קבע)</span>
        </label>

        {errors.submit && <div className="form-submit-error">{errors.submit}</div>}

        <button
          type="submit"
          className={`submit-btn${submitting ? ' submit-btn-loading' : ''}${success ? ' submit-btn-success' : ''}`}
          disabled={submitting || success}
        >
          {success ? (
            <>
              <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                <polyline points="20 6 9 17 4 12" />
              </svg>
              Saved!
            </>
          ) : submitting ? (
            'Saving…'
          ) : (
            <>
              <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2z" />
                <polyline points="17 21 17 13 7 13 7 21" />
                <polyline points="7 3 7 8 15 8" />
              </svg>
              Save Transaction
            </>
          )}
        </button>
      </form>
    </div>
  );
}
