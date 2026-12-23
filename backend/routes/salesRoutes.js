
const express = require("express");
const router = express.Router();

const {
  getSales,
  getSaleById,
  createSale,
  completeSale,
    cancelSale,
} = require("../controllers/salesController");

const {
  protect,
  authorize,
} = require("../middleware/authMiddleware");

// View sales
router.get("/", protect, getSales);

// View single sale
router.get("/:id", protect, getSaleById);

// Create sale (Admin only)
router.post("/", protect, authorize("admin"), createSale);
router.post("/:id/complete", protect, authorize("admin"), completeSale);
router.post("/:id/cancel", protect, authorize("admin"), cancelSale);
module.exports = router;
