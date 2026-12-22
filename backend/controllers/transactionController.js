
const Transaction = require("../models/Transaction");

// GET ALL TRANSACTIONS
const getTransactions = async (req, res) => {
  try {
    const transactions = await Transaction.find({
      clientId: req.user.clientId,
    })
      .populate("createdBy", "name")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: transactions.length,
      transactions,
    });
  } catch (error) {
    console.error("Get transactions error:", error.message);

    res.status(500).json({
      success: false,
      message: "Failed to fetch transactions",
    });
  }
};

// GET SINGLE TRANSACTION
const getTransactionById = async (req, res) => {
  try {
    const transaction = await Transaction.findOne({
      _id: req.params.id,
      clientId: req.user.clientId,
    }).populate("createdBy", "name");

    if (!transaction) {
      return res.status(404).json({
        success: false,
        message: "Transaction not found",
      });
    }

    res.status(200).json({
      success: true,
      transaction,
    });
  } catch (error) {
    console.error("Get transaction error:", error.message);

    res.status(500).json({
      success: false,
      message: "Failed to fetch transaction",
    });
  }
};

module.exports = {
  getTransactions,
  getTransactionById,
};
