const express = require("express");
const router = express.Router();

const {
  getSuppliers,
  getSupplierById,
  createSupplier,
  updateSupplier,
  deleteSupplier,
} = require("../controllers/supplierController");

const {
  protect,
  authorize,
} = require("../middleware/authMiddleware");

// Both Admin and Warehouse can view suppliers
router.get("/", protect, getSuppliers);
router.get("/:id", protect, getSupplierById);

// Only Admin can manage suppliers
router.post("/", protect, authorize("admin"), createSupplier);
router.put("/:id", protect, authorize("admin"), updateSupplier);
router.delete("/:id", protect, authorize("admin"), deleteSupplier);

module.exports = router;