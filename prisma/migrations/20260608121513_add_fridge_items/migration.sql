-- CreateTable
CREATE TABLE "fridge_items" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" TEXT NOT NULL,
    "quantity" TEXT,
    "category" TEXT,
    "expiresAt" TIMESTAMP(3),
    "note" TEXT,
    "ownerId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "fridge_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "fridge_items_ownerId_idx" ON "fridge_items"("ownerId");
