const mongoose = require("mongoose");

const alertSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    type: {
      type: String,
      enum: ["Low Stock", "Out of Stock"],
      required: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    severity: {
      type: String,
      enum: ["Warning", "Critical"],
      required: true,
    },
    status: {
      type: String,
      enum: ["Active", "Resolved"],
      default: "Active",
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
    clientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Client",
      required: true,
    },
  },
  { timestamps: true }
);

alertSchema.index({ clientId: 1, status: 1, createdAt: -1 });

alertSchema.index(
  { clientId: 1, product: 1, type: 1 },
  { unique: true, partialFilterExpression: { status: "Active" } }
);

module.exports = mongoose.model("Alert", alertSchema);