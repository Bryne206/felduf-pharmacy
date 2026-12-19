-- Customer profile photos and the code-based password reset. Both additive.
ALTER TABLE "Customer" ADD COLUMN "avatarKey" TEXT,
ADD COLUMN "resetAttempts" INTEGER NOT NULL DEFAULT 0;
