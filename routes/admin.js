const express = require("express");
const router = express.Router();
const bcrypt = require("bcryptjs");
const { v4: uuidv4 } = require("uuid");
const { authMiddleware, adminOnly } = require("../middleware/auth");
const { getUsers, saveUsers } = require("../data/userStore");

// All admin routes require auth + admin role
router.use(authMiddleware, adminOnly);

// GET /api/admin/users
router.get("/admin/users", (req, res) => {
    const users = getUsers().map(({ password, ...u }) => u);
    res.json({ users });
});

// POST /api/admin/users  — create user
router.post("/admin/users", async (req, res) => {
    const { username, password, role } = req.body;
    if (!username || !password) return res.status(400).json({ error: "username and password required" });
    const users = getUsers();
    if (users.find(u => u.username.toLowerCase() === username.toLowerCase()))
        return res.status(409).json({ error: "Username already exists" });
    const hash = await bcrypt.hash(password, 10);
    const newUser = {
        id: uuidv4(),
        username,
        password: hash,
        role: role === "admin" ? "admin" : "user",
        createdAt: new Date().toISOString(),
    };
    users.push(newUser);
    saveUsers(users);
    const { password: _, ...safe } = newUser;
    res.json({ user: safe });
});

// PATCH /api/admin/users/:id — update password or role
router.patch("/admin/users/:id", async (req, res) => {
    const users = getUsers();
    const idx = users.findIndex(u => u.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: "User not found" });
    if (req.body.password) {
        users[idx].password = await bcrypt.hash(req.body.password, 10);
    }
    if (req.body.role) {
        users[idx].role = req.body.role === "admin" ? "admin" : "user";
    }
    saveUsers(users);
    const { password, ...safe } = users[idx];
    res.json({ user: safe });
});

// DELETE /api/admin/users/:id
router.delete("/admin/users/:id", (req, res) => {
    let users = getUsers();
    const target = users.find(u => u.id === req.params.id);
    if (!target) return res.status(404).json({ error: "User not found" });
    // prevent deleting self
    if (target.id === req.user.id) return res.status(400).json({ error: "Cannot delete yourself" });
    users = users.filter(u => u.id !== req.params.id);
    saveUsers(users);
    res.json({ success: true });
});

module.exports = router;
