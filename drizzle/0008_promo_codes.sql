-- Link a subscription back to the promo code applied at checkout (nullable).
-- The callback uses this to record the redemption only after successful payment.
ALTER TABLE `subscriptions` ADD COLUMN `promoCodeId` text;

CREATE TABLE `promo_codes` (
  `id` text PRIMARY KEY NOT NULL,
  `code` text NOT NULL UNIQUE,
  `discountPercent` integer NOT NULL,
  `maxRedemptions` integer NOT NULL DEFAULT 10,
  `redemptions` integer NOT NULL DEFAULT 0,
  `active` integer NOT NULL DEFAULT 1,
  `createdAt` integer NOT NULL
);

CREATE TABLE `promo_redemptions` (
  `id` text PRIMARY KEY NOT NULL,
  `userId` text NOT NULL UNIQUE,
  `promoCodeId` text NOT NULL,
  `subscriptionId` text NOT NULL,
  `discountPercent` integer NOT NULL,
  `redeemedAt` integer NOT NULL,
  FOREIGN KEY (`userId`) REFERENCES `user`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`promoCodeId`) REFERENCES `promo_codes`(`id`),
  FOREIGN KEY (`subscriptionId`) REFERENCES `subscriptions`(`id`)
);

-- Seed: 10 default promo codes (HAJJ10 … HAJJ100), each capped at 10 redemptions.
-- To change a code's limit later: UPDATE promo_codes SET maxRedemptions = N WHERE code = 'HAJJ50';
-- To disable: UPDATE promo_codes SET active = 0 WHERE code = 'HAJJ100';
INSERT INTO `promo_codes` (`id`, `code`, `discountPercent`, `maxRedemptions`, `redemptions`, `active`, `createdAt`) VALUES
  (lower(hex(randomblob(16))), 'HAJJ10',  10,  10, 0, 1, (unixepoch() * 1000)),
  (lower(hex(randomblob(16))), 'HAJJ20',  20,  10, 0, 1, (unixepoch() * 1000)),
  (lower(hex(randomblob(16))), 'HAJJ30',  30,  10, 0, 1, (unixepoch() * 1000)),
  (lower(hex(randomblob(16))), 'HAJJ40',  40,  10, 0, 1, (unixepoch() * 1000)),
  (lower(hex(randomblob(16))), 'HAJJ50',  50,  10, 0, 1, (unixepoch() * 1000)),
  (lower(hex(randomblob(16))), 'HAJJ60',  60,  10, 0, 1, (unixepoch() * 1000)),
  (lower(hex(randomblob(16))), 'HAJJ70',  70,  10, 0, 1, (unixepoch() * 1000)),
  (lower(hex(randomblob(16))), 'HAJJ80',  80,  10, 0, 1, (unixepoch() * 1000)),
  (lower(hex(randomblob(16))), 'HAJJ90',  90,  10, 0, 1, (unixepoch() * 1000)),
  (lower(hex(randomblob(16))), 'HAJJ100', 100, 10, 0, 1, (unixepoch() * 1000));
