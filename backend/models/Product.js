
const mongoose = require("mongoose");

const productSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, "Product name is required"],
            trim: true,
        },

        sku: {
            type: String,
            required: true,
            uppercase: true,
            trim: true,
        },

        category: {
            type: String,
            required: [true, "Category is required"],
            trim: true,
            default: "Electronics",
        },

        supplier: {
            type: String,
            trim: true,
            default: "",
        },

        quantity: {
            type: Number,
            required: true,
            min: 0,
            validate: {
                validator: Number.isInteger,
                message: "Quantity must be a whole number",
            },
        },

        minStock: {
            type: Number,
            required: true,
            min: 0,
            validate: {
                validator: Number.isInteger,
                message: "Minimum stock must be a whole number",
            },
        },

        price: {
            type: Number,
            required: true,
            min: 0,
        },

        status: {
            type: String,
            enum: ["Active", "Inactive"],
            default: "Active",
        },
        clientId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Client",
            required: true,
        },
    },

    {
        timestamps: true,
    }
);

productSchema.index(
  { clientId: 1, sku: 1 },
  { unique: true }
);

module.exports = mongoose.model("Product", productSchema);
