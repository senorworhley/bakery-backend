const bcrypt = require("bcryptjs");
const db = require("../config/db");

async function seed() {
    try {
        // Check if roles exist
        const [roles] = await db.query('SELECT id FROM roles WHERE name = "admin"');
        if (roles.length === 0) {
            await db.query(
                "INSERT INTO roles (name) VALUES ('admin'), ('manager'), ('staff'), ('baker')",
            );
            console.log("Roles inserted");
        }

        // Check if admin exists
        const [adminUser] = await db.query(
            'SELECT id FROM users WHERE email = "admin@bakery.com"',
        );
        if (adminUser.length === 0) {
            const hashed = await bcrypt.hash("admin123", 10);
            const [adminRole] = await db.query(
                'SELECT id FROM roles WHERE name = "admin"',
            );
            await db.query(
                "INSERT INTO users (name, email, password_hash, role_id) VALUES (?, ?, ?, ?)", ["Admin User", "admin@bakery.com", hashed, adminRole[0].id],
            );
            console.log("Default admin user created: admin@bakery.com / admin123");
        }

        console.log("Seeding completed");
        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

seed();