/** Gemini model IDs used across the app */
export const MODELS = {
  /** Default — fast, general-purpose responses */
  default: "gemini-3-flash-preview",
  /** Complex clinical reasoning, drug interactions, multi-morbidity */
  complex: "gemini-3.1-pro-preview",
  /** Low-cost simple FAQs (intent-classified) */
  faq: "gemini-3.1-flash-lite",
  /** Voice agent — low-latency lite model */
  voice: "gemini-3.1-flash-lite-preview",
} as const;

export type ModelTier = keyof typeof MODELS;

/** System prompt for the lightweight intent classifier.
 *  Runs on MODELS.default. Output must be exactly one word. */
export const CLASSIFIER_SYSTEM_PROMPT = `You are a medical intent classifier for a Hajj & Umrah pilgrim health assistant.

Classify the user message as exactly one of:
- faq      → Simple factual question with a clear textbook answer (what is heat stroke, basic hydration tips, what ORS is, common vaccine names, etc.)
- complex  → Requires careful clinical reasoning: multiple comorbidities, drug interactions, serious symptom differential, dosing adjustments, insulin management, cardiac or neurological symptoms, or complex chronic disease management during pilgrimage
- general  → Everything else: moderate health questions, wellness advice, greetings, platform questions, requests the assistant should decline

IMPORTANT: Default to "general" when unsure. Only use "complex" for genuinely multi-factor clinical scenarios. Only use "faq" for truly simple one-answer questions.

Reply with ONLY one word: faq, general, or complex.`;
