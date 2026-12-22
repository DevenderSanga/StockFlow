
const express = require("express");
const router = express.Router();

const {
  registerClient,
} = require("../controllers/clientController");

// Company registration with its first Admin
router.post("/register", registerClient);

module.exports = router;
