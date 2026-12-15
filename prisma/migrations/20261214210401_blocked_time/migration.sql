-- CreateTable
CREATE TABLE "BlockedTime" (
    "startsAt" VARCHAR(16) NOT NULL,
    "endsAt" VARCHAR(16) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BlockedTime_pkey" PRIMARY KEY ("startsAt","endsAt")
);
