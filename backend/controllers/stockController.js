
const mongoose = require("mongoose");
const crypto = require("crypto");

const Stock = require("../models/Stock");
const Product = require("../models/Product");
const Transaction = require("../models/Transaction");

const syncProductAlerts = require("../utils/syncProductAlerts");

// GET ALL STOCK MOVEMENTS
const getStockMovements = async (req, res) => {
  try {
    const movements = await Stock.find({
      clientId: req.user.clientId,
    })
      .populate("product", "name sku")
      .populate("createdBy", "name")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: movements.length,
      movements,
    });
  } catch (error) {
    console.error("Get stock movements error:", error.message);

    res.status(500).json({
      success: false,
      message: "Failed to fetch stock movements",
    });
  }
};

// GET SINGLE STOCK MOVEMENT
const getStockMovementById = async (req, res) => {
  try {
    const movement = await Stock.findOne({
      _id: req.params.id,
      clientId: req.user.clientId,
    })
      .populate("product", "name sku")
      .populate("createdBy", "name");

    if (!movement) {
      return res.status(404).json({
        success: false,
        message: "Stock movement not found",
      });
    }

    res.status(200).json({
      success: true,
      movement,
    });
  } catch (error) {
    console.error("Get stock movement error:", error.message);

    res.status(500).json({
      success: false,
      message: "Failed to fetch stock movement",
    });
  }
};

// MANUAL STOCK ADJUSTMENT
const adjustStock = async (req, res) => {
  const { productId, type, quantity, reason } = req.body;

  if (
    !productId ||
    !["Stock In", "Stock Out"].includes(type) ||
    !Number.isInteger(Number(quantity)) ||
    Number(quantity) <= 0
  ) {
    return res.status(400).json({
      success: false,
      message:
        "Valid product, movement type and positive quantity are required",
    });
  }

  const session = await mongoose.startSession();

  try {
    let movement;

    await session.withTransaction(async () => {
      const product = await Product.findOne({
        _id: productId,
        clientId: req.user.clientId,
      }).session(session);

      if (!product) {
        const error = new Error("Product not found");
        error.statusCode = 404;
        throw error;
      }

      const previousQuantity = product.quantity;
      const adjustmentQuantity = Number(quantity);

      if (
        type === "Stock Out" &&
        previousQuantity < adjustmentQuantity
      ) {
        const error = new Error("Insufficient stock");
        error.statusCode = 400;
        throw error;
      }

      const newQuantity =
        type === "Stock In"
          ? previousQuantity + adjustmentQuantity
          : previousQuantity - adjustmentQuantity;

      product.quantity = newQuantity;

      await product.save({ session });

      const [createdMovement] = await Stock.create(
        [
          {
            product: product._id,
            type,
            quantity: adjustmentQuantity,
            previousQuantity,
            newQuantity,
            reason: reason || "Manual stock adjustment",
            createdBy: req.user._id,
            clientId: req.user.clientId,
          },
        ],
        { session }
      );

      const transactionNumber =
        `TR-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`;

      await Transaction.create(
        [
          {
            transactionNumber,
            type,
            referenceId: createdMovement._id,
            referenceModel: "Stock",
            description: `${type}: ${product.name} (${adjustmentQuantity} units)`,
            totalAmount: 0,
            createdBy: req.user._id,
            clientId: req.user.clientId,
          },
        ],
        { session }
      );

      await syncProductAlerts(
        product,
        req.user.clientId,
        session
      );

      movement = createdMovement;
    });

    res.status(201).json({
      success: true,
      message: "Stock adjusted successfully",
      movement,
    });
  } catch (error) {
    console.error("Adjust stock error:", error.message);

    res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode
        ? error.message
        : "Failed to adjust stock",
    });
  } finally {
    await session.endSession();
  }
};

module.exports = {
  getStockMovements,
  getStockMovementById,
  adjustStock,
};
