
const mongoose = require("mongoose");
const crypto = require("crypto");

const Sales = require("../models/Sales");
const Product = require("../models/Product");
const Stock = require("../models/Stock");
const Transaction = require("../models/Transaction");

const syncProductAlerts = require("../utils/syncProductAlerts");

// GET ALL SALES
const getSales = async (req, res) => {
  try {
    const sales = await Sales.find({
      clientId: req.user.clientId,
    })
      .populate("items.product", "name sku")
      .populate("createdBy", "name")
      .populate("completedBy", "name")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: sales.length,
      sales,
    });
  } catch (error) {
    console.error("Get sales error:", error.message);

    res.status(500).json({
      success: false,
      message: "Failed to fetch sales",
    });
  }
};

// GET SINGLE SALE
const getSaleById = async (req, res) => {
  try {
    const sale = await Sales.findOne({
      _id: req.params.id,
      clientId: req.user.clientId,
    })
      .populate("items.product", "name sku")
      .populate("createdBy", "name")
      .populate("completedBy", "name");

    if (!sale) {
      return res.status(404).json({
        success: false,
        message: "Sale not found",
      });
    }

    res.status(200).json({
      success: true,
      sale,
    });
  } catch (error) {
    console.error("Get sale error:", error.message);

    res.status(500).json({
      success: false,
      message: "Failed to fetch sale",
    });
  }
};

// CREATE SALE
const createSale = async (req, res) => {
  try {
    const {
      customerName,
      customerEmail,
      customerPhone,
      notes,
      items,
    } = req.body;

    if (
      !customerName ||
      !customerName.trim() ||
      !Array.isArray(items) ||
      items.length === 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Customer name and at least one product are required",
      });
    }

    // Prevent duplicate products in one sale
    const productIds = items.map((item) =>
      String(item.productId)
    );

    if (new Set(productIds).size !== productIds.length) {
      return res.status(400).json({
        success: false,
        message: "The same product cannot be added more than once",
      });
    }

    let totalAmount = 0;
    const saleItems = [];

    for (const item of items) {
      const quantity = Number(item.quantity);
      const unitPrice = Number(item.unitPrice);

      if (
        !item.productId ||
        !Number.isInteger(quantity) ||
        quantity < 1 ||
        !Number.isFinite(unitPrice) ||
        unitPrice < 0
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Each item must have a valid product, quantity and price",
        });
      }

      const product = await Product.findOne({
        _id: item.productId,
        clientId: req.user.clientId,
      });

      if (!product) {
        return res.status(400).json({
          success: false,
          message:
            "One or more products do not belong to your company",
        });
      }

      const total = quantity * unitPrice;
      totalAmount += total;

      saleItems.push({
        product: product._id,
        productName: product.name,
        sku: product.sku,
        quantity,
        unitPrice,
        total,
      });
    }

    const salesNumber = `SO-${Date.now()}`;

    const sale = await Sales.create({
      salesNumber,
      customerName: customerName.trim(),
      customerEmail,
      customerPhone,
      notes,
      items: saleItems,
      totalAmount,
      status: "Pending",
      createdBy: req.user._id,
      clientId: req.user.clientId,
    });

    res.status(201).json({
      success: true,
      message: "Sale created successfully",
      sale,
    });
  } catch (error) {
    console.error("Create sale error:", error.message);

    res.status(500).json({
      success: false,
      message: "Failed to create sale",
    });
  }
};

// COMPLETE SALE
const completeSale = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    let completedSale;

    await session.withTransaction(async () => {
      const sale = await Sales.findOne({
        _id: req.params.id,
        clientId: req.user.clientId,
      }).session(session);

      if (!sale) {
        const error = new Error("Sale not found");
        error.statusCode = 404;
        throw error;
      }

      if (sale.status !== "Pending") {
        const error = new Error(
          "Only pending sales can be completed"
        );
        error.statusCode = 400;
        throw error;
      }

      // Deduct stock and create Stock Out movements
      for (const item of sale.items) {
        const product = await Product.findOneAndUpdate(
          {
            _id: item.product,
            clientId: req.user.clientId,
            quantity: { $gte: item.quantity },
          },
          {
            $inc: { quantity: -item.quantity },
          },
          {
            new: true,
            session,
          }
        );

        if (!product) {
          const error = new Error(
            `Insufficient stock or product unavailable: ${item.productName}`
          );
          error.statusCode = 400;
          throw error;
        }

        const previousQuantity =
          product.quantity + item.quantity;

        // Create Stock Out movement
        await Stock.create(
          [
            {
              product: product._id,
              type: "Stock Out",
              quantity: item.quantity,
              previousQuantity,
              newQuantity: product.quantity,
              reason: "Sale completed",
              reference: sale.salesNumber,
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

      // Create one transaction for the entire sale
      const transactionNumber =
        `TR-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`;

      await Transaction.create(
        [
          {
            transactionNumber,
            type: "Sale",
            referenceId: sale._id,
            referenceModel: "Sales",
            description: `Sale ${sale.salesNumber} completed`,
            totalAmount: sale.totalAmount,
            createdBy: req.user._id,
            clientId: req.user.clientId,
          },
        ],
        { session }
      );

      // Update sale status
      sale.status = "Completed";
      sale.completedBy = req.user._id;
      sale.completedAt = new Date();

      await sale.save({ session });

      completedSale = sale;
    });

    res.status(200).json({
      success: true,
      message:
        "Sale completed, stock deducted and transaction recorded successfully",
      sale: completedSale,
    });
  } catch (error) {
    console.error("Complete sale error:", error.message);

    res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode
        ? error.message
        : "Failed to complete sale",
    });
  } finally {
    await session.endSession();
  }
};

// CANCEL SALE
const cancelSale = async (req, res) => {
  try {
    const sale = await Sales.findOne({
      _id: req.params.id,
      clientId: req.user.clientId,
    });

    if (!sale) {
      return res.status(404).json({
        success: false,
        message: "Sale not found",
      });
    }

    if (sale.status !== "Pending") {
      return res.status(400).json({
        success: false,
        message: "Only pending sales can be cancelled",
      });
    }

    sale.status = "Cancelled";

    await sale.save();

    res.status(200).json({
      success: true,
      message: "Sale cancelled successfully",
      sale,
    });
  } catch (error) {
    console.error("Cancel sale error:", error.message);

    res.status(500).json({
      success: false,
      message: "Failed to cancel sale",
    });
  }
};

module.exports = {
  getSales,
  getSaleById,
  createSale,
  completeSale,
  cancelSale,
};
