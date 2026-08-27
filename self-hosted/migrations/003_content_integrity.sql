-- Remove legacy orphaned interactions created before relational checks existed.
DELETE FROM community_comments c
WHERE NOT EXISTS (SELECT 1 FROM community_posts p WHERE p.id = c.post_id);

DELETE FROM post_likes l
WHERE NOT EXISTS (SELECT 1 FROM community_posts p WHERE p.id = l.post_id);

DELETE FROM post_saves s
WHERE NOT EXISTS (SELECT 1 FROM community_posts p WHERE p.id = s.post_id);

ALTER TABLE community_comments
  ADD CONSTRAINT fk_community_comments_post
  FOREIGN KEY (post_id) REFERENCES community_posts(id) ON DELETE CASCADE;

ALTER TABLE post_likes
  ADD CONSTRAINT fk_post_likes_post
  FOREIGN KEY (post_id) REFERENCES community_posts(id) ON DELETE CASCADE;

ALTER TABLE post_saves
  ADD CONSTRAINT fk_post_saves_post
  FOREIGN KEY (post_id) REFERENCES community_posts(id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS idx_post_saves_user_created
  ON post_saves(user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_event_registrations_user_created
  ON event_registrations(user_id, created_at DESC);
