-- Sprint 3 : rappels (réglages par activité, préférences, historique).
-- Écrite à la main (moteur Prisma bloqué par l'antivirus), au format de Prisma.

-- CreateEnum
CREATE TYPE "reminder_event_kind" AS ENUM ('opened', 'snoozed', 'dismissed');

-- AlterTable
ALTER TABLE "activities" ADD COLUMN     "reminder_enabled" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "reminder_message" VARCHAR(140),
ADD COLUMN     "reminder_time" VARCHAR(5),
ADD COLUMN     "snoozed_until" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "user_preferences" (
    "user_id" INTEGER NOT NULL,
    "reminders_enabled" BOOLEAN NOT NULL DEFAULT true,
    "default_reminder_time" VARCHAR(5) NOT NULL DEFAULT '08:00',
    "quiet_start" VARCHAR(5) NOT NULL DEFAULT '22:00',
    "quiet_end" VARCHAR(5) NOT NULL DEFAULT '07:00',
    "max_reminders_per_day" INTEGER NOT NULL DEFAULT 3,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_preferences_pkey" PRIMARY KEY ("user_id")
);

-- CreateTable
CREATE TABLE "reminder_events" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "activity_id" INTEGER,
    "kind" "reminder_event_kind" NOT NULL,
    "occurred_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "reminder_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "reminder_events_user_id_occurred_at_idx" ON "reminder_events"("user_id", "occurred_at");

-- AddForeignKey
ALTER TABLE "user_preferences" ADD CONSTRAINT "user_preferences_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reminder_events" ADD CONSTRAINT "reminder_events_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reminder_events" ADD CONSTRAINT "reminder_events_activity_id_fkey" FOREIGN KEY ("activity_id") REFERENCES "activities"("id") ON DELETE SET NULL ON UPDATE CASCADE;
