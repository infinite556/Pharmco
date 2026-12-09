import express from "express";
import {
  createCategory,
  getAllCaregories,
  getCategoryById,
  deleteCategory,
  updateCategory,
} from "../controllers/categoryController.js";
import { protect, restrictTo } from "../middleware/protect.js";

const router = express.Router();

router.route("/categories").get(getAllCaregories);
router.route("/categories/:id").get(protect, getCategoryById);
router.route("/categories").post(protect, restrictTo("admin"), createCategory);
router.route("/categories/:id").patch(protect, restrictTo("admin"), updateCategory);
router.route("/categories/:id").delete(protect, restrictTo("admin"), deleteCategory);

export default router;
