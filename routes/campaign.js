const express = require("express");
const router = express.Router();
const { campaignState, settingsStore } = require("../state");
const { runCampaign } = require("../controllers/campaignController");

router.get("/campaign/status", (req, res) => {
    res.json({
        state: campaignState.state,
        uploaded: campaignState.uploaded,
        delivered: campaignState.delivered,
        failed: campaignState.failed,
        remaining: campaignState.remaining,
        csvFile: campaignState.csvFile,
        feed: campaignState.feed.slice(-100),
        hasApiKey: !!settingsStore.active,
    });
});

router.post("/campaign/start", async (req, res) => {
    if (campaignState.state === "running") {
        return res.status(400).json({ error: "Campaign already running" });
    }
    if (!campaignState.recipients || campaignState.recipients.length === 0) {
        return res.status(400).json({ error: "No CSV uploaded" });
    }
    if (!settingsStore.active) {
        return res.status(400).json({ error: "No API key configured" });
    }
    const { delay = 0, randomDelay = false } = req.body;
    campaignState.state = "running";
    campaignState.delivered = 0;
    campaignState.failed = 0;
    campaignState.remaining = campaignState.recipients.length;
    campaignState.feed = [];
    campaignState.paused = false;
    campaignState.stopped = false;
    campaignState.delay = delay;
    campaignState.randomDelay = randomDelay;
    res.json({ success: true });
    runCampaign();
});

router.post("/campaign/pause", (req, res) => {
    if (campaignState.state !== "running") {
        return res.status(400).json({ error: "Campaign is not running" });
    }
    campaignState.state = "paused";
    campaignState.paused = true;
    campaignState.feed.push({ type: "info", message: "Campaign paused", time: new Date().toISOString() });
    res.json({ success: true });
});

router.post("/campaign/resume", (req, res) => {
    if (campaignState.state !== "paused") {
        return res.status(400).json({ error: "Campaign is not paused" });
    }
    campaignState.state = "running";
    campaignState.paused = false;
    campaignState.feed.push({ type: "info", message: "Campaign resumed", time: new Date().toISOString() });
    res.json({ success: true });
});

router.post("/campaign/stop", (req, res) => {
    campaignState.state = "stopped";
    campaignState.paused = false;
    campaignState.stopped = true;
    campaignState.feed.push({ type: "info", message: "Campaign stopped by user", time: new Date().toISOString() });
    res.json({ success: true });
});

module.exports = router;
