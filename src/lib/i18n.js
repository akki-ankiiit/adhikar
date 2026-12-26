import { createContext, useContext, useMemo } from "react";

/**
 * Minimal i18n layer. Strings live in dictionaries keyed by meaning, so Hindi
 * can be completed without touching screens. Missing keys fall back to English,
 * then to the key's default passed by the caller.
 */
const en = {
  "nav.home": "Home",
  "nav.rewards": "Rewards",
  "nav.business": "Business",
  "nav.team": "Team",
  "nav.profile": "Profile",
  "nav.products": "Products",
  "nav.scan": "Scan",
  "nav.wallet": "Wallet",
  "nav.more": "More",
  "nav.points": "Points history",
  "nav.claims": "My claims",
  "nav.notifications": "Notifications",
  "nav.support": "Help",
  "nav.calculator": "Calculator",
  "auth.welcome": "Welcome to Adhikar",
  "auth.enterMobile": "Enter your mobile number",
  "auth.mobile": "Mobile number",
  "auth.continue": "Continue",
  "auth.verify": "Enter OTP",
  "auth.verifyBtn": "Verify",
  "auth.change": "Change number",
  "auth.resend": "Resend code",
  "auth.roleTitle": "What do you do?",
  "auth.roleSub": "We'll tailor the app for you",
  "grout.title": "Grout calculator",
  "grout.subtitle": "Estimate the grout required for your project.",
  "grout.calculate": "Calculate grout",
  "home.available": "Available points",
  "home.cashValue": "Cash value",
  "home.scan": "Scan coupon",
  "home.redeem": "Redeem cash",
  "role.contractor": "Contractor",
  "role.architect": "Interior architect or engineer",
  "role.mason": "Mistri",
};

const hi = {
  "nav.home": "होम",
  "nav.rewards": "रिवॉर्ड",
  "nav.business": "बिज़नेस",
  "nav.team": "टीम",
  "nav.profile": "प्रोफ़ाइल",
  "nav.products": "उत्पाद",
  "nav.scan": "स्कैन",
  "nav.wallet": "वॉलेट",
  "nav.more": "और",
  "nav.points": "पॉइंट इतिहास",
  "nav.claims": "मेरे क्लेम",
  "nav.notifications": "सूचनाएँ",
  "nav.support": "मदद",
  "nav.calculator": "सामग्री कैलकुलेटर",
  "auth.welcome": "अधिकार में आपका स्वागत है",
  "auth.enterMobile": "अपना मोबाइल नंबर डालें",
  "auth.mobile": "मोबाइल नंबर",
  "auth.continue": "आगे बढ़ें",
  "auth.verify": "OTP डालें",
  "auth.verifyBtn": "सत्यापित करें",
  "auth.change": "नंबर बदलें",
  "auth.resend": "कोड फिर से भेजें",
  "auth.roleTitle": "आप क्या काम करते हैं?",
  "auth.roleSub": "हम अधिकार को आपके काम के अनुसार बनाएँगे।",
  "grout.title": "ग्राउट कैलकुलेटर",
  "grout.subtitle": "अपने प्रोजेक्ट के लिए ज़रूरी ग्राउट का अनुमान लगाएँ।",
  "grout.calculate": "ग्राउट निकालें",
  "home.available": "उपलब्ध पॉइंट",
  "home.cashValue": "नकद मूल्य",
  "home.scan": "कूपन स्कैन करें",
  "home.redeem": "नकद लें",
  "role.contractor": "कॉन्ट्रैक्टर",
  "role.architect": "इंटीरियर आर्किटेक्ट या इंजीनियर",
  "role.mason": "मिस्त्री",
};

// Phrase dictionaries live in ./locales/<lang>/*.js, one file per area of the app, and are merged here.
// A phrase is looked up by its English text, so screens read naturally: t("Scan product").
// Entries may hold {name} placeholders; they also match strings that already had their values filled in
// (for example the server's "₹4,000 sent" matches "₹{amount} sent").
const phraseFiles = typeof process !== 'undefined' && process.versions?.node && !import.meta.env ? {} : import.meta.glob("./locales/hi/*.js", { eager: true });
const hiPhrases = Object.assign({}, ...Object.values(phraseFiles).map((m) => m.default));

const dictionaries = { en, hi: { ...hi, ...hiPhrases } };

let current = "en";

/** Called by the app shell, so helpers outside React (formatters, validators, API errors) follow the language */
export function setLanguage(lang) {
  current = dictionaries[lang] ? lang : "en";
}
/** The merged phrase dictionary for a language, for tests and tooling */
export function getDictionary(lang) {
  return dictionaries[lang] || {};
}
export function getLanguage() {
  return current;
}

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const patternCache = {};

function patternsFor(lang) {
  if (!patternCache[lang]) {
    patternCache[lang] = Object.keys(dictionaries[lang] || {})
      .filter((k) => k.includes("{"))
      .map((key) => {
        const names = [];
        const source = key
          .split(/(\{\w+\})/)
          .map((part) => {
            const m = part.match(/^\{(\w+)\}$/);
            if (m) {
              names.push(m[1]);
              return "(.+?)";
            }
            return escapeRe(part);
          })
          .join("");
        return { key, names, re: new RegExp(`^${source}$`) };
      });
  }
  return patternCache[lang];
}

function fill(text, vars) {
  return vars ? text.replace(/\{(\w+)\}/g, (m, k) => (vars[k] != null ? vars[k] : m)) : text;
}

function matchPattern(lang, text) {
  for (const p of patternsFor(lang)) {
    const m = text.match(p.re);
    if (m) {
      const vars = {};
      p.names.forEach((n, i) => (vars[n] = m[i + 1]));
      return fill(dictionaries[lang][p.key], vars);
    }
  }
  return null;
}

/**
 * translate(lang, "Scan product")
 * translate(lang, "{n} points left", { n: 1500 })
 * translate(lang, "nav.home", "Home")   // older style: a key with an English fallback
 * Anything without an entry is shown in English, so a missing translation never breaks a screen.
 */
export function translate(lang, key, extra) {
  const vars = extra && typeof extra === "object" ? extra : undefined;
  const fallback = typeof extra === "string" ? extra : undefined;
  if (key == null || key === "") return key;
  const text = String(key);
  const dict = dictionaries[lang];
  let out = dict && Object.hasOwn(dict, text) ? dict[text] : undefined;
  if (out == null && lang !== "en" && dict) out = matchPattern(lang, text);
  if (out == null) out = en[text] ?? fallback ?? text;
  return fill(out, vars);
}

/** Translate into the current language, for code that isn't a component */
export function tr(key, extra) {
  return translate(current, key, extra);
}

export const LangContext = createContext("en");

export function useT() {
  const lang = useContext(LangContext);
  return useMemo(() => (key, extra) => translate(lang, key, extra), [lang]);
}

export const LANGUAGES = [
  { id: "en", label: "English" },
  { id: "hi", label: "हिन्दी" },
];
