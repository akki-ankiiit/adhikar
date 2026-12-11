import { createContext, useContext } from "react";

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
  "nav.support": "Help and support",
  "nav.calculator": "Material calculator",
  "auth.welcome": "Welcome to Adhikar",
  "auth.enterMobile": "Enter your mobile number to get started.",
  "auth.mobile": "Mobile number",
  "auth.continue": "Continue",
  "auth.verify": "Verify your number",
  "auth.verifyBtn": "Verify",
  "auth.change": "Change number",
  "auth.resend": "Resend code",
  "auth.roleTitle": "What best describes you?",
  "auth.roleSub": "We'll personalise Adhikar for your profession.",
  "home.available": "Available points",
  "home.cashValue": "Cash value",
  "home.scan": "Scan product",
  "home.redeem": "Redeem cash",
  "role.contractor": "Contractor",
  "role.architect": "Interior architect or engineer",
  "role.mason": "Mason",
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
  "auth.enterMobile": "शुरू करने के लिए अपना मोबाइल नंबर डालें।",
  "auth.mobile": "मोबाइल नंबर",
  "auth.continue": "आगे बढ़ें",
  "auth.verify": "अपना नंबर सत्यापित करें",
  "auth.verifyBtn": "सत्यापित करें",
  "auth.change": "नंबर बदलें",
  "auth.resend": "कोड फिर से भेजें",
  "auth.roleTitle": "आप क्या काम करते हैं?",
  "auth.roleSub": "हम अधिकार को आपके काम के अनुसार बनाएँगे।",
  "home.available": "उपलब्ध पॉइंट",
  "home.cashValue": "नकद मूल्य",
  "home.scan": "उत्पाद स्कैन करें",
  "home.redeem": "नकद लें",
  "role.contractor": "कॉन्ट्रैक्टर",
  "role.architect": "इंटीरियर आर्किटेक्ट या इंजीनियर",
  "role.mason": "मिस्त्री",
};

const dictionaries = { en, hi };

export function translate(lang, key, fallback) {
  return dictionaries[lang]?.[key] ?? en[key] ?? fallback ?? key;
}

export const LangContext = createContext("en");

export function useT() {
  const lang = useContext(LangContext);
  return (key, fallback) => translate(lang, key, fallback);
}

export const LANGUAGES = [
  { id: "en", label: "English" },
  { id: "hi", label: "हिन्दी" },
];
