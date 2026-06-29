const express = require("express");

const router = express.Router();

const { start } = require("../controllers/startController");

router.get("/start", start);

module.exports = router;