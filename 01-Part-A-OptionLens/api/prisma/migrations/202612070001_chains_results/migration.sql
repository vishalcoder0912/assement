CREATE TABLE "Chain" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "symbol" TEXT NOT NULL,
    "expiry" TEXT NOT NULL,
    "spot" DOUBLE PRECISION NOT NULL,
    "lotSize" DOUBLE PRECISION NOT NULL,
    "snapshotTime" TEXT NOT NULL,
    "options" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Chain_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Chain_ownerId_idx" ON "Chain"("ownerId");

CREATE TABLE "Result" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "chainId" TEXT NOT NULL,
    "strategyId" TEXT,
    "name" TEXT NOT NULL,
    "data" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Result_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Result_ownerId_idx" ON "Result"("ownerId");
