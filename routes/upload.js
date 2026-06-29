const express = require("express");
const router = express.Router();
const multer = require("multer");
const path = require("path");
const fs = require("fs-extra");
const csv = require("csv-parser");

// CSV storage
const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, path.join(__dirname, "..")),
    filename: (req, file, cb) => cb(null, "customers.csv"),
});

const upload = multer({ storage, fileFilter: (req, file, cb) => {
    if (!file.originalname.endsWith(".csv")) return cb(new Error("Only CSV files allowed"));
    cb(null, true);
}});

// Image storage
const UPLOADS_DIR = path.join(__dirname, "..", "uploads");
fs.ensureDirSync(UPLOADS_DIR);

const imgStorage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, UPLOADS_DIR),
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        cb(null, `product_image${ext}`);
    },
});

const imgUpload = multer({
    storage: imgStorage,
    limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB
    fileFilter: (req, file, cb) => {
        if (!file.mimetype.startsWith("image/")) return cb(new Error("Only image files allowed"));
        cb(null, true);
    },
});

router.post("/upload-csv", upload.single("csv"), async (req, res) => {
    try {
        if (!req.file) return res.status(400).json({ error: "No file uploaded" });
        const filePath = path.join(__dirname, "..", "customers.csv");
        const rows = await countCSVRows(filePath);
        const { campaignState } = require("../state");
        campaignState.csvFile = req.file.originalname;
        campaignState.recipients = await readCSVWithStatus(filePath);
        campaignState.uploaded = campaignState.recipients.length;
        campaignState.delivered = 0;
        campaignState.failed = 0;
        campaignState.remaining = campaignState.recipients.length;
        campaignState.state = "idle";
        res.json({ success: true, rows, filename: req.file.originalname });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

function countCSVRows(filePath) {
    return new Promise((resolve, reject) => {
        let count = 0;
        fs.createReadStream(filePath)
            .pipe(csv())
            .on("data", () => count++)
            .on("end", () => resolve(count))
            .on("error", reject);
    });
}

function readCSVWithStatus(filePath) {
    return new Promise((resolve, reject) => {
        const rows = [];
        fs.createReadStream(filePath)
            .pipe(csv())
            .on("data", (row) => rows.push({ ...row, _status: "Pending" }))
            .on("end", () => resolve(rows))
            .on("error", reject);
    });
}

// Upload product image
router.post("/upload-image", imgUpload.single("image"), (req, res) => {
    if (!req.file) return res.status(400).json({ error: "No image uploaded" });
    const url = `/uploads/${req.file.filename}`;
    const { campaignState } = require("../state");
    campaignState.productImage = url;
    res.json({ success: true, url, filename: req.file.filename, size: req.file.size });
});

// Get current product image info
router.get("/product-image", (req, res) => {
    const { campaignState } = require("../state");
    res.json({ url: campaignState.productImage || null });
});

// Delete product image
router.delete("/product-image", (req, res) => {
    const { campaignState } = require("../state");
    if (campaignState.productImage) {
        const filePath = path.join(UPLOADS_DIR, path.basename(campaignState.productImage));
        fs.remove(filePath).catch(() => {});
        campaignState.productImage = null;
    }
    res.json({ success: true });
});

module.exports = router;
