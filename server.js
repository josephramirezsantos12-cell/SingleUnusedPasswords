require("dotenv").config();

const express = require("express");
const cors = require("cors");
const path = require("path");

const uploadRoute = require("./routes/upload");
const recipientsRoute = require("./routes/recipients");
const settingsRoute = require("./routes/settings");
const campaignRoute = require("./routes/campaign");

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

app.use("/api", uploadRoute);
app.use("/api", recipientsRoute);
app.use("/api", settingsRoute);
app.use("/api", campaignRoute);

app.get("/api/health", (req, res) => {
    res.json({ success: true, message: "BigCommerce Backend Running" });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});