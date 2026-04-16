const bcrypt = require("bcryptjs");
const db = require("../config/db");

// Get all users (admin only)
exports.getUsers = async(req, res) => {
    try {
        const [rows] = await db.query(`
      SELECT u.id, u.name, u.email, u.created_at, r.name as role_name
      FROM users u
      JOIN roles r ON u.role_id = r.id
      ORDER BY u.id
    `);
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server error" });
    }
};

// Get single user
exports.getUserById = async(req, res) => {
    const { id } = req.params;
    try {
        const [rows] = await db.query(
            `
      SELECT u.id, u.name, u.email, u.created_at, r.name as role_name
      FROM users u
      JOIN roles r ON u.role_id = r.id
      WHERE u.id = ?
    `, [id],
        );
        if (rows.length === 0)
            return res.status(404).json({ msg: "User not found" });
        res.json(rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server error" });
    }
};

// Create user (admin only)
exports.createUser = async(req, res) => {
    const { name, email, password, role_name } = req.body;
    if (!name || !email || !password || !role_name) {
        return res.status(400).json({ msg: "All fields required" });
    }

    try {
        // Check if role exists
        const [roleRows] = await db.query("SELECT id FROM roles WHERE name = ?", [
            role_name,
        ]);
        if (roleRows.length === 0)
            return res.status(400).json({ msg: "Invalid role" });
        const role_id = roleRows[0].id;

        // Check if email already exists
        const [existing] = await db.query("SELECT id FROM users WHERE email = ?", [
            email,
        ]);
        if (existing.length > 0)
            return res.status(400).json({ msg: "Email already registered" });

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const [result] = await db.query(
            "INSERT INTO users (name, email, password_hash, role_id) VALUES (?, ?, ?, ?)", [name, email, hashedPassword, role_id],
        );

        res
            .status(201)
            .json({ msg: "User created successfully", userId: result.insertId });
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server error" });
    }
};

// Update user (admin only)
exports.updateUser = async(req, res) => {
    const { id } = req.params;
    const { name, email, password, role_name } = req.body;

    try {
        // Build dynamic update
        let updateFields = [];
        let values = [];

        if (name) {
            updateFields.push("name = ?");
            values.push(name);
        }
        if (email) {
            updateFields.push("email = ?");
            values.push(email);
        }
        if (password) {
            const salt = await bcrypt.genSalt(10);
            const hashed = await bcrypt.hash(password, salt);
            updateFields.push("password_hash = ?");
            values.push(hashed);
        }
        if (role_name) {
            const [roleRows] = await db.query("SELECT id FROM roles WHERE name = ?", [
                role_name,
            ]);
            if (roleRows.length === 0)
                return res.status(400).json({ msg: "Invalid role" });
            updateFields.push("role_id = ?");
            values.push(roleRows[0].id);
        }

        if (updateFields.length === 0) {
            return res.status(400).json({ msg: "No fields to update" });
        }

        values.push(id);
        const query = `UPDATE users SET ${updateFields.join(", ")} WHERE id = ?`;
        const [result] = await db.query(query, values);
        if (result.affectedRows === 0)
            return res.status(404).json({ msg: "User not found" });

        res.json({ msg: "User updated successfully" });
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server error" });
    }
};

// Delete user (admin only)
exports.deleteUser = async(req, res) => {
    const { id } = req.params;
    try {
        // Prevent deleting yourself
        if (parseInt(id) === req.user.id) {
            return res
                .status(400)
                .json({ msg: "You cannot delete your own account" });
        }
        const [result] = await db.query("DELETE FROM users WHERE id = ?", [id]);
        if (result.affectedRows === 0)
            return res.status(404).json({ msg: "User not found" });
        res.json({ msg: "User deleted successfully" });
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server error" });
    }
};