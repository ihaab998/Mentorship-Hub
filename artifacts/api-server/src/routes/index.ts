import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import mentorsRouter from "./mentors";
import menteesRouter from "./mentees";
import allocationsRouter from "./allocations";
import interactionsRouter from "./interactions";
import dashboardRouter from "./dashboard";
import reportsRouter from "./reports";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/auth", authRouter);
router.use("/mentors", mentorsRouter);
router.use("/mentees", menteesRouter);
router.use("/allocations", allocationsRouter);
router.use("/interactions", interactionsRouter);
router.use("/dashboard", dashboardRouter);
router.use("/reports", reportsRouter);

export default router;
