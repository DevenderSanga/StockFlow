const Supplier = require("../models/Supplier");

// GET ALL SUPPLIERS
const getSuppliers = async (req, res) => {
  try {
    const suppliers = await Supplier.find({
      clientId: req.user.clientId,
    }).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: suppliers.length,
      suppliers,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch suppliers",
    });
  }
};

// GET SINGLE SUPPLIER
const getSupplierById = async (req, res) => {
  try {
    const supplier = await Supplier.findOne({
      _id: req.params.id,
      clientId: req.user.clientId,
    });

    if (!supplier) {
      return res.status(404).json({
        success: false,
        message: "Supplier not found",
      });
    }

    res.status(200).json({
      success: true,
      supplier,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch supplier",
    });
  }
};

// CREATE SUPPLIER
const createSupplier = async (req, res) => {
  try {
    const {
      name,
      contactPerson,
      email,
      phone,
      address,
      status,
    } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Supplier name is required",
      });
    }

    const existingSupplier = await Supplier.findOne({
      name: name.trim(),
      clientId: req.user.clientId,
    });

    if (existingSupplier) {
      return res.status(409).json({
        success: false,
        message: "Supplier name already exists in your company",
      });
    }

    const supplier = await Supplier.create({
      name: name.trim(),
      contactPerson,
      email,
      phone,
      address,
      status,
      clientId: req.user.clientId,
    });

    res.status(201).json({
      success: true,
      message: "Supplier created successfully",
      supplier,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Supplier name already exists in your company",
      });
    }

    res.status(500).json({
      success: false,
      message: "Failed to create supplier",
    });
  }
};

// UPDATE SUPPLIER
const updateSupplier = async (req, res) => {
  try {
    const supplier = await Supplier.findOne({
      _id: req.params.id,
      clientId: req.user.clientId,
    });

    if (!supplier) {
      return res.status(404).json({
        success: false,
        message: "Supplier not found",
      });
    }

    const allowedFields = [
      "name",
      "contactPerson",
      "email",
      "phone",
      "address",
      "status",
    ];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        supplier[field] = req.body[field];
      }
    });

    await supplier.save();

    res.status(200).json({
      success: true,
      message: "Supplier updated successfully",
      supplier,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Supplier name already exists in your company",
      });
    }

    res.status(500).json({
      success: false,
      message: "Failed to update supplier",
    });
  }
};

// DELETE SUPPLIER
const deleteSupplier = async (req, res) => {
  try {
    const supplier = await Supplier.findOne({
      _id: req.params.id,
      clientId: req.user.clientId,
    });

    if (!supplier) {
      return res.status(404).json({
        success: false,
        message: "Supplier not found",
      });
    }

    await supplier.deleteOne();

    res.status(200).json({
      success: true,
      message: "Supplier deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to delete supplier",
    });
  }
};

module.exports = {
  getSuppliers,
  getSupplierById,
  createSupplier,
  updateSupplier,
  deleteSupplier,
};