const express = require("express");
const router = express.Router();
const controller = require("../controllers/readingsController");
const auth = require("../middleware/auth");

router.get("/", auth, controller.dashboard);

module.exports = router;
