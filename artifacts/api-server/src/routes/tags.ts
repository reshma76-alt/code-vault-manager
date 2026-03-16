import { Router, type IRouter, type Request, type Response } from "express";
import { db } from "@workspace/db";
import { tagsTable, snippetTagsTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";

const router: IRouter = Router();

// GET /api/tags
router.get("/", async (_req: Request, res: Response) => {
  try {
    const tags = await db.select().from(tagsTable).orderBy(tagsTable.name);
    const results = await Promise.all(
      tags.map(async (tag) => {
        const [{ count }] = await db
          .select({ count: sql<number>`count(*)` })
          .from(snippetTagsTable)
          .where(eq(snippetTagsTable.tagId, tag.id));
        return { ...tag, snippetCount: Number(count) };
      })
    );
    res.json(results);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/tags
router.post("/", async (req: Request, res: Response) => {
  try {
    const { name } = req.body;
    const trimmed = name.trim().toLowerCase();
    const [created] = await db
      .insert(tagsTable)
      .values({ name: trimmed })
      .onConflictDoNothing()
      .returning();
    res.status(201).json({ ...created, snippetCount: 0 });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
