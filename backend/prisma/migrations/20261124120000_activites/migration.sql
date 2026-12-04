-- Sprint 2 : activités, catégories et séances.
-- Écrite à la main (moteur Prisma bloqué par l'antivirus), au format de Prisma.

-- CreateEnum
CREATE TYPE "frequency_unit" AS ENUM ('day', 'week', 'month');

-- CreateEnum
CREATE TYPE "priority" AS ENUM ('low', 'normal', 'high');

-- CreateEnum
CREATE TYPE "activity_status" AS ENUM ('active', 'paused', 'archived');

-- CreateEnum
CREATE TYPE "log_status" AS ENUM ('done', 'skipped');

-- CreateTable
CREATE TABLE "activity_categories" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER,
    "name" VARCHAR(40) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "activity_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "activities" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "category_id" INTEGER,
    "name" VARCHAR(80) NOT NULL,
    "description" VARCHAR(500),
    "type" VARCHAR(30) NOT NULL DEFAULT 'generic',
    "frequency_count" INTEGER NOT NULL DEFAULT 1,
    "frequency_unit" "frequency_unit" NOT NULL DEFAULT 'week',
    "reminder_after_days" INTEGER,
    "priority" "priority" NOT NULL DEFAULT 'normal',
    "status" "activity_status" NOT NULL DEFAULT 'active',
    "is_sensitive" BOOLEAN NOT NULL DEFAULT false,
    "last_done_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "activities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "activity_logs" (
    "id" SERIAL NOT NULL,
    "activity_id" INTEGER NOT NULL,
    "user_id" INTEGER NOT NULL,
    "status" "log_status" NOT NULL DEFAULT 'done',
    "done_at" TIMESTAMP(3) NOT NULL,
    "data" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "activity_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "activity_categories_user_id_name_key" ON "activity_categories"("user_id", "name");

-- CreateIndex
CREATE INDEX "activities_user_id_status_idx" ON "activities"("user_id", "status");

-- CreateIndex
CREATE INDEX "activity_logs_activity_id_done_at_idx" ON "activity_logs"("activity_id", "done_at" DESC);

-- CreateIndex
CREATE INDEX "activity_logs_user_id_done_at_idx" ON "activity_logs"("user_id", "done_at");

-- AddForeignKey
ALTER TABLE "activity_categories" ADD CONSTRAINT "activity_categories_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activities" ADD CONSTRAINT "activities_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activities" ADD CONSTRAINT "activities_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "activity_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activity_logs" ADD CONSTRAINT "activity_logs_activity_id_fkey" FOREIGN KEY ("activity_id") REFERENCES "activities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activity_logs" ADD CONSTRAINT "activity_logs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Catégories proposées à tous (user_id nul).
INSERT INTO "activity_categories" ("name") VALUES
  ('Spiritualité'), ('Lecture'), ('Apprentissage'), ('Sport et bien-être'),
  ('Musique'), ('Productivité'), ('Développement personnel');
