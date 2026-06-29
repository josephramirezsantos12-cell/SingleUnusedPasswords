const express = require("express");
const router = express.Router();
const { getUserState } = require("../state");

router.get("/recipients", (req, res) => {
    const state = getUserState(req.user.id);
    res.json({ recipients: state.recipients || [] });
});

router.post("/recipients/clear", (req, res) => {
    const state = getUserState(req.user.id);
    state.recipients = [];
    state.uploaded   = 0;
    state.delivered  = 0;
    state.failed     = 0;
    state.remaining  = 0;
    state.csvFile    = null;
    state.state      = "idle";
    res.json({ success: true });
});

module.exports = router;
