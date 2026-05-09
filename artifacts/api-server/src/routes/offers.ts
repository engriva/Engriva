import { Router, type IRouter } from "express";
import { db, offersTable } from "@workspace/db";
import { ListOffersResponse } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/offers", async (_req, res): Promise<void> => {
  const offers = await db.select().from(offersTable);
  res.json(ListOffersResponse.parse(offers));
});

export default router;
