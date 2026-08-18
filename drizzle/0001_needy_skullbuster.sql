CREATE INDEX `idx_community_comments_post_id` ON `community_comments` (`post_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `idx_community_posts_created_at` ON `community_posts` (`created_at`);--> statement-breakpoint
CREATE INDEX `idx_community_posts_user_id` ON `community_posts` (`user_id`);--> statement-breakpoint
CREATE INDEX `idx_post_likes_post_id` ON `post_likes` (`post_id`);--> statement-breakpoint
CREATE INDEX `idx_post_saves_user_id` ON `post_saves` (`user_id`);