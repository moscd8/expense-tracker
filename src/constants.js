export const CAT_MAP = {
  "אופנה":                { en: "Fashion",          color: "#ff6b9d" },
  "מזון וצריכה":           { en: "Food & Grocery",   color: "#ffd166" },
  "מסעדות, קפה וברים":    { en: "Dining Out",       color: "#ff8c42" },
  "תחבורה ורכבים":        { en: "Transport",        color: "#06d6a0" },
  "דלק, חשמל וגז":        { en: "Fuel & Energy",    color: "#4cc9f0" },
  "שירותי תקשורת":        { en: "Telecom",          color: "#b06dff" },
  "ביטוח":                 { en: "Insurance",        color: "#e63946" },
  "רפואה ובתי מרקחת":     { en: "Medical",          color: "#2dc653" },
  "עיצוב הבית":            { en: "Home & Furniture", color: "#f4a261" },
  "קוסמטיקה וטיפוח":      { en: "Beauty & Care",    color: "#ff85ea" },
  "העברת כספים":           { en: "Transfers",        color: "#4db8ff" },
  "שונות":                 { en: "Miscellaneous",    color: "#8892b0" },
};

export function catInfo(heb) {
  return CAT_MAP[heb] || { en: heb, color: "#8892b0" };
}

export const DEFAULT_CARDS = {
  "1712": { company: "Max", product: "Executive", color: "#7c6aff" },
  "0496": { company: "Max", product: "Executive", color: "#06d6a0" },
  "8029": { company: "Max", product: "Premium",   color: "#ffd166" },
};

// Mutable card registry (starts as copy of DEFAULT_CARDS, extended by CSV parsing)
export const CARD_REGISTRY = { ...DEFAULT_CARDS };

export function cardInfo(last4) {
  return CARD_REGISTRY[last4] || { company: "Max", product: "Card", color: "#8892b0" };
}
