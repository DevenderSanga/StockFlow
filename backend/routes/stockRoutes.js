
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

// View stock movements
router.get("/", protect, getStockMovements);

// View single stock movement
router.get("/:id", protect, getStockMovementById);

// Manual stock adjustment (Admin only)
router.post("/adjust", protect, authorize("admin"), adjustStock);

module.exports = router;
