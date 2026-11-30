-- PostgreSQL full-text search for the resource library.
-- Generated tsvector column + GIN index. Weighted: title > description/author.

ALTER TABLE "resources"
  ADD COLUMN "search_vector" tsvector
  GENERATED ALWAYS AS (
    setweight(to_tsvector('english', coalesce("title", '')), 'A') ||
    setweight(to_tsvector('english', coalesce("description", '')), 'B') ||
    setweight(to_tsvector('english', coalesce("author", '') || ' ' || coalesce("publisher", '')), 'C') ||
    setweight(to_tsvector('english', coalesce("tags"::text, '')), 'B')
  ) STORED;

CREATE INDEX "resources_search_idx" ON "resources" USING GIN ("search_vector");
