
const express = require("express");
const router = express.Router();

const {
  createInvitation,
} = require("../controllers/invitationController");

const {
  protect,
  authorize,
} = require("../middleware/authMiddleware");

// Only authenticated Admins can invite Warehouse users
router.post("/", protect, authorize("admin"), createInvitation);

module.exports = router;
