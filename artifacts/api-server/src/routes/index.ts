import { Router, type IRouter } from "express";
import healthRouter from "./health";
import snippetsRouter from "./snippets";
import collectionsRouter from "./collections";
import tagsRouter from "./tags";
import sharedRouter from "./shared";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/snippets", snippetsRouter);
router.use("/collections", collectionsRouter);
router.use("/tags", tagsRouter);
router.use("/shared", sharedRouter);

export default router;
