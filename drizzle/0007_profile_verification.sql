ALTER TABLE `user_profile` ADD COLUMN `nationalId` text;
ALTER TABLE `user_profile` ADD COLUMN `insuranceCompany` text;
ALTER TABLE `user_profile` ADD COLUMN `insurancePolicyNumber` text;

-- Partial unique indexes: NULL is excluded so existing rows (without these fields)
-- don't collide. New saves that try to reuse a national ID or policy number will fail.
CREATE UNIQUE INDEX `user_profile_national_id_idx`
  ON `user_profile` (`nationalId`)
  WHERE `nationalId` IS NOT NULL;

CREATE UNIQUE INDEX `user_profile_policy_idx`
  ON `user_profile` (`insurancePolicyNumber`)
  WHERE `insurancePolicyNumber` IS NOT NULL;
