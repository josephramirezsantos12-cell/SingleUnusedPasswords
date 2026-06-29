const express = require("express");
const router  = express.Router();
const multer  = require("multer");
const path    = require("path");
const fs      = require("fs-extra");
const csv     = require("csv-parser");
const { getUserState } = require("../state");

const BASE_UPLOADS = path.join(__dirname, "..", "uploads");
fs.ensureDirSync(BASE_UPLOADS);

function userDir(uid) {
    const dir = path.join(BASE_UPLOADS, uid);
    fs.ensureDirSync(dir);
    return dir;
}

// ── CSV upload (store per user) ──────────────────────────────────────────────
const csvStorage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, userDir(req.user.id)),
    filename:    (req, file, cb) => cb(null, "customers.csv"),
});
const csvUpload = multer({
    storage: csvStorage,
    fileFilter: (req, file, cb) => {
        if (!file.originalname.endsWith(".csv")) return cb(new Error("Only CSV files allowed"));
        cb(null, true);
    },
});

function readCSVWithStatus(filePath) {
    return new Promise((resolve, reject) => {
        const rows = [];
        fs.createReadStream(filePath)
            .pipe(csv())
            .on("data", (row) => rows.push({ ...row, _status: "Pending" }))
            .on("end",  () => resolve(rows))
            .on("error", reject);
    });
}

router.post("/upload-csv", csvUpload.single("csv"), async (req, res) => {
    try {
        if (!req.file) return res.status(400).json({ error: "No file uploaded" });
        const filePath = path.join(userDir(req.user.id), "customers.csv");
        const state    = getUserState(req.user.id);

        state.recipients = await readCSVWithStatus(filePath);
        state.csvFile    = req.file.originalname;
        state.uploaded   = state.recipients.length;
        state.delivered  = 0;
        state.failed     = 0;
        state.remaining  = state.recipients.length;
        state.state      = "idle";

        res.json({ success: true, rows: state.recipients.length, filename: req.file.originalname });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ── Product image (per user) ─────────────────────────────────────────────────
const imgStorage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, userDir(req.user.id)),
    filename:    (req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        cb(null, `product_image${ext}`);
    },
});
const imgUpload = multer({
    storage: imgStorage,
    limits: { fileSize: 10 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        if (!file.mimetype.startsWith("image/")) return cb(new Error("Only image files allowed"));
        cb(null, true);
    },
});

router.post("/upload-image", imgUpload.single("image"), (req, res) => {
    if (!req.file) return res.status(400).json({ error: "No image uploaded" });
    const url   = `/uploads/${req.user.id}/${req.file.filename}`;
    const state = getUserState(req.user.id);
    state.productImage = url;
    res.json({ success: true, url, filename: req.file.filename, size: req.file.size });
});

router.get("/product-image", (req, res) => {
    const state = getUserState(req.user.id);
    res.json({ url: state.productImage || null });
});

router.delete("/product-image", (req, res) => {
    const state = getUserState(req.user.id);
    if (state.productImage) {
        const filePath = path.join(BASE_UPLOADS, req.user.id, path.basename(state.productImage));
        fs.remove(filePath).catch(() => {});
        state.productImage = null;
    }
    res.json({ success: true });
});

module.exports = router;
