const express = require("express");
const router  = express.Router();
const { v4: uuidv4 } = require("uuid");
const { getUserSettings } = require("../state");

router.get("/settings", (req, res) => {
    const store = getUserSettings(req.user.id);
    res.json({ keys: store.keys.map(k => ({
        id: k.id, label: k.label,
        storeHash: k.storeHash, accessToken: k.accessToken,
        clientId: k.clientId, createdAt: k.createdAt,
    })) });
});

router.post("/settings", (req, res) => {
    const { storeHash, accessToken, clientId, label } = req.body;
    if (!storeHash || !accessToken)
        return res.status(400).json({ error: "storeHash and accessToken are required" });

    const store = getUserSettings(req.user.id);
    const newKey = {
        id: uuidv4(),
        label: label || "BigCommerce Store",
        storeHash, accessToken,
        clientId: clientId || "",
        createdAt: new Date().toISOString(),
    };
    store.keys.push(newKey);
    store.active = newKey;
    res.json({ success: true, id: newKey.id });
});

router.post("/settings/:id/test", async (req, res) => {
    const store = getUserSettings(req.user.id);
    const key   = store.keys.find(k => k.id === req.params.id);
    if (!key) return res.status(404).json({ error: "Key not found" });
    try {
        const axios = require("axios");
        const r = await axios.create({
            baseURL: `https://api.bigcommerce.com/stores/${key.storeHash}`,
            headers: { "X-Auth-Token": key.accessToken, "X-Auth-Client": key.clientId || "", "Accept": "application/json" },
            timeout: 8000,
        }).get("/v2/store");
        res.json({ connected: true, storeName: r.data.name, domain: r.data.domain });
    } catch (err) {
        res.json({ connected: false, error: err.response?.data?.title || err.response?.statusText || err.message || "Connection failed" });
    }
});

router.delete("/settings/:id", (req, res) => {
    const store = getUserSettings(req.user.id);
    const idx   = store.keys.findIndex(k => k.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: "Key not found" });
    store.keys.splice(idx, 1);
    if (store.active && store.active.id === req.params.id)
        store.active = store.keys[0] || null;
    res.json({ success: true });
});

module.exports = router;
