import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

// ── Better Auth required tables ───────────────────────────────────────────────

export const user = sqliteTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: integer("emailVerified", { mode: "boolean" }).notNull().default(false),
  image: text("image"),
  createdAt: integer("createdAt", { mode: "timestamp" }).notNull(),
  updatedAt: integer("updatedAt", { mode: "timestamp" }).notNull(),
});

export const session = sqliteTable("session", {
  id: text("id").primaryKey(),
  expiresAt: integer("expiresAt", { mode: "timestamp" }).notNull(),
  token: text("token").notNull().unique(),
  createdAt: integer("createdAt", { mode: "timestamp" }).notNull(),
  updatedAt: integer("updatedAt", { mode: "timestamp" }).notNull(),
  ipAddress: text("ipAddress"),
  userAgent: text("userAgent"),
  userId: text("userId")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
});

export const account = sqliteTable("account", {
  id: text("id").primaryKey(),
  accountId: text("accountId").notNull(),
  providerId: text("providerId").notNull(),
  userId: text("userId")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("accessToken"),
  refreshToken: text("refreshToken"),
  idToken: text("idToken"),
  accessTokenExpiresAt: integer("accessTokenExpiresAt", { mode: "timestamp" }),
  refreshTokenExpiresAt: integer("refreshTokenExpiresAt", { mode: "timestamp" }),
  scope: text("scope"),
  password: text("password"),
  createdAt: integer("createdAt", { mode: "timestamp" }).notNull(),
  updatedAt: integer("updatedAt", { mode: "timestamp" }).notNull(),
});

export const verification = sqliteTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: integer("expiresAt", { mode: "timestamp" }).notNull(),
  createdAt: integer("createdAt", { mode: "timestamp" }),
  updatedAt: integer("updatedAt", { mode: "timestamp" }),
});

// ── CRM extended profile ──────────────────────────────────────────────────────

export const userProfile = sqliteTable("user_profile", {
  id: text("id").primaryKey(),
  userId: text("userId")
    .notNull()
    .unique()
    .references(() => user.id, { onDelete: "cascade" }),
  phone: text("phone"),
  nationality: text("nationality"),
  /** JSON array of health condition strings */
  healthConditions: text("healthConditions"),
  // ── Extended health profile (Phase 1) ──────────────────────────────────────
  registrationType: text("registrationType"),   // "self" | "family"
  age: integer("age"),
  gender: text("gender"),                        // "male" | "female"
  location: text("location"),                    // hotel name / tent number
  emergencyContact: text("emergencyContact"),
  mobilityStatus: text("mobilityStatus"),        // "independent" | "cane" | "wheelchair"
  diabetesType: text("diabetesType"),            // "type1" | "type2" | "insulin"
  medications: text("medications"),              // free text
  allergies: text("allergies"),                  // free text
  healthInsurance: text("healthInsurance"),      // "none" | "national" | "private" | "travel" | "company"
  createdAt: integer("createdAt", { mode: "timestamp" }).notNull(),
  updatedAt: integer("updatedAt", { mode: "timestamp" }).notNull(),
});

// ── Chat sessions & messages ──────────────────────────────────────────────────

export const chatSession = sqliteTable("chat_sessions", {
  id: text("id").primaryKey(),
  userId: text("userId")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  title: text("title").notNull().default("New Chat"),
  createdAt: integer("createdAt", { mode: "timestamp" }).notNull(),
  updatedAt: integer("updatedAt", { mode: "timestamp" }).notNull(),
});

export const chatMessage = sqliteTable("chat_messages", {
  id: text("id").primaryKey(),
  sessionId: text("sessionId").notNull(),
  userId: text("userId").notNull(),
  role: text("role").notNull(), // "user" | "assistant"
  content: text("content").notNull(),
  createdAt: integer("createdAt", { mode: "timestamp" }).notNull(),
});

// ── Subscriptions / payments ──────────────────────────────────────────────────

export const subscription = sqliteTable("subscriptions", {
  id: text("id").primaryKey(),
  userId: text("userId").notNull().references(() => user.id, { onDelete: "cascade" }),
  plan: text("plan").notNull(),            // "monthly" | "lifetime"
  status: text("status").notNull().default("pending"), // "pending" | "paid" | "failed"
  amountCents: integer("amountCents").notNull(),
  paymobOrderId: text("paymobOrderId"),
  paymobTransactionId: text("paymobTransactionId"),
  expiresAt: integer("expiresAt", { mode: "timestamp" }),
  createdAt: integer("createdAt", { mode: "timestamp" }).notNull(),
  updatedAt: integer("updatedAt", { mode: "timestamp" }).notNull(),
});

// ── User long-term memory ─────────────────────────────────────────────────────

export const userMemory = sqliteTable("user_memory", {
  id: text("id").primaryKey(),
  userId: text("userId")
    .notNull()
    .unique()
    .references(() => user.id, { onDelete: "cascade" }),
  // ── Legacy text fields ────────────────────────────────────────────────────
  chatSummary: text("chatSummary"),
  languageStyle: text("languageStyle"),
  medicinePreference: text("medicinePreference"),
  dietaryRestrictions: text("dietaryRestrictions"),
  responseLengthPreference: text("responseLengthPreference"), // "brief" | "detailed"
  sensitiveTopics: text("sensitiveTopics"),
  // ── Tier 3: Structured memory ─────────────────────────────────────────────
  /** JSON: Array<{fact: string; category: "condition"|"medication"|"allergy"|"family"|"symptom"}> */
  medicalFacts: text("medicalFacts"),
  /** JSON: Record<string, number> — topic → times asked (merged across sessions) */
  concernTracker: text("concernTracker"),
  /** JSON: {hotel?: string; group?: string; campLocation?: string} */
  pilgrimageContext: text("pilgrimageContext"),
  totalMessageCount: integer("totalMessageCount").notNull().default(0),
  updatedAt: integer("updatedAt", { mode: "timestamp" }).notNull(),
});
