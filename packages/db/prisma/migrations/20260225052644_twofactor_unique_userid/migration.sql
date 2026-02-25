/*
  Warnings:

  - A unique constraint covering the columns `[userId]` on the table `twoFactor` will be added. If there are existing duplicate values, this will fail.

*/
-- DropIndex
DROP INDEX "twoFactor_secret_idx";

-- AlterTable
ALTER TABLE "twoFactor" ALTER COLUMN "secret" DROP NOT NULL,
ALTER COLUMN "backupCodes" DROP NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "twoFactor_userId_key" ON "twoFactor"("userId");
