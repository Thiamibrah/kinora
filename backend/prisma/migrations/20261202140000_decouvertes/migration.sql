-- Sprint 5 : découvertes (catalogue, propositions, gestes, listes).
-- Écrite à la main (moteur Prisma indisponible sur ce PC) au format de Prisma ;
-- à confirmer par `prisma migrate diff` sur un PC sain.

-- CreateEnum
CREATE TYPE "discovery_category" AS ENUM ('music', 'reading', 'tech', 'culture', 'inspiration', 'cinema', 'world');

-- CreateEnum
CREATE TYPE "discovery_slot" AS ENUM ('exploit', 'explore');

-- CreateEnum
CREATE TYPE "discovery_interaction_type" AS ENUM ('liked', 'saved', 'later', 'skipped', 'not_interested', 'opened_link');

-- CreateEnum
CREATE TYPE "saved_list" AS ENUM ('favorite', 'later');

-- AlterTable
ALTER TABLE "user_preferences" ADD COLUMN     "discover_categories" "discovery_category"[] DEFAULT ARRAY['music', 'reading', 'tech', 'culture', 'inspiration', 'cinema', 'world']::"discovery_category"[],
ADD COLUMN     "explore_ratio" DOUBLE PRECISION NOT NULL DEFAULT 0.3;

-- CreateTable
CREATE TABLE "discoveries" (
    "id" SERIAL NOT NULL,
    "slug" VARCHAR(40) NOT NULL,
    "category" "discovery_category" NOT NULL,
    "kind" VARCHAR(30) NOT NULL,
    "title" VARCHAR(160) NOT NULL,
    "creator" VARCHAR(120),
    "year" INTEGER,
    "genres" TEXT[],
    "description" VARCHAR(600) NOT NULL,
    "context" VARCHAR(600),
    "active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "discoveries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "discovery_assignments" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "discovery_id" INTEGER NOT NULL,
    "day" DATE NOT NULL,
    "slot" "discovery_slot" NOT NULL,
    "score" DOUBLE PRECISION NOT NULL,
    "rules_version" VARCHAR(20) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "discovery_assignments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "discovery_interactions" (
    "id" SERIAL NOT NULL,
    "assignment_id" INTEGER NOT NULL,
    "user_id" INTEGER NOT NULL,
    "type" "discovery_interaction_type" NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "discovery_interactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "saved_discoveries" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "discovery_id" INTEGER NOT NULL,
    "list" "saved_list" NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "saved_discoveries_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "discoveries_slug_key" ON "discoveries"("slug");

-- CreateIndex
CREATE INDEX "discoveries_category_active_idx" ON "discoveries"("category", "active");

-- CreateIndex
CREATE INDEX "discovery_assignments_user_id_day_idx" ON "discovery_assignments"("user_id", "day");

-- CreateIndex
CREATE UNIQUE INDEX "discovery_assignments_user_id_discovery_id_key" ON "discovery_assignments"("user_id", "discovery_id");

-- CreateIndex
CREATE INDEX "discovery_interactions_user_id_created_at_idx" ON "discovery_interactions"("user_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "saved_discoveries_user_id_discovery_id_list_key" ON "saved_discoveries"("user_id", "discovery_id", "list");

-- AddForeignKey
ALTER TABLE "discovery_assignments" ADD CONSTRAINT "discovery_assignments_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "discovery_assignments" ADD CONSTRAINT "discovery_assignments_discovery_id_fkey" FOREIGN KEY ("discovery_id") REFERENCES "discoveries"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "discovery_interactions" ADD CONSTRAINT "discovery_interactions_assignment_id_fkey" FOREIGN KEY ("assignment_id") REFERENCES "discovery_assignments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "discovery_interactions" ADD CONSTRAINT "discovery_interactions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "saved_discoveries" ADD CONSTRAINT "saved_discoveries_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "saved_discoveries" ADD CONSTRAINT "saved_discoveries_discovery_id_fkey" FOREIGN KEY ("discovery_id") REFERENCES "discoveries"("id") ON DELETE CASCADE ON UPDATE CASCADE;
