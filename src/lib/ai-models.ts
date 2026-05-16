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
- faq      → Simple factual question (basic health tips, definitions, when to drink ORS, what is heat stroke, etc.)
- complex  → Requires clinical reasoning: multiple comorbidities, drug interactions, serious symptom differential, dosing adjustments, or complex chronic disease management
- general  → Everything else (general wellness, moderate questions, greetings)

Reply with ONLY one word: faq, general, or complex.`;
