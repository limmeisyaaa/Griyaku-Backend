-- CreateEnum
CREATE TYPE "price_change_action" AS ENUM ('INCREASE', 'DECREASE');

-- AlterTable
ALTER TABLE "peak_season_rates" ADD COLUMN     "change_action" "price_change_action" NOT NULL DEFAULT 'INCREASE';
