import { Router, type IRouter } from "express";
import healthRouter from "./health";
import productsRouter from "./products";
import categoriesRouter from "./categories";
import cartRouter from "./cart";
import reviewsRouter from "./reviews";
import offersRouter from "./offers";
import adminAuthRouter from "./admin-auth";
import emailRouter from "./email";
import authRouter from "./auth";

const router: IRouter = Router();

router.use(healthRouter);
router.use(productsRouter);
router.use(categoriesRouter);
router.use(cartRouter);
router.use(reviewsRouter);
router.use(offersRouter);
router.use(adminAuthRouter);
router.use(emailRouter);
router.use(authRouter);

export default router;
