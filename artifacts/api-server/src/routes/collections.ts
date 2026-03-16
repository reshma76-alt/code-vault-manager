import { Router, type IRouter, type Request, type Response } from "express";
import { db } from "@workspace/db";
import { collectionsTable, snippetsTable } from "@workspace/db";
import { eq, desc, sql } from "drizzle-orm";

const router: IRouter = Router();

// GET /api/collections
router.get("/", async (_req: Request, res: Response) => {
  try {
    const collections = await db.select().from(collectionsTable).orderBy(desc(collectionsTable.createdAt));
    const results = await Promise.all(
      collections.map(async (col) => {
        const [{ count }] = await db
          .select({ count: sql<number>`count(*)` })
          .from(snippetsTable)
          .where(eq(snippetsTable.collectionId, col.id));
        return {
          ...col,
          snippetCount: Number(count),
          createdAt: col.createdAt.toISOString(),
        };
      })
    );
    res.json(results);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/collections
router.post("/", async (req: Request, res: Response) => {
  try {
    const { name, description, color } = req.body;
    const [created] = await db
      .insert(collectionsTable)
      .values({ name, description, color })
      .returning();
    res.status(201).json({ ...created, snippetCount: 0, createdAt: created.createdAt.toISOString() });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// PUT /api/collections/:id
router.put("/:id", async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    const { name, description, color } = req.body;
    const [updated] = await db
      .update(collectionsTable)
      .set({ name, description, color })
      .where(eq(collectionsTable.id, id))
      .returning();
    if (!updated) {
      res.status(404).json({ error: "Not found" });
      return;
    }
    const [{ count }] = await db
      .select({ count: sql<number>`count(*)` })
      .from(snippetsTable)
      .where(eq(snippetsTable.collectionId, id));
    res.json({ ...updated, snippetCount: Number(count), createdAt: updated.createdAt.toISOString() });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// DELETE /api/collections/:id
router.delete("/:id", async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    await db.delete(collectionsTable).where(eq(collectionsTable.id, id));
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
