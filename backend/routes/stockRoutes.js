
const express = require("express");
const router = express.Router();

const {
  getStockMovements,
  getStockMovementById,
  adjustStock,
} = require("../controllers/stockController");

const {
  protect,
  authorize,
} = require("../middleware/authMiddleware");

// View stock movements (Admin and Warehouse)
router.get("/", protect, getStockMovements);

// View single stock movement
router.get("/:id", protect, getStockMovementById);

// Manual stock adjustment (Admin and Warehouse)
router.post(
  "/adjust",
  protect,
  authorize("admin", "warehouse"),
  adjustStock
);

module.exports = router;
