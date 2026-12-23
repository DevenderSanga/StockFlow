
const express = require("express");
const router = express.Router();

const {
    createInvitation,
    getWarehouseUsers,
    getInvitations,
} = require("../controllers/invitationController");

const {
    protect,
    authorize,
} = require("../middleware/authMiddleware");

// Get registered Warehouse users
router.get(
    "/users",
    protect,
    authorize("admin"),
    getWarehouseUsers
);

// Get company invitations
router.get(
    "/",
    protect,
    authorize("admin"),
    getInvitations
);

// Create Warehouse invitation
router.post(
    "/",
    protect,
    authorize("admin"),
    createInvitation
);

module.exports = router;
