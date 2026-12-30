ALTER TABLE "projects" ADD COLUMN "slug" TEXT;
ALTER TABLE "projects" ADD COLUMN "is_published" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "projects" ADD COLUMN "display_order" INTEGER NOT NULL DEFAULT 0;

WITH ranked AS (
  SELECT "id", ROW_NUMBER() OVER (ORDER BY "created_at" DESC, "id") AS position
  FROM "projects"
)
UPDATE "projects" SET "display_order" = ranked.position
FROM ranked WHERE ranked."id" = "projects"."id";

DO $$
DECLARE
  project RECORD;
  base TEXT;
  candidate TEXT;
  suffix INTEGER;
BEGIN
  FOR project IN SELECT "id", "title" FROM "projects" ORDER BY "created_at", "id" LOOP
    base := trim(both '-' from left(regexp_replace(lower(project."title"), '[^a-z0-9]+', '-', 'g'), 60));
    IF base = '' THEN base := 'project'; END IF;
    candidate := base;
    suffix := 2;
    WHILE EXISTS (SELECT 1 FROM "projects" WHERE "slug" = candidate) LOOP
      candidate := base || '-' || suffix;
      suffix := suffix + 1;
    END LOOP;
    UPDATE "projects" SET "slug" = candidate WHERE "id" = project."id";
  END LOOP;
END $$;

CREATE UNIQUE INDEX "projects_slug_key" ON "projects"("slug");
DROP INDEX IF EXISTS "projects_created_at_idx";
CREATE INDEX "projects_is_published_display_order_idx" ON "projects"("is_published", "display_order");

ALTER TABLE "profile_settings" ADD COLUMN "site_title" TEXT NOT NULL DEFAULT '';
ALTER TABLE "profile_settings" ADD COLUMN "site_description" TEXT NOT NULL DEFAULT '';
ALTER TABLE "profile_settings" ADD COLUMN "share_image" TEXT NOT NULL DEFAULT '';
