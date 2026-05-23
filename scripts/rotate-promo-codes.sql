-- Rotate predictable promo codes to: HAJJ + 3 random letters + discount %
-- e.g., HAJJ10 → HAJJABZ10, HAJJ50 → HAJJXYR50, HAJJ100 → HAJJQWE100
--
-- Run on remote D1 (the file approach avoids PowerShell escape issues):
--   npx wrangler d1 execute eshfaa-db --remote --file=./scripts/rotate-promo-codes.sql
--
-- Safe to re-run anytime to refresh codes (e.g., if they leak). Existing
-- redemptions are unaffected — they reference promoCodeId (UUID), not the
-- code string.

UPDATE promo_codes
SET code = 'HAJJ'
        || char(65 + abs(random()) % 26)
        || char(65 + abs(random()) % 26)
        || char(65 + abs(random()) % 26)
        || CAST(discountPercent AS TEXT)
WHERE code LIKE 'HAJJ%';

-- Verify (this output is what you share with marketing)
SELECT code, discountPercent, maxRedemptions, redemptions, active
FROM promo_codes
ORDER BY discountPercent;
