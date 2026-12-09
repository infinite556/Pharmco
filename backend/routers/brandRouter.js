import express from "express";
import {
  createBrand,
  getAllBrands,
  getBrandById,
  updateBrand,
  deleteBrand,
} from "../controllers/brandController.js";
import { protect, restrictTo } from "../middleware/protect.js";
const router = express.Router();

router.route("/brands").get(getAllBrands);
router.route("/brand/:id").get(protect, getBrandById);
router.route("/brand").post(protect, restrictTo("admin"), createBrand);
router
  .route("/brand/:id")
  .patch(protect, restrictTo("admin"), updateBrand)
  .delete(protect, restrictTo("admin"), deleteBrand);
export default router;
