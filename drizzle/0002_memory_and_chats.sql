-- Chat sessions
CREATE TABLE IF NOT EXISTS chat_sessions (
  id TEXT PRIMARY KEY,
  userId TEXT NOT NULL,
  title TEXT NOT NULL DEFAULT 'New Chat',
  createdAt INTEGER NOT NULL,
  updatedAt INTEGER NOT NULL
);

-- Chat messages (history)
CREATE TABLE IF NOT EXISTS chat_messages (
  id TEXT PRIMARY KEY,
  sessionId TEXT NOT NULL,
  userId TEXT NOT NULL,
  role TEXT NOT NULL,
  content TEXT NOT NULL,
  createdAt INTEGER NOT NULL
);

-- User long-term memory (one row per user)
CREATE TABLE IF NOT EXISTS user_memory (
  id TEXT PRIMARY KEY,
  userId TEXT NOT NULL UNIQUE,
  chatSummary TEXT,
  languageStyle TEXT,
  medicinePreference TEXT,
  dietaryRestrictions TEXT,
  responseLengthPreference TEXT,
  sensitiveTopics TEXT,
  totalMessageCount INTEGER NOT NULL DEFAULT 0,
  updatedAt INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_chat_sessions_userId ON chat_sessions(userId);
CREATE INDEX IF NOT EXISTS idx_chat_messages_sessionId ON chat_messages(sessionId);
CREATE INDEX IF NOT EXISTS idx_chat_messages_userId_created ON chat_messages(userId, createdAt);
