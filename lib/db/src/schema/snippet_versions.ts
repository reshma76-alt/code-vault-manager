import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { snippetsTable } from "./snippets";

export const snippetVersionsTable = pgTable("snippet_versions", {
  id: serial("id").primaryKey(),
  snippetId: integer("snippet_id").notNull().references(() => snippetsTable.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description"),
  code: text("code").notNull(),
  language: text("language").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertSnippetVersionSchema = createInsertSchema(snippetVersionsTable).omit({ id: true, createdAt: true });
export type InsertSnippetVersion = z.infer<typeof insertSnippetVersionSchema>;
export type SnippetVersion = typeof snippetVersionsTable.$inferSelect;
