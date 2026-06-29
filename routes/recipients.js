const express = require("express");
const router = express.Router();

router.get("/recipients", (req, res) => {
    const { campaignState } = require("../state");
    res.json({ recipients: campaignState.recipients || [] });
});

router.post("/recipients/clear", (req, res) => {
    const { campaignState } = require("../state");
    campaignState.recipients = [];
    campaignState.uploaded = 0;
    campaignState.delivered = 0;
    campaignState.failed = 0;
    campaignState.remaining = 0;
    campaignState.csvFile = null;
    campaignState.state = "idle";
    res.json({ success: true });
});

module.exports = router;
