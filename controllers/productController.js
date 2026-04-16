const db = require("../config/db");

exports.getProducts = async(req, res) => {
    try {
        const [rows] = await db.query("SELECT * FROM products ORDER BY id DESC");
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server error" });
    }
};

exports.getProductById = async(req, res) => {
    const { id } = req.params;
    try {
        const [rows] = await db.query("SELECT * FROM products WHERE id = ?", [id]);
        if (rows.length === 0)
            return res.status(404).json({ msg: "Product not found" });
        res.json(rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server error" });
    }
};

exports.createProduct = async(req, res) => {
    const { name, description, price, stock_quantity, category, image_url } =
    req.body;
    if (!name || price === undefined) {
        return res.status(400).json({ msg: "Name and price are required" });
    }

    try {
        const [result] = await db.query(
            `INSERT INTO products (name, description, price, stock_quantity, category, image_url)
       VALUES (?, ?, ?, ?, ?, ?)`, [
                name,
                description || null,
                price,
                stock_quantity || 0,
                category || null,
                image_url || null,
            ],
        );
        const [newProduct] = await db.query("SELECT * FROM products WHERE id = ?", [
            result.insertId,
        ]);
        res.status(201).json(newProduct[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server error" });
    }
};

exports.updateProduct = async(req, res) => {
    const { id } = req.params;
    const { name, description, price, stock_quantity, category, image_url } =
    req.body;

    try {
        const [existing] = await db.query("SELECT * FROM products WHERE id = ?", [
            id,
        ]);
        if (existing.length === 0)
            return res.status(404).json({ msg: "Product not found" });

        await db.query(
            `UPDATE products 
       SET name = COALESCE(?, name),
           description = COALESCE(?, description),
           price = COALESCE(?, price),
           stock_quantity = COALESCE(?, stock_quantity),
           category = COALESCE(?, category),
           image_url = COALESCE(?, image_url)
       WHERE id = ?`, [name, description, price, stock_quantity, category, image_url, id],
        );

        const [updated] = await db.query("SELECT * FROM products WHERE id = ?", [
            id,
        ]);
        res.json(updated[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server error" });
    }
};

exports.deleteProduct = async(req, res) => {
    const { id } = req.params;
    try {
        const [result] = await db.query("DELETE FROM products WHERE id = ?", [id]);
        if (result.affectedRows === 0)
            return res.status(404).json({ msg: "Product not found" });
        res.json({ msg: "Product deleted successfully" });
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server error" });
    }
};