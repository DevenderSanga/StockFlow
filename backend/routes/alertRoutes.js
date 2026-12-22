
const express = require("express");
const router = express.Router();

const {
  getAlerts,
  getAlertById,
  resolveAlert,
} = require("../controllers/alertController");

const {
  protect,
  authorize,
} = require("../middleware/authMiddleware");

// View all alerts
router.get("/", protect, getAlerts);

// View a single alert
router.get("/:id", protect, getAlertById);

// Resolve an alert (Admin only)
router.put("/:id/resolve", protect, authorize("admin"), resolveAlert);

module.exports = router;
