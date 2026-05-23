CREATE TABLE `usage_counters` (
  `id` text PRIMARY KEY NOT NULL,
  `userId` text NOT NULL,
  `period` text NOT NULL,
  `dayKey` text NOT NULL,
  `tokenCount` integer NOT NULL DEFAULT 0,
  `tokenCountToday` integer NOT NULL DEFAULT 0,
  `voiceSeconds` integer NOT NULL DEFAULT 0,
  `voiceSecondsToday` integer NOT NULL DEFAULT 0,
  `topupTokens` integer NOT NULL DEFAULT 0,
  `topupVoiceSeconds` integer NOT NULL DEFAULT 0,
  `createdAt` integer NOT NULL,
  `updatedAt` integer NOT NULL,
  FOREIGN KEY (`userId`) REFERENCES `user`(`id`) ON DELETE CASCADE
);
CREATE UNIQUE INDEX `usage_counters_user_period_idx` ON `usage_counters` (`userId`, `period`);
CREATE INDEX `usage_counters_period_idx` ON `usage_counters` (`period`);
