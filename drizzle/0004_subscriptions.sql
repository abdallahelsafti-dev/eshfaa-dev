CREATE TABLE `subscriptions` (
  `id` text PRIMARY KEY NOT NULL,
  `userId` text NOT NULL,
  `plan` text NOT NULL,
  `status` text NOT NULL DEFAULT 'pending',
  `amountCents` integer NOT NULL,
  `paymobOrderId` text,
  `paymobTransactionId` text,
  `expiresAt` integer,
  `createdAt` integer NOT NULL,
  `updatedAt` integer NOT NULL,
  FOREIGN KEY (`userId`) REFERENCES `user`(`id`) ON DELETE CASCADE
);
