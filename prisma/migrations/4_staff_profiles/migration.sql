-- Staff profiles: photo, job title, phone and a short note. All optional.
ALTER TABLE "User" ADD COLUMN "avatarKey" TEXT,
ADD COLUMN "jobTitle" TEXT,
ADD COLUMN "phone" TEXT,
ADD COLUMN "bio" TEXT;
