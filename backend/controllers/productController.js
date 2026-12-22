
const mongoose = require("mongoose");
const crypto = require("crypto");

const Product = require("../models/Product");
const Stock = require("../models/Stock");
const Transaction = require("../models/Transaction");

const syncProductAlerts = require("../utils/syncProductAlerts");

// GET ALL PRODUCTS
const getProducts = async (req, res) => {
  try {
    const products = await Product.find({
      clientId: req.user.clientId,
    }).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: products.length,
      products,
    });
  } catch (error) {
    console.error("Get products error:", error.message);

    res.status(500).json({
      success: false,
      message: "Failed to fetch products",
    });
  }
};

// GET SINGLE PRODUCT
const getProductById = async (req, res) => {
  try {
    const product = await Product.findOne({
      _id: req.params.id,
      clientId: req.user.clientId,
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    res.status(200).json({
      success: true,
      product,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: "Invalid product ID",
    });
  }
};

// CREATE PRODUCT
const createProduct = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const {
      name,
      sku,
      category,
      supplier,
      quantity,
      minStock,
      price,
      status,
    } = req.body;

    if (
      !name ||
      !sku ||
      quantity === undefined ||
      minStock === undefined ||
      price === undefined
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required product fields",
      });
    }

    const normalizedSku = sku.trim().toUpperCase();

    let product;

    await session.withTransaction(async () => {
      const existingProduct = await Product.findOne({
        sku: normalizedSku,
        clientId: req.user.clientId,
      }).session(session);

      if (existingProduct) {
        const error = new Error(
          "SKU already exists in your company"
        );
        error.statusCode = 409;
        throw error;
      }

      const [createdProduct] = await Product.create(
        [
          {
            name,
            sku: normalizedSku,
            category,
            supplier,
            quantity,
            minStock,
            price,
            status,
            clientId: req.user.clientId,
          },
        ],
        { session }
      );

      // Generate alerts if opening stock is low or zero
      await syncProductAlerts(
        createdProduct,
        req.user.clientId,
        session
      );

      product = createdProduct;
    });

    res.status(201).json({
      success: true,
      message: "Product created successfully",
      product,
    });
  } catch (error) {
    console.error("Create product error:", error.message);

    res.status(error.statusCode || 400).json({
      success: false,
      message:
        error.code === 11000
          ? "SKU already exists"
          : error.statusCode
            ? error.message
            : error.message || "Failed to create product",
    });
  } finally {
    await session.endSession();
  }
};

// UPDATE PRODUCT
const updateProduct = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    let updatedProduct;

    await session.withTransaction(async () => {
      const product = await Product.findOne({
        _id: req.params.id,
        clientId: req.user.clientId,
      }).session(session);

      if (!product) {
        const error = new Error("Product not found");
        error.statusCode = 404;
        throw error;
      }

      const previousQuantity = product.quantity;

      const allowedFields = [
        "name",
        "sku",
        "category",
        "supplier",
        "quantity",
        "minStock",
        "price",
        "status",
      ];

      allowedFields.forEach((field) => {
        if (req.body[field] !== undefined) {
          product[field] =
            field === "sku"
              ? req.body[field].trim().toUpperCase()
              : req.body[field];
        }
      });

      await product.save({ session });

      // Record quantity changes as stock adjustments
      if (product.quantity !== previousQuantity) {
        const difference = Math.abs(
          product.quantity - previousQuantity
        );

        const transactionNumber =
          `TR-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`;

        await Stock.create(
          [
            {
              product: product._id,
              type: "Adjustment",
              quantity: difference,
              previousQuantity,
              newQuantity: product.quantity,
              reason: "Product quantity updated",
              createdBy: req.user._id,
              clientId: req.user.clientId,
            },
          ],
          { session }
        );

        await Transaction.create(
          [
            {
              transactionNumber,
              type: "Adjustment",
              description:
                `Manual quantity adjustment for ${product.name}`,
              totalAmount: 0,
              createdBy: req.user._id,
              clientId: req.user.clientId,
            },
          ],
          { session }
        );
      }

      // Update alerts after quantity or minimum stock changes
      await syncProductAlerts(
        product,
        req.user.clientId,
        session
      );

      updatedProduct = product;
    });

    res.status(200).json({
      success: true,
      message: "Product updated successfully",
      product: updatedProduct,
    });
  } catch (error) {
    console.error("Update product error:", error.message);

    res.status(error.statusCode || 400).json({
      success: false,
      message:
        error.code === 11000
          ? "SKU already exists"
          : error.message || "Failed to update product",
    });
  } finally {
    await session.endSession();
  }
};

// DELETE PRODUCT
const deleteProduct = async (req, res) => {
  try {
    const product = await Product.findOne({
      _id: req.params.id,
      clientId: req.user.clientId,
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    await product.deleteOne();

    res.status(200).json({
      success: true,
      message: "Product deleted successfully",
    });
  } catch (error) {
    console.error("Delete product error:", error.message);

    res.status(400).json({
      success: false,
      message: "Unable to delete product",
    });
  }
};

module.exports = {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
};
