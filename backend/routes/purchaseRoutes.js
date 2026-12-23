const express = require("express");
const router = express.Router();

const {
  getPurchases,
  getPurchaseById,
  createPurchase,
  receivePurchase,
    cancelPurchase,
} = require("../controllers/purchaseController");

const {
  protect,
  authorize,
} = require("../middleware/authMiddleware");

// Both Admin and Warehouse can view purchases
router.get("/", protect, getPurchases);
router.get("/:id", protect, getPurchaseById);

// Only Admin can create purchases
router.post("/", protect, authorize("admin"), createPurchase);
router.post("/:id/receive", protect, authorize("admin"), receivePurchase);
router.post("/:id/cancel", protect, authorize("admin"), cancelPurchase);

module.exports = router;