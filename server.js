require("dotenv").config();

const express = require("express");
const cors = require("cors");
const path = require("path");
const { seedAdmin } = require("./data/userStore");
const { authMiddleware } = require("./middleware/auth");

const uploadRoute    = require("./routes/upload");
const recipientsRoute = require("./routes/recipients");
const settingsRoute  = require("./routes/settings");
const campaignRoute  = require("./routes/campaign");
const authRoute      = require("./routes/auth");
const adminRoute     = require("./routes/admin");

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// Public routes (no auth)
app.use("/api", authRoute);

// Protected routes
app.use("/api", authMiddleware, uploadRoute);
app.use("/api", authMiddleware, recipientsRoute);
app.use("/api", authMiddleware, settingsRoute);
app.use("/api", authMiddleware, campaignRoute);
app.use("/api", adminRoute);  // admin.js does its own authMiddleware+adminOnly

app.get("/api/health", (req, res) => {
    res.json({ success: true, message: "BigCommerce Backend Running" });
});

const PORT = process.env.PORT || 3000;

seedAdmin().then(() => {
    app.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
    });
});
