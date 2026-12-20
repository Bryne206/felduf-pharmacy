-- Category pictures and a fixed display order. Additive: old code keeps working.
ALTER TABLE "Category" ADD COLUMN "imageUrl" TEXT,
ADD COLUMN "sortOrder" INTEGER NOT NULL DEFAULT 0;
