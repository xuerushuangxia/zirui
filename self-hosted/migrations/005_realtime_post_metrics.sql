CREATE TABLE IF NOT EXISTS post_views (
  user_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  post_id BIGINT NOT NULL REFERENCES community_posts(id) ON DELETE CASCADE,
  first_viewed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_viewed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, post_id)
);

CREATE INDEX IF NOT EXISTS idx_post_views_post
  ON post_views(post_id);

CREATE INDEX IF NOT EXISTS idx_post_views_recent
  ON post_views(last_viewed_at DESC);
