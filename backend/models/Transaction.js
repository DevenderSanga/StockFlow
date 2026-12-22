const mongoose = require("mongoose");

const transactionSchema = new mongoose.Schema(
  {
    transactionNumber: {
      type: String,
      required: true,
      trim: true,
    },
    type: {
      type: String,
      enum: ["Purchase", "Sale", "Stock In", "Stock Out", "Adjustment"],
      required: true,
    },
    referenceId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    referenceModel: {
      type: String,
      enum: ["Purchase", "Sales", "Stock", null],
      default: null,
    },
    description: {
      type: String,
      trim: true,
      default: "",
    },
    totalAmount: {
      type: Number,
      min: 0,
      default: 0,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    clientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Client",
      required: true,
    },
  },
  { timestamps: true }
);

transactionSchema.index(
  { clientId: 1, transactionNumber: 1 },
  { unique: true }
);

transactionSchema.index({ clientId: 1, createdAt: -1 });

module.exports = mongoose.model("Transaction", transactionSchema);