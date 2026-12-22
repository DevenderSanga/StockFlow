
const express = require("express");
const router = express.Router();

const {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
} = require("../controllers/productController");

const {
  protect,
  authorize,
} = require("../middleware/authMiddleware");

// View all products - Admin and Warehouse
router.get("/", protect, getProducts);

// View single product - Admin and Warehouse
router.get("/:id", protect, getProductById);

// Create product - Admin only
router.post("/", protect, authorize("admin"), createProduct);

// Update product - Admin only
router.put("/:id", protect, authorize("admin"), updateProduct);

// Delete product - Admin only
router.delete("/:id", protect, authorize("admin"), deleteProduct);

module.exports = router;
