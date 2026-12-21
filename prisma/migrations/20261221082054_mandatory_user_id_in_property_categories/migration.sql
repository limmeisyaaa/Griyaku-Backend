/*
  Warnings:

  - Made the column `user_id` on table `property_categories` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterTable
ALTER TABLE "property_categories" ALTER COLUMN "user_id" SET NOT NULL;
