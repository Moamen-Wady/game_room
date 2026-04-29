import { Router } from "express";
import { requireAuth } from "../middleware/auth.middleware";
import { getCurrentUser } from "../controllers/user.controller";

const router = Router();

router.use(requireAuth);
router.get("/me", getCurrentUser);

export default router;
