-- CreateTable
CREATE TABLE "briefings" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "weather" JSONB NOT NULL,
    "rain" JSONB NOT NULL,
    "schedule" JSONB NOT NULL,
    "protein" JSONB NOT NULL,
    "fx" JSONB NOT NULL,
    "news" JSONB NOT NULL,
    "ownerId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "briefings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "briefings_ownerId_key" ON "briefings"("ownerId");
