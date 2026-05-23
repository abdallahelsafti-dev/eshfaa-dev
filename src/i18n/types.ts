export const LOCALES = ["ar", "en", "ur", "hi", "id", "tr", "fr", "bn"] as const;
export type Locale = (typeof LOCALES)[number];

export const LOCALE_META: Record<Locale, { label: string; native: string; dir: "ltr" | "rtl"; flag: string }> = {
  ar: { label: "Arabic", native: "العربية", dir: "rtl", flag: "🇸🇦" },
  en: { label: "English", native: "English", dir: "ltr", flag: "🇬🇧" },
  ur: { label: "Urdu", native: "اردو", dir: "rtl", flag: "🇵🇰" },
  hi: { label: "Hindi", native: "हिन्दी", dir: "ltr", flag: "🇮🇳" },
  id: { label: "Bahasa", native: "Bahasa Indonesia", dir: "ltr", flag: "🇮🇩" },
  tr: { label: "Turkish", native: "Türkçe", dir: "ltr", flag: "🇹🇷" },
  fr: { label: "French", native: "Français", dir: "ltr", flag: "🇫🇷" },
  bn: { label: "Bengali", native: "বাংলা", dir: "ltr", flag: "🇧🇩" },
};

export type UIDict = {
  brand: { name: string; tagline: string };
  nav: { home: string; library: string; assistant: string; voice: string; services: string; about: string; contact: string; profile: string; partners: string };
  cta: { askAssistant: string; whatsapp: string; callEmergency: string; explore: string; readMore: string; downloadPdf: string };
  home: {
    heroEyebrow: string;
    heroTitle: string;
    heroSubtitle: string;
    trustLine: string;
    topicsTitle: string;
    topicsSubtitle: string;
    aiTitle: string;
    aiSubtitle: string;
    servicesTitle: string;
    servicesSubtitle: string;
  };
  topic: { keyPoints: string; tips: string; redFlags: string; sources: string; closing: string; askAi: string };
  emergency: { title: string; subtitle: string; saudi: string; redCrescent: string; unified: string };
  assistant: {
    title: string;
    subtitle: string;
    placeholder: string;
    newConversation: string;
    suggestions: string[];
    disclaimer: string;
    thinking: string;
    modelFast: string;
    modelDeep: string;
  };
  voice: {
    title: string;
    subtitle: string;
    start: string;
    stop: string;
    idle: string;
    connecting: string;
    listening: string;
    speaking: string;
    hint: string;
    tagArabic: string;
    tagLowLatency: string;
    tagInterruption: string;
    whatsappCta: string;
    credibility: string;
    elderlyHint: string;
    testButton: string;
    testRunning: string;
    testMic: string;
    testToken: string;
    testReady: string;
    testFailed: string;
    fallbackTitle: string;
    fallbackHint: string;
    useTextChat: string;
    speakerOn: string;
    speakerOff: string;
    unsupported: string;
    tagBrowserNative: string;
    tagPrivate: string;
    backToChat: string;
    tryVoice: string;
    tryVoiceDesc: string;
  };
  services: { title: string; subtitle: string; items: { title: string; desc: string }[] };
  about: { title: string; subtitle: string; body: string };
  contact: { title: string; subtitle: string };
  footer: { rights: string; medicalReview: string };
  partners: {
    homeTitle: string;
    homeSubtitle: string;
    pageTitle: string;
    pageSubtitle: string;
    pageBody: string;
    ctaButton: string;
    ctaHint: string;
    visitWebsite: string;
  };
  usage: {
    title: string;
    tier: string;
    tierAnon: string;
    tierFree: string;
    tierMonthly: string;
    tierAnnual: string;
    tierLifetime: string;
    tokens: string;
    voice: string;
    today: string;
    thisMonth: string;
    capReached: string;
    upgrade: string;
    topup: string;
    topupCta: string;
    unlimited: string;
    refreshIn: string;
    // Topup bundle UI
    bundleSingleTitle: string;
    bundleTripleTitle: string;
    bundleMegaTitle: string;
    bundleSingleSubtitle: string;
    bundleTripleSubtitle: string;
    bundleMegaSubtitle: string;
    bundleMostPopular: string;
    bundleBestValue: string;
    bundleSave: string;
    bundleBuy: string;
    bundlePreparing: string;
    bundleHeader: string;
    bundleSubheader: string;
    bundleCancelHint: string;
    bundleCancelLink: string;
  };
  auth: {
    signOut: string;
    signIn: {
      title: string; subtitle: string; email: string; password: string;
      submit: string; submitting: string; or: string; noAccount: string; createOne: string;
    };
    register: {
      title: string; subtitle: string; fullName: string; namePlaceholder: string;
      submit: string; submitting: string; haveAccount: string; signInLink: string;
      profileTitle: string; profileSubtitle: string; skip: string; save: string; saving: string;
      forMyself: string; forFamily: string;
      age: string; gender: string; male: string; female: string;
      location: string; locationPlaceholder: string;
      emergencyContact: string; emergencyPlaceholder: string;
      conditions: string; healthy: string; diabetes: string; diabetesType: string;
      type1: string; type2: string; onInsulin: string;
      hypertension: string; respiratory: string; kidney: string; pregnant: string;
      mobility: string; independent: string; cane: string; wheelchair: string;
      medications: string; medicationsPlaceholder: string;
      allergies: string; allergiesPlaceholder: string;
      insurance: string; insuranceNone: string; insuranceNational: string;
      insurancePrivate: string; insuranceTravel: string; insuranceCompany: string;
      // ── Mandatory verification fields ────────────────────────────────────
      verificationTitle: string;
      verificationSubtitle: string;
      nationalId: string;
      nationalIdPlaceholder: string;
      nationalIdInvalid: string;
      nationalIdTaken: string;
      insuranceCompanyName: string;
      insuranceCompanyPlaceholder: string;
      policyNumber: string;
      policyNumberPlaceholder: string;
      policyTaken: string;
      profileIncompleteHint: string;
      completeProfile: string;
    };
  };
};
