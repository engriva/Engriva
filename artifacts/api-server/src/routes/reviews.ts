import { Router, type IRouter } from "express";
import { db, reviewsTable } from "@workspace/db";
import { ListReviewsResponse } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/reviews", async (_req, res): Promise<void> => {
  const reviews = await db.select().from(reviewsTable);
  res.json(ListReviewsResponse.parse(reviews));
});

export default router;
