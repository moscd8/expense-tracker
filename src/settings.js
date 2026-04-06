const SETTINGS_KEY = 'expense_settings_v1';

export const DEFAULT_SETTINGS = {
  cardEncrypt: true,
  cardShift: 1,    // each digit incremented by this amount (mod 10)
  billingDay: 6,   // billing period starts on this day of the month
};

export function loadSettings() {
  try {
    return { ...DEFAULT_SETTINGS, ...JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}') };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(s) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
}

// Returns masked card digits, e.g. "1234" → "2345" with shift=1
export function maskCard(card, settings) {
  if (!settings.cardEncrypt) return card;
  const shift = settings.cardShift || 1;
  return card.split('').map(ch => {
    const d = parseInt(ch, 10);
    return isNaN(d) ? ch : String((d + shift) % 10);
  }).join('');
}
