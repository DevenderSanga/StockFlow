
const mongoose = require("mongoose");
const crypto = require("crypto");

const Purchase = require("../models/Purchase");
const Supplier = require("../models/Supplier");
const Product = require("../models/Product");
const Stock = require("../models/Stock");
const Transaction = require("../models/Transaction");

const syncProductAlerts = require("../utils/syncProductAlerts");

// GET ALL PURCHASES
const getPurchases = async (req, res) => {
  try {
    const purchases = await Purchase.find({
      clientId: req.user.clientId,
    })
      .populate("supplier", "name")
      .populate("items.product", "name sku")
      .populate("createdBy", "name")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: purchases.length,
      purchases,
    });
  } catch (error) {
    console.error("Get purchases error:", error.message);

    res.status(500).json({
      success: false,
      message: "Failed to fetch purchases",
    });
  }
};

// GET SINGLE PURCHASE
const getPurchaseById = async (req, res) => {
  try {
    const purchase = await Purchase.findOne({
      _id: req.params.id,
      clientId: req.user.clientId,
    })
      .populate("supplier", "name")
      .populate("items.product", "name sku")
      .populate("createdBy", "name");

    if (!purchase) {
      return res.status(404).json({
        success: false,
        message: "Purchase not found",
      });
    }

    res.status(200).json({
      success: true,
      purchase,
    });
  } catch (error) {
    console.error("Get purchase error:", error.message);

    res.status(500).json({
      success: false,
      message: "Failed to fetch purchase",
    });
  }
};

// CREATE PURCHASE
const createPurchase = async (req, res) => {
  try {
    const { purchaseNumber, supplier, items, notes } = req.body;

    if (
      !purchaseNumber ||
      !supplier ||
      !Array.isArray(items) ||
      items.length === 0
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Purchase number, supplier and at least one item are required",
      });
    }

    const validSupplier = await Supplier.findOne({
      _id: supplier,
      clientId: req.user.clientId,
    });

    if (!validSupplier) {
      return res.status(400).json({
        success: false,
        message: "Invalid supplier for this company",
      });
    }

    let totalAmount = 0;
    const purchaseItems = [];

    for (const item of items) {
      const quantity = Number(item.quantity);
      const unitPrice = Number(item.unitPrice);

      if (
        !item.product ||
        !Number.isInteger(quantity) ||
        quantity < 1 ||
        !Number.isFinite(unitPrice) ||
        unitPrice < 0
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Each item must have a valid product, quantity and unit price",
        });
      }

      const validProduct = await Product.findOne({
        _id: item.product,
        clientId: req.user.clientId,
      });

      if (!validProduct) {
        return res.status(400).json({
          success: false,
          message:
            "One or more products do not belong to your company",
        });
      }

      const total = quantity * unitPrice;
      totalAmount += total;

      purchaseItems.push({
        product: validProduct._id,
        quantity,
        unitPrice,
        total,
      });
    }

    const purchase = await Purchase.create({
      purchaseNumber: purchaseNumber.trim(),
      supplier: validSupplier._id,
      items: purchaseItems,
      totalAmount,
      notes,
      createdBy: req.user._id,
      clientId: req.user.clientId,
    });

    res.status(201).json({
      success: true,
      message: "Purchase created successfully",
      purchase,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Purchase number already exists in your company",
      });
    }

    console.error("Create purchase error:", error.message);

    res.status(500).json({
      success: false,
      message: "Failed to create purchase",
    });
  }
};

// RECEIVE PURCHASE
const receivePurchase = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    let receivedPurchase;

    await session.withTransaction(async () => {
      const purchase = await Purchase.findOne({
        _id: req.params.id,
        clientId: req.user.clientId,
      }).session(session);

      if (!purchase) {
        const error = new Error("Purchase not found");
        error.statusCode = 404;
        throw error;
      }

      if (purchase.status !== "Pending") {
        const error = new Error(
          `Cannot receive a purchase with status ${purchase.status}`
        );
        error.statusCode = 400;
        throw error;
      }

      // Update stock and create movement records
      for (const item of purchase.items) {
        const product = await Product.findOneAndUpdate(
          {
            _id: item.product,
            clientId: req.user.clientId,
          },
          {
            $inc: { quantity: item.quantity },
          },
          {
            new: true,
            session,
          }
        );

        if (!product) {
          const error = new Error(
            "A product in this purchase was not found"
          );
          error.statusCode = 404;
          throw error;
        }

        const previousQuantity =
          product.quantity - item.quantity;

        // Create Stock In movement
        await Stock.create(
          [
            {
              product: product._id,
              type: "Stock In",
              quantity: item.quantity,
              previousQuantity,
              newQuantity: product.quantity,
              reason: "Purchase received",
              reference: purchase.purchaseNumber,
              createdBy: req.user._id,
              clientId: req.user.clientId,
            },
          ],
          { session }
        );

        // Synchronize automatic stock alerts
        await syncProductAlerts(
          product,
          req.user.clientId,
          session
        );
      }

      // Create one transaction for the entire purchase
      const transactionNumber =
        `TR-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`;

      await Transaction.create(
        [
          {
            transactionNumber,
            type: "Purchase",
            referenceId: purchase._id,
            referenceModel: "Purchase",
            description: `Purchase ${purchase.purchaseNumber} received`,
            totalAmount: purchase.totalAmount,
            createdBy: req.user._id,
            clientId: req.user.clientId,
          },
        ],
        { session }
      );

      // Update purchase status
      purchase.status = "Received";

      await purchase.save({ session });

      receivedPurchase = purchase;
    });

    res.status(200).json({
      success: true,
      message:
        "Purchase received, stock updated and transaction recorded successfully",
      purchase: receivedPurchase,
    });
  } catch (error) {
    console.error("Receive purchase error:", error.message);

    res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode
        ? error.message
        : "Failed to receive purchase",
    });
  } finally {
    await session.endSession();
  }
};

// CANCEL PURCHASE
const cancelPurchase = async (req, res) => {
  try {
    const purchase = await Purchase.findOne({
      _id: req.params.id,
      clientId: req.user.clientId,
    });

    if (!purchase) {
      return res.status(404).json({
        success: false,
        message: "Purchase not found",
      });
    }

    if (purchase.status !== "Pending") {
      return res.status(400).json({
        success: false,
        message: "Only pending purchases can be cancelled",
      });
    }

    purchase.status = "Cancelled";

    await purchase.save();

    res.status(200).json({
      success: true,
      message: "Purchase cancelled successfully",
      purchase,
    });
  } catch (error) {
    console.error("Cancel purchase error:", error.message);

    res.status(500).json({
      success: false,
      message: "Failed to cancel purchase",
    });
  }
};

module.exports = {
  getPurchases,
  getPurchaseById,
  createPurchase,
  receivePurchase,
  cancelPurchase,
};
    