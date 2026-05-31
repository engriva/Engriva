import { Router, type IRouter } from "express";
import healthRouter from "./health";
import productsRouter from "./products";
import categoriesRouter from "./categories";
import cartRouter from "./cart";
import reviewsRouter from "./reviews";
import offersRouter from "./offers";
import adminAuthRouter from "./admin-auth";
import adminUsersRouter from "./admin-users";
import adminOrdersRouter from "./admin-orders";
import adminSupportRouter from "./admin-support";
import adminProductsRouter from "./admin-products";
import adminOffersRouter from "./admin-offers";
import adminDiscountCodesRouter from "./admin-discount-codes";
import adminReportsRouter from "./admin-reports";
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
router.use(adminUsersRouter);
router.use(adminOrdersRouter);
router.use(adminSupportRouter);
router.use(adminProductsRouter);
router.use(adminOffersRouter);
router.use(adminDiscountCodesRouter);
router.use(adminReportsRouter);
router.use(emailRouter);
router.use(authRouter);

export default router;
