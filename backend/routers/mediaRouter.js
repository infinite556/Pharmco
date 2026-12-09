import { Router } from "express";
import { protect, restrictTo } from "../middleware/protect.js";
import { generateUploadUrl } from "../controllers/mediaController.js";

const router = Router();

router.post("/upload-url", protect, restrictTo("admin"), generateUploadUrl);

export default router;
