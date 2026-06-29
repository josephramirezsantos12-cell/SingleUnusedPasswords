const express = require("express");
const router = express.Router();
const { v4: uuidv4 } = require("uuid");
const { settingsStore } = require("../state");

router.get("/settings", (req, res) => {
    const keys = settingsStore.keys.map(k => ({
        id: k.id,
        label: k.label,
        storeHash: k.storeHash,
        accessToken: k.accessToken,
        clientId: k.clientId,
        createdAt: k.createdAt,
    }));
    res.json({ keys });
});

router.post("/settings", (req, res) => {
    const { storeHash, accessToken, clientId, label } = req.body;
    if (!storeHash || !accessToken) {
        return res.status(400).json({ error: "storeHash and accessToken are required" });
    }
    const newKey = {
        id: uuidv4(),
        label: label || "BigCommerce Store",
        storeHash,
        accessToken,
        clientId: clientId || "",
        createdAt: new Date().toISOString(),
    };
    settingsStore.keys.push(newKey);
    settingsStore.active = newKey;
    res.json({ success: true, id: newKey.id });
});

router.delete("/settings/:id", (req, res) => {
    const { id } = req.params;
    const idx = settingsStore.keys.findIndex(k => k.id === id);
    if (idx === -1) return res.status(404).json({ error: "Key not found" });
    settingsStore.keys.splice(idx, 1);
    if (settingsStore.active && settingsStore.active.id === id) {
        settingsStore.active = settingsStore.keys[0] || null;
    }
    res.json({ success: true });
});

module.exports = router;
