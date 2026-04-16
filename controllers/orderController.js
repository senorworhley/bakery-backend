const db = require("../config/db");

// Get all orders with items (role-based view)
exports.getOrders = async(req, res) => {
    try {
        const [orders] = await db.query(`
      SELECT o.*, u.name as created_by_name,
      COALESCE(SUM(p.amount), 0) as total_paid,
         CASE 
           WHEN COALESCE(SUM(p.amount), 0) >= o.total_amount THEN 'paid'
           WHEN COALESCE(SUM(p.amount), 0) > 0 THEN 'partial'
           ELSE 'none'
         END as payment_status 
      FROM orders o
      LEFT JOIN users u ON o.created_by = u.id
      LEFT JOIN payments p ON o.id = p.order_id
      GROUP BY o.id
      ORDER BY o.created_at DESC
    `);

        // Fetch items for each order
        for (let order of orders) {
            const [items] = await db.query(
                `
        SELECT oi.*, p.name as product_name 
        FROM order_items oi
        JOIN products p ON oi.product_id = p.id
        WHERE oi.order_id = ?
      `, [order.id],
            );
            order.items = items;
        }
        res.json(orders);
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server error" });
    }
};

// Get single order with items
exports.getOrderById = async(req, res) => {
    const { id } = req.params;
    try {
        const [orders] = await db.query(
            `
      SELECT o.*, u.name as created_by_name 
      FROM orders o
      LEFT JOIN users u ON o.created_by = u.id
      WHERE o.id = ?
    `, [id],
        );
        if (orders.length === 0)
            return res.status(404).json({ msg: "Order not found" });

        const [items] = await db.query(
            `
      SELECT oi.*, p.name as product_name 
      FROM order_items oi
      JOIN products p ON oi.product_id = p.id
      WHERE oi.order_id = ?
    `, [id],
        );
        orders[0].items = items;
        res.json(orders[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server error" });
    }
};

// Create new order (with items)
exports.createOrder = async(req, res) => {
    const { customer_name, customer_phone, items } = req.body;
    const created_by = req.user.id;

    if (!customer_name || !items || !items.length) {
        return res
            .status(400)
            .json({ msg: "Customer name and at least one item required" });
    }

    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();

        // Calculate total amount
        let total = 0;
        for (let item of items) {
            const [product] = await connection.query(
                "SELECT price FROM products WHERE id = ?", [item.product_id],
            );
            //console.log(product);
            if (product.length === 0)
                throw new Error(`Product ${item.product_id} not found`);
            total += product[0].price * item.quantity;
        }

        // Insert order
        const [orderResult] = await connection.query(
            `INSERT INTO orders (customer_name, customer_phone, total_amount, status, created_by)
       VALUES (?, ?, ?, 'pending', ?)`, [customer_name, customer_phone || null, total, created_by],
        );
        const orderId = orderResult.insertId;

        // Insert order items
        for (let item of items) {
            const [product] = await connection.query(
                "SELECT price FROM products WHERE id = ?", [item.product_id],
            );
            await connection.query(
                `INSERT INTO order_items (order_id, product_id, quantity, unit_price)
         VALUES (?, ?, ?, ?)`, [orderId, item.product_id, item.quantity, product[0].price],
            );
        }

        await connection.commit();
        const [newOrder] = await db.query("SELECT * FROM orders WHERE id = ?", [
            orderId,
        ]);
        res.status(201).json(newOrder[0]);
    } catch (err) {
        await connection.rollback();
        console.error(err);
        res.status(500).json({ msg: err.message || "Server error" });
    } finally {
        connection.release();
    }
};

// Update order status
exports.updateOrderStatus = async(req, res) => {
    const { id } = req.params;
    const { status } = req.body;
    const allowedStatuses = [
        "pending",
        "preparing",
        "ready",
        "completed",
        "cancelled",
    ];
    if (!allowedStatuses.includes(status)) {
        return res.status(400).json({ msg: "Invalid status" });
    }

    try {
        const [result] = await db.query(
            "UPDATE orders SET status = ? WHERE id = ?", [status, id],
        );
        if (result.affectedRows === 0)
            return res.status(404).json({ msg: "Order not found" });
        res.json({ msg: "Order status updated", status });
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server error" });
    }
};

// Delete order (admin only)
exports.deleteOrder = async(req, res) => {
    const { id } = req.params;
    try {
        const [result] = await db.query("DELETE FROM orders WHERE id = ?", [id]);
        if (result.affectedRows === 0)
            return res.status(404).json({ msg: "Order not found" });
        res.json({ msg: "Order deleted successfully" });
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server error" });
    }
};