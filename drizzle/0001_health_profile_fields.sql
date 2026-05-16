-- Migration: extend user_profile with Phase 1 health profile fields
ALTER TABLE `user_profile` ADD `registrationType` text;
ALTER TABLE `user_profile` ADD `age` integer;
ALTER TABLE `user_profile` ADD `gender` text;
ALTER TABLE `user_profile` ADD `location` text;
ALTER TABLE `user_profile` ADD `emergencyContact` text;
ALTER TABLE `user_profile` ADD `mobilityStatus` text;
ALTER TABLE `user_profile` ADD `diabetesType` text;
ALTER TABLE `user_profile` ADD `medications` text;
ALTER TABLE `user_profile` ADD `allergies` text;
