
const express = require("express");
const router = express.Router();

const {
  getTransactions,
  getTransactionById,
} = require("../controllers/transactionController");

const { protect } = require("../middleware/authMiddleware");

// View all transactions
router.get("/", protect, getTransactions);

// View a single transaction
router.get("/:id", protect, getTransactionById);

module.exports = router;
