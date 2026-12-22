
const Alert = require("../models/Alert");

// GET ALL ALERTS
const getAlerts = async (req, res) => {
  try {
    const alerts = await Alert.find({
      clientId: req.user.clientId,
    })
      .populate("product", "name sku quantity minStock")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: alerts.length,
      alerts,
    });
  } catch (error) {
    console.error("Get alerts error:", error.message);

    res.status(500).json({
      success: false,
      message: "Failed to fetch alerts",
    });
  }
};

// GET SINGLE ALERT
const getAlertById = async (req, res) => {
  try {
    const alert = await Alert.findOne({
      _id: req.params.id,
      clientId: req.user.clientId,
    }).populate("product", "name sku quantity minStock");

    if (!alert) {
      return res.status(404).json({
        success: false,
        message: "Alert not found",
      });
    }

    res.status(200).json({
      success: true,
      alert,
    });
  } catch (error) {
    console.error("Get alert error:", error.message);

    res.status(500).json({
      success: false,
      message: "Failed to fetch alert",
    });
  }
};

// RESOLVE ALERT
const resolveAlert = async (req, res) => {
  try {
    const alert = await Alert.findOne({
      _id: req.params.id,
      clientId: req.user.clientId,
      status: "Active",
    });

    if (!alert) {
      return res.status(404).json({
        success: false,
        message: "Active alert not found",
      });
    }

    alert.status = "Resolved";
    alert.resolvedAt = new Date();

    await alert.save();

    res.status(200).json({
      success: true,
      message: "Alert resolved successfully",
      alert,
    });
  } catch (error) {
    console.error("Resolve alert error:", error.message);

    res.status(500).json({
      success: false,
      message: "Failed to resolve alert",
    });
  }
};

module.exports = {
  getAlerts,
  getAlertById,
  resolveAlert,
};
