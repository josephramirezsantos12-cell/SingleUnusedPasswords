const fs = require("fs");
const path = require("path");
const bcrypt = require("bcryptjs");
const { v4: uuidv4 } = require("uuid");

const FILE = path.join(__dirname, "users.json");

function getUsers() {
    if (!fs.existsSync(FILE)) return [];
    try { return JSON.parse(fs.readFileSync(FILE, "utf8")); }
    catch { return []; }
}

function saveUsers(users) {
    fs.writeFileSync(FILE, JSON.stringify(users, null, 2));
}

// Seed default admin on first run
async function seedAdmin() {
    let users = getUsers();
    if (users.length === 0) {
        const hash = await bcrypt.hash("admin123", 10);
        users = [{
            id: uuidv4(),
            username: "admin",
            password: hash,
            role: "admin",
            createdAt: new Date().toISOString(),
        }];
        saveUsers(users);
        console.log("Default admin created: admin / admin123");
    }
}

module.exports = { getUsers, saveUsers, seedAdmin };
