import { Router, type IRouter, type Request, type Response } from "express";
import { db } from "@workspace/db";
import {
  snippetsTable,
  collectionsTable,
  tagsTable,
  snippetTagsTable,
  snippetVersionsTable,
} from "@workspace/db";
import { eq, desc, asc, ilike, inArray, and, or, sql } from "drizzle-orm";
import crypto from "crypto";

const router: IRouter = Router();

async function getSnippetWithTags(id: number) {
  const snippet = await db.select().from(snippetsTable).where(eq(snippetsTable.id, id)).limit(1);
  if (!snippet[0]) return null;

  const tagRows = await db
    .select({ name: tagsTable.name })
    .from(snippetTagsTable)
    .innerJoin(tagsTable, eq(snippetTagsTable.tagId, tagsTable.id))
    .where(eq(snippetTagsTable.snippetId, id));

  let collectionName: string | null = null;
  if (snippet[0].collectionId) {
    const col = await db.select().from(collectionsTable).where(eq(collectionsTable.id, snippet[0].collectionId)).limit(1);
    collectionName = col[0]?.name ?? null;
  }

  return {
    ...snippet[0],
    tags: tagRows.map((t) => t.name),
    collectionName,
    createdAt: snippet[0].createdAt.toISOString(),
    updatedAt: snippet[0].updatedAt.toISOString(),
  };
}

async function upsertTags(tagNames: string[]): Promise<number[]> {
  const ids: number[] = [];
  for (const name of tagNames) {
    const trimmed = name.trim().toLowerCase();
    if (!trimmed) continue;
    const existing = await db.select().from(tagsTable).where(eq(tagsTable.name, trimmed)).limit(1);
    if (existing[0]) {
      ids.push(existing[0].id);
    } else {
      const created = await db.insert(tagsTable).values({ name: trimmed }).returning();
      ids.push(created[0].id);
    }
  }
  return ids;
}

async function syncSnippetTags(snippetId: number, tagNames: string[]) {
  await db.delete(snippetTagsTable).where(eq(snippetTagsTable.snippetId, snippetId));
  const tagIds = await upsertTags(tagNames);
  if (tagIds.length > 0) {
    await db.insert(snippetTagsTable).values(tagIds.map((tagId) => ({ snippetId, tagId })));
  }
}

// GET /api/snippets
router.get("/", async (req: Request, res: Response) => {
  try {
    const { search, language, tag, collection_id, sort, favorites_only } = req.query;

    let conditions: ReturnType<typeof eq>[] = [];

    if (language) {
      conditions.push(eq(snippetsTable.language, language as string));
    }
    if (collection_id) {
      conditions.push(eq(snippetsTable.collectionId, parseInt(collection_id as string)));
    }
    if (favorites_only === "true") {
      conditions.push(eq(snippetsTable.isFavorite, true));
    }

    let snippets = await db
      .select()
      .from(snippetsTable)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(sort === "oldest" ? asc(snippetsTable.createdAt) : desc(snippetsTable.createdAt));

    // Tag filter
    if (tag) {
      const tagRow = await db.select().from(tagsTable).where(eq(tagsTable.name, (tag as string).toLowerCase())).limit(1);
      if (tagRow[0]) {
        const snippetIdsWithTag = await db
          .select({ snippetId: snippetTagsTable.snippetId })
          .from(snippetTagsTable)
          .where(eq(snippetTagsTable.tagId, tagRow[0].id));
        const ids = snippetIdsWithTag.map((r) => r.snippetId);
        snippets = snippets.filter((s) => ids.includes(s.id));
      } else {
        snippets = [];
      }
    }

    // Search filter
    if (search) {
      const q = (search as string).toLowerCase();
      snippets = snippets.filter(
        (s) =>
          s.title.toLowerCase().includes(q) ||
          (s.description && s.description.toLowerCase().includes(q)) ||
          s.code.toLowerCase().includes(q)
      );
    }

    // Favorites sort
    if (sort === "favorites") {
      snippets.sort((a, b) => (b.isFavorite ? 1 : 0) - (a.isFavorite ? 1 : 0));
    }

    const results = await Promise.all(
      snippets.map(async (s) => {
        const tagRows = await db
          .select({ name: tagsTable.name })
          .from(snippetTagsTable)
          .innerJoin(tagsTable, eq(snippetTagsTable.tagId, tagsTable.id))
          .where(eq(snippetTagsTable.snippetId, s.id));

        let collectionName: string | null = null;
        if (s.collectionId) {
          const col = await db.select().from(collectionsTable).where(eq(collectionsTable.id, s.collectionId)).limit(1);
          collectionName = col[0]?.name ?? null;
        }

        return {
          ...s,
          tags: tagRows.map((t) => t.name),
          collectionName,
          createdAt: s.createdAt.toISOString(),
          updatedAt: s.updatedAt.toISOString(),
        };
      })
    );

    res.json(results);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /api/snippets/stats
router.get("/stats", async (_req: Request, res: Response) => {
  try {
    const [totalSnippets] = await db.select({ count: sql<number>`count(*)` }).from(snippetsTable);
    const [totalCollections] = await db.select({ count: sql<number>`count(*)` }).from(collectionsTable);
    const [totalTags] = await db.select({ count: sql<number>`count(*)` }).from(tagsTable);
    const [favoriteCount] = await db
      .select({ count: sql<number>`count(*)` })
      .from(snippetsTable)
      .where(eq(snippetsTable.isFavorite, true));

    const languageBreakdown = await db
      .select({ language: snippetsTable.language, count: sql<number>`count(*)` })
      .from(snippetsTable)
      .groupBy(snippetsTable.language)
      .orderBy(desc(sql`count(*)`));

    const collections = await db.select().from(collectionsTable);
    const snippetsPerCollectionRaw = await Promise.all(
      collections.map(async (col) => {
        const [{ count }] = await db
          .select({ count: sql<number>`count(*)` })
          .from(snippetsTable)
          .where(eq(snippetsTable.collectionId, col.id));
        return { collection: col.name, count: Number(count) };
      })
    );

    // Also count snippets with no collection assigned
    const [{ count: uncategorizedCount }] = await db
      .select({ count: sql<number>`count(*)` })
      .from(snippetsTable)
      .where(sql`${snippetsTable.collectionId} IS NULL`);

    const snippetsPerCollection = [
      ...snippetsPerCollectionRaw,
      ...(Number(uncategorizedCount) > 0 ? [{ collection: "Uncategorized", count: Number(uncategorizedCount) }] : []),
    ];

    // Last 7 days activity
    const recentActivity = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split("T")[0];
      const nextDate = new Date(date);
      nextDate.setDate(nextDate.getDate() + 1);

      const [{ count }] = await db
        .select({ count: sql<number>`count(*)` })
        .from(snippetsTable)
        .where(
          and(
            sql`${snippetsTable.createdAt} >= ${date.toISOString()}`,
            sql`${snippetsTable.createdAt} < ${nextDate.toISOString()}`
          )
        );
      recentActivity.push({ date: dateStr, count: Number(count) });
    }

    const recentSnippetsRaw = await db
      .select()
      .from(snippetsTable)
      .orderBy(desc(snippetsTable.createdAt))
      .limit(5);

    const recentSnippets = await Promise.all(
      recentSnippetsRaw.map(async (s) => {
        const tagRows = await db
          .select({ name: tagsTable.name })
          .from(snippetTagsTable)
          .innerJoin(tagsTable, eq(snippetTagsTable.tagId, tagsTable.id))
          .where(eq(snippetTagsTable.snippetId, s.id));
        let collectionName: string | null = null;
        if (s.collectionId) {
          const col = await db.select().from(collectionsTable).where(eq(collectionsTable.id, s.collectionId)).limit(1);
          collectionName = col[0]?.name ?? null;
        }
        return {
          ...s,
          tags: tagRows.map((t) => t.name),
          collectionName,
          createdAt: s.createdAt.toISOString(),
          updatedAt: s.updatedAt.toISOString(),
        };
      })
    );

    res.json({
      totalSnippets: Number(totalSnippets.count),
      totalCollections: Number(totalCollections.count),
      totalTags: Number(totalTags.count),
      favoriteCount: Number(favoriteCount.count),
      languageBreakdown: languageBreakdown.map((l) => ({ language: l.language, count: Number(l.count) })),
      snippetsPerCollection,
      recentActivity,
      recentSnippets,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /api/snippets/export
router.get("/export", async (_req: Request, res: Response) => {
  try {
    const allSnippets = await db.select().from(snippetsTable).orderBy(desc(snippetsTable.createdAt));
    const results = await Promise.all(
      allSnippets.map(async (s) => {
        const tagRows = await db
          .select({ name: tagsTable.name })
          .from(snippetTagsTable)
          .innerJoin(tagsTable, eq(snippetTagsTable.tagId, tagsTable.id))
          .where(eq(snippetTagsTable.snippetId, s.id));
        let collectionName: string | null = null;
        if (s.collectionId) {
          const col = await db.select().from(collectionsTable).where(eq(collectionsTable.id, s.collectionId)).limit(1);
          collectionName = col[0]?.name ?? null;
        }
        return {
          ...s,
          tags: tagRows.map((t) => t.name),
          collectionName,
          createdAt: s.createdAt.toISOString(),
          updatedAt: s.updatedAt.toISOString(),
        };
      })
    );
    res.json({ snippets: results, exportedAt: new Date().toISOString() });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/snippets/import
router.post("/import", async (req: Request, res: Response) => {
  try {
    const { snippets } = req.body;
    if (!Array.isArray(snippets)) {
      res.status(400).json({ error: "snippets must be an array" });
      return;
    }
    let imported = 0;
    for (const s of snippets) {
      const [created] = await db
        .insert(snippetsTable)
        .values({
          title: s.title || "Untitled",
          description: s.description,
          code: s.code || "",
          language: s.language || "text",
          collectionId: s.collectionId,
          isFavorite: s.isFavorite ?? false,
        })
        .returning();
      if (s.tags && Array.isArray(s.tags) && s.tags.length > 0) {
        await syncSnippetTags(created.id, s.tags);
      }
      imported++;
    }
    res.json({ imported, message: `Imported ${imported} snippets` });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/snippets
router.post("/", async (req: Request, res: Response) => {
  try {
    const { title, description, code, language, collectionId, tags } = req.body;
    const [created] = await db
      .insert(snippetsTable)
      .values({ title, description, code, language, collectionId: collectionId || null, isFavorite: false })
      .returning();
    if (tags && tags.length > 0) {
      await syncSnippetTags(created.id, tags);
    }
    const result = await getSnippetWithTags(created.id);
    res.status(201).json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /api/snippets/:id
router.get("/:id", async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    const result = await getSnippetWithTags(id);
    if (!result) {
      res.status(404).json({ error: "Not found" });
      return;
    }
    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// PUT /api/snippets/:id
router.put("/:id", async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    const { title, description, code, language, collectionId, tags } = req.body;

    // Save version before update
    const existing = await db.select().from(snippetsTable).where(eq(snippetsTable.id, id)).limit(1);
    if (!existing[0]) {
      res.status(404).json({ error: "Not found" });
      return;
    }
    await db.insert(snippetVersionsTable).values({
      snippetId: id,
      title: existing[0].title,
      description: existing[0].description,
      code: existing[0].code,
      language: existing[0].language,
    });

    const [updated] = await db
      .update(snippetsTable)
      .set({
        title,
        description: description ?? null,
        code,
        language,
        collectionId: collectionId ?? null,
        updatedAt: new Date(),
      })
      .where(eq(snippetsTable.id, id))
      .returning();

    if (tags !== undefined) {
      await syncSnippetTags(id, tags);
    }

    const result = await getSnippetWithTags(id);
    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// DELETE /api/snippets/:id
router.delete("/:id", async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    await db.delete(snippetsTable).where(eq(snippetsTable.id, id));
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/snippets/:id/duplicate
router.post("/:id/duplicate", async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    const original = await getSnippetWithTags(id);
    if (!original) {
      res.status(404).json({ error: "Not found" });
      return;
    }
    const [created] = await db
      .insert(snippetsTable)
      .values({
        title: `${original.title} (copy)`,
        description: original.description,
        code: original.code,
        language: original.language,
        collectionId: original.collectionId,
        isFavorite: false,
      })
      .returning();
    if (original.tags.length > 0) {
      await syncSnippetTags(created.id, original.tags);
    }
    const result = await getSnippetWithTags(created.id);
    res.status(201).json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/snippets/:id/favorite
router.post("/:id/favorite", async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    const existing = await db.select().from(snippetsTable).where(eq(snippetsTable.id, id)).limit(1);
    if (!existing[0]) {
      res.status(404).json({ error: "Not found" });
      return;
    }
    await db
      .update(snippetsTable)
      .set({ isFavorite: !existing[0].isFavorite, updatedAt: new Date() })
      .where(eq(snippetsTable.id, id));
    const result = await getSnippetWithTags(id);
    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /api/snippets/:id/share
router.get("/:id/share", async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    const existing = await db.select().from(snippetsTable).where(eq(snippetsTable.id, id)).limit(1);
    if (!existing[0]) {
      res.status(404).json({ error: "Not found" });
      return;
    }
    let shareToken = existing[0].shareToken;
    if (!shareToken) {
      shareToken = crypto.randomBytes(16).toString("hex");
      await db.update(snippetsTable).set({ shareToken }).where(eq(snippetsTable.id, id));
    }
    const host = req.headers.host || "localhost";
    const protocol = req.headers["x-forwarded-proto"] || "https";
    const shareUrl = `${protocol}://${host}/shared/${shareToken}`;
    res.json({ shareToken, shareUrl });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /api/snippets/:id/versions
router.get("/:id/versions", async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    const versions = await db
      .select()
      .from(snippetVersionsTable)
      .where(eq(snippetVersionsTable.snippetId, id))
      .orderBy(desc(snippetVersionsTable.createdAt));
    res.json(
      versions.map((v) => ({
        ...v,
        createdAt: v.createdAt.toISOString(),
      }))
    );
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/snippets/:id/versions/:versionId/restore
router.post("/:id/versions/:versionId/restore", async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    const versionId = parseInt(req.params.versionId);

    const version = await db
      .select()
      .from(snippetVersionsTable)
      .where(and(eq(snippetVersionsTable.id, versionId), eq(snippetVersionsTable.snippetId, id)))
      .limit(1);

    if (!version[0]) {
      res.status(404).json({ error: "Version not found" });
      return;
    }

    // Save current as version before restoring
    const existing = await db.select().from(snippetsTable).where(eq(snippetsTable.id, id)).limit(1);
    if (existing[0]) {
      await db.insert(snippetVersionsTable).values({
        snippetId: id,
        title: existing[0].title,
        description: existing[0].description,
        code: existing[0].code,
        language: existing[0].language,
      });
    }

    await db
      .update(snippetsTable)
      .set({
        title: version[0].title,
        description: version[0].description,
        code: version[0].code,
        language: version[0].language,
        updatedAt: new Date(),
      })
      .where(eq(snippetsTable.id, id));

    const result = await getSnippetWithTags(id);
    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
