const express = require("express");
const router = express.Router();
const multer = require("multer");
const path = require("path");
const fs = require("fs-extra");
const csv = require("csv-parser");

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, path.join(__dirname, "..")),
    filename: (req, file, cb) => cb(null, "customers.csv"),
});

const upload = multer({ storage, fileFilter: (req, file, cb) => {
    if (!file.originalname.endsWith(".csv")) return cb(new Error("Only CSV files allowed"));
    cb(null, true);
}});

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

module.exports = router;
