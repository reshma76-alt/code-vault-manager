import { pgTable, integer, primaryKey } from "drizzle-orm/pg-core";
import { snippetsTable } from "./snippets";
import { tagsTable } from "./tags";

export const snippetTagsTable = pgTable("snippet_tags", {
  snippetId: integer("snippet_id").notNull().references(() => snippetsTable.id, { onDelete: "cascade" }),
  tagId: integer("tag_id").notNull().references(() => tagsTable.id, { onDelete: "cascade" }),
}, (table) => [
  primaryKey({ columns: [table.snippetId, table.tagId] }),
]);

export type SnippetTag = typeof snippetTagsTable.$inferSelect;
