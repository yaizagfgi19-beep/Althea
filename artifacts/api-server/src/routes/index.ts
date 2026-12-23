import { Router, type IRouter } from "express";
import healthRouter from "./health";
import appointmentsRouter from "./appointments";
import employeesRouter from "./employees";

const router: IRouter = Router();

router.use(healthRouter);
router.use(appointmentsRouter);
router.use(employeesRouter);

export default router;
