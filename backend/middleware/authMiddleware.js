
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Client = require("../models/Client");

const protect = async (req, res, next) => {
  try {
    let token;

    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith("Bearer ")
    ) {
      token = req.headers.authorization.split(" ")[1];
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Not authorized. No token provided.",
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await User.findById(decoded.id).select("-password");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User no longer exists.",
      });
    }

    // Every user must belong to a company
    if (!user.clientId) {
      return res.status(403).json({
        success: false,
        message: "Your account is not linked to a company.",
      });
    }

    // Verify that the company still exists and is active
    const client = await Client.findOne({
      _id: user.clientId,
      status: "active",
    });

    if (!client) {
      return res.status(403).json({
        success: false,
        message: "Your company account is inactive or unavailable.",
      });
    }

    req.user = user;
    req.client = client;

    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired token.",
    });
  }
};

const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "You do not have permission to access this resource.",
      });
    }

    next();
  };
};

module.exports = { protect, authorize };
