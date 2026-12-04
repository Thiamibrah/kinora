-- Sprint 5 : visuel des fiches Découvrir (pochette, affiche, photo).

-- AlterTable
ALTER TABLE "discoveries" ADD COLUMN     "image_credit" VARCHAR(200),
ADD COLUMN     "image_url" VARCHAR(500);
