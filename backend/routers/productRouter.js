import express from "express";
import {
  createProduct,
  getAllProducts,
  getProductById,
  updateProduct,
  deleteProduct,
  getProductsByCategory,
  getProductsByBrand,
} from "../controllers/productController.js";
import { protect, restrictTo } from "../middleware/protect.js";

const router = express.Router();

router.route("/products").get(getAllProducts);
router.get("/products/category/:categoryId", getProductsByCategory);
router.get("/products/brand/:brandId", getProductsByBrand);
router.route("/product/:id").get(protect, getProductById);
router.route("/product").post(protect, restrictTo("admin"), createProduct);
router
  .route("/product/:id")
  .patch(protect, restrictTo("admin"), updateProduct)
  .delete(protect, restrictTo("admin"), deleteProduct);
export default router;
