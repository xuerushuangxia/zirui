UPDATE community_posts
SET category = '二手市场', help_type = NULL, updated_at = NOW()
WHERE category = '园区互助' AND help_type = '二手闲置';

UPDATE community_posts
SET category = '拼车出行', help_type = NULL, updated_at = NOW()
WHERE category = '园区互助' AND help_type = '拼车搭子';

UPDATE community_posts
SET category = '园区日常', help_type = NULL, updated_at = NOW()
WHERE category = '园区地图';

CREATE INDEX IF NOT EXISTS idx_posts_category_status_created
  ON community_posts(category, status, created_at DESC);
