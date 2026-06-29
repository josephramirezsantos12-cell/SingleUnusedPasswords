const express = require("express");
const router = express.Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { JWT_SECRET } = require("../middleware/auth");
const { getUsers, saveUsers } = require("../data/userStore");

// POST /api/auth/login
router.post("/auth/login", async (req, res) => {
    const { username, password } = req.body;
    if (!username || !password)
        return res.status(400).json({ error: "Username and password required" });

    const users = getUsers();
    const user = users.find(u => u.username.toLowerCase() === username.toLowerCase());
    if (!user) return res.status(401).json({ error: "Invalid credentials" });

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return res.status(401).json({ error: "Invalid credentials" });

    const token = jwt.sign(
        { id: user.id, username: user.username, role: user.role },
        JWT_SECRET,
        { expiresIn: "7d" }
    );
    res.json({ token, user: { id: user.id, username: user.username, role: user.role } });
});

// GET /api/auth/me
router.get("/auth/me", (req, res) => {
    const header = req.headers["authorization"];
    if (!header || !header.startsWith("Bearer ")) return res.status(401).json({ error: "Unauthorized" });
    const token = header.slice(7);
    try {
        const user = jwt.verify(token, JWT_SECRET);
        res.json({ user: { id: user.id, username: user.username, role: user.role } });
    } catch {
        res.status(401).json({ error: "Invalid token" });
    }
});

module.exports = router;
