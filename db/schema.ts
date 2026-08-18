import { sql } from "drizzle-orm";
import { index, integer, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const profiles = sqliteTable("profiles", {
  userId: text("user_id").primaryKey(),
  email: text("email").notNull(),
  displayName: text("display_name").notNull(),
  school: text("school").notNull().default("待完善院校"),
  grade: text("grade").notNull().default(""),
  bio: text("bio").notNull().default(""),
  avatar: text("avatar").notNull().default("同"),
  avatarTone: text("avatar_tone").notNull().default("sand"),
  verificationStatus: text("verification_status").notNull().default("unverified"),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const communityPosts = sqliteTable("community_posts", {
  id: integer("id").primaryKey(),
  userId: text("user_id").notNull(),
  authorName: text("author_name").notNull(),
  authorSchool: text("author_school").notNull(),
  avatar: text("avatar").notNull(),
  avatarTone: text("avatar_tone").notNull().default("sand"),
  category: text("category").notNull(),
  helpType: text("help_type"),
  title: text("title").notNull(),
  body: text("body").notNull(),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
  index("idx_community_posts_created_at").on(table.createdAt),
  index("idx_community_posts_user_id").on(table.userId),
]);

export const communityComments = sqliteTable("community_comments", {
  id: integer("id").primaryKey(),
  postId: integer("post_id").notNull(),
  userId: text("user_id").notNull(),
  authorName: text("author_name").notNull(),
  authorSchool: text("author_school").notNull(),
  avatar: text("avatar").notNull(),
  avatarTone: text("avatar_tone").notNull().default("sand"),
  body: text("body").notNull(),
  replyTo: text("reply_to"),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [index("idx_community_comments_post_id").on(table.postId, table.createdAt)]);

export const postLikes = sqliteTable("post_likes", {
  userId: text("user_id").notNull(),
  postId: integer("post_id").notNull(),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
  primaryKey({ columns: [table.userId, table.postId] }),
  index("idx_post_likes_post_id").on(table.postId),
]);

export const postSaves = sqliteTable("post_saves", {
  userId: text("user_id").notNull(),
  postId: integer("post_id").notNull(),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
  primaryKey({ columns: [table.userId, table.postId] }),
  index("idx_post_saves_user_id").on(table.userId),
]);

export const eventRegistrations = sqliteTable("event_registrations", {
  userId: text("user_id").notNull(),
  eventId: integer("event_id").notNull(),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [primaryKey({ columns: [table.userId, table.eventId] })]);
