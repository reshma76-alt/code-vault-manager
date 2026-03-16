import { Router, type IRouter, type Request, type Response } from "express";
import { db } from "@workspace/db";
import { snippetsTable, tagsTable, snippetTagsTable, collectionsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router: IRouter = Router();

// GET /api/shared/:token
router.get("/:token", async (req: Request, res: Response) => {
  try {
    const { token } = req.params;
    const snippet = await db
      .select()
      .from(snippetsTable)
      .where(eq(snippetsTable.shareToken, token))
      .limit(1);

    if (!snippet[0]) {
      res.status(404).json({ error: "Not found" });
      return;
    }

    const tagRows = await db
      .select({ name: tagsTable.name })
      .from(snippetTagsTable)
      .innerJoin(tagsTable, eq(snippetTagsTable.tagId, tagsTable.id))
      .where(eq(snippetTagsTable.snippetId, snippet[0].id));

    let collectionName: string | null = null;
    if (snippet[0].collectionId) {
      const col = await db
        .select()
        .from(collectionsTable)
        .where(eq(collectionsTable.id, snippet[0].collectionId))
        .limit(1);
      collectionName = col[0]?.name ?? null;
    }

    res.json({
      ...snippet[0],
      tags: tagRows.map((t) => t.name),
      collectionName,
      createdAt: snippet[0].createdAt.toISOString(),
      updatedAt: snippet[0].updatedAt.toISOString(),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
