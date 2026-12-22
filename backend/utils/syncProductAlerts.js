
const Alert = require("../models/Alert");

const syncProductAlerts = async (product, clientId, session) => {
  let alertType = null;
  let severity = null;
  let message = "";

  if (product.quantity === 0) {
    alertType = "Out of Stock";
    severity = "Critical";
    message = `${product.name} is out of stock.`;
  } else if (product.quantity <= product.minStock) {
    alertType = "Low Stock";
    severity = "Warning";
    message = `${product.name} has low stock. Current quantity: ${product.quantity}.`;
  }

  // Resolve alerts that are no longer applicable
  const resolveFilter = {
    clientId,
    product: product._id,
    status: "Active",
  };

  if (alertType) {
    resolveFilter.type = { $ne: alertType };
  }

  await Alert.updateMany(
    resolveFilter,
    {
      $set: {
        status: "Resolved",
        resolvedAt: new Date(),
      },
    },
    { session }
  );

  // No active alert is needed when stock is healthy
  if (!alertType) {
    return;
  }

  // Create or update the applicable active alert
  await Alert.findOneAndUpdate(
    {
      clientId,
      product: product._id,
      type: alertType,
      status: "Active",
    },
    {
      $set: {
        message,
        severity,
        resolvedAt: null,
      },
      $setOnInsert: {
        product: product._id,
        type: alertType,
        clientId,
        status: "Active",
      },
    },
    {
      new: true,
      upsert: true,
      runValidators: true,
      session,
    }
  );
};

module.exports = syncProductAlerts;
