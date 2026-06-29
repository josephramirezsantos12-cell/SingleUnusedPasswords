const express = require("express");
const router  = express.Router();
const { getUserState, getUserSettings } = require("../state");
const { runCampaign } = require("../controllers/campaignController");

router.get("/campaign/status", (req, res) => {
    const state = getUserState(req.user.id);
    const store = getUserSettings(req.user.id);
    res.json({
        state:     state.state,
        uploaded:  state.uploaded,
        delivered: state.delivered,
        failed:    state.failed,
        remaining: state.remaining,
        csvFile:   state.csvFile,
        feed:      state.feed.slice(-100),
        hasApiKey: !!store.active,
    });
});

router.post("/campaign/start", async (req, res) => {
    const state = getUserState(req.user.id);
    const store = getUserSettings(req.user.id);

    if (state.state === "running")
        return res.status(400).json({ error: "Campaign already running" });
    if (!state.recipients || state.recipients.length === 0)
        return res.status(400).json({ error: "No CSV uploaded" });
    if (!store.active)
        return res.status(400).json({ error: "No API key configured" });

    const { delay = 0, randomDelay = false } = req.body;
    state.state       = "running";
    state.delivered   = 0;
    state.failed      = 0;
    state.remaining   = state.recipients.length;
    state.feed        = [];
    state.paused      = false;
    state.stopped     = false;
    state.delay       = delay;
    state.randomDelay = randomDelay;

    res.json({ success: true });
    runCampaign(state, store);
});

router.post("/campaign/pause", (req, res) => {
    const state = getUserState(req.user.id);
    if (state.state !== "running")
        return res.status(400).json({ error: "Campaign is not running" });
    state.state  = "paused";
    state.paused = true;
    state.feed.push({ type: "info", message: "Campaign paused", time: new Date().toISOString() });
    res.json({ success: true });
});

router.post("/campaign/resume", (req, res) => {
    const state = getUserState(req.user.id);
    if (state.state !== "paused")
        return res.status(400).json({ error: "Campaign is not paused" });
    state.state  = "running";
    state.paused = false;
    state.feed.push({ type: "info", message: "Campaign resumed", time: new Date().toISOString() });
    res.json({ success: true });
});

router.post("/campaign/stop", (req, res) => {
    const state = getUserState(req.user.id);
    state.state   = "stopped";
    state.paused  = false;
    state.stopped = true;
    state.feed.push({ type: "info", message: "Campaign stopped by user", time: new Date().toISOString() });
    res.json({ success: true });
});

module.exports = router;
