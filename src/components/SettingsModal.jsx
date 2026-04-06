import React, { useState } from 'react';
import { DEFAULT_SETTINGS, maskCard } from '../settings.js';

export default function SettingsModal({ settings, onSave, onClose }) {
  const [local, setLocal] = useState({ ...settings });

  function set(key, val) {
    setLocal(s => ({ ...s, [key]: val }));
  }

  const previewCard = maskCard('1234', local);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal settings-modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">Settings</div>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        {/* ── Card encryption ── */}
        <div className="settings-section">
          <div className="settings-section-title">Card Number Privacy</div>
          <div className="settings-row">
            <label className="settings-label">
              Encrypt card digits
              <span className="settings-hint">Obfuscates the last 4 digits shown throughout the app</span>
            </label>
            <button
              className={`toggle-btn${local.cardEncrypt ? ' toggle-on' : ''}`}
              onClick={() => set('cardEncrypt', !local.cardEncrypt)}
            >
              <span className="toggle-knob" />
            </button>
          </div>

          {local.cardEncrypt && (
            <div className="settings-row">
              <label className="settings-label">
                Digit shift amount
                <span className="settings-hint">Each digit is incremented by this value (mod 10)</span>
              </label>
              <div className="settings-num">
                <button onClick={() => set('cardShift', Math.max(1, local.cardShift - 1))}>−</button>
                <span>{local.cardShift}</span>
                <button onClick={() => set('cardShift', Math.min(9, local.cardShift + 1))}>+</button>
              </div>
            </div>
          )}

          <div className="settings-preview">
            <span className="settings-preview-label">Preview:</span>
            <span className="settings-preview-val">
              ···{local.cardEncrypt ? previewCard : '1234'}
            </span>
            {local.cardEncrypt && (
              <span className="settings-preview-hint">← original: ···1234</span>
            )}
          </div>
        </div>

        {/* ── Billing period ── */}
        <div className="settings-section">
          <div className="settings-section-title">Billing Period</div>
          <div className="settings-row">
            <label className="settings-label">
              Cycle start day
              <span className="settings-hint">
                Periods run from day {local.billingDay} to day {local.billingDay - 1} of next month
              </span>
            </label>
            <div className="settings-num">
              <button onClick={() => set('billingDay', Math.max(1, local.billingDay - 1))}>−</button>
              <span>{local.billingDay}</span>
              <button onClick={() => set('billingDay', Math.min(28, local.billingDay + 1))}>+</button>
            </div>
          </div>
          <div className="settings-preview">
            <span className="settings-preview-label">Current period:</span>
            <span className="settings-preview-val">{currentPeriodLabel(local.billingDay)}</span>
          </div>
        </div>

        <div className="settings-actions">
          <button className="settings-reset" onClick={() => setLocal({ ...DEFAULT_SETTINGS })}>
            Reset to defaults
          </button>
          <button className="settings-save" onClick={() => { onSave(local); onClose(); }}>
            Save
          </button>
        </div>
      </div>
    </div>
  );
}

function currentPeriodLabel(billingDay) {
  const today = new Date();
  const d = today.getDate(), m = today.getMonth(), y = today.getFullYear();
  let start, end;
  if (d >= billingDay) {
    start = new Date(y, m, billingDay);
    end   = new Date(y, m + 1, billingDay - 1);
  } else {
    start = new Date(y, m - 1, billingDay);
    end   = new Date(y, m, billingDay - 1);
  }
  const f = date => date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  return `${f(start)} – ${f(end)}`;
}
