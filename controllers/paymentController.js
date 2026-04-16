const db = require("../config/db");

// Record a payment for an order
exports.addPayment = async(req, res) => {
    const { orderId } = req.params;
    const { amount, payment_method, reference, notes } = req.body;
    const userId = req.user.id;

    if (!amount || amount <= 0) {
        return res.status(400).json({ msg: "Valid amount is required" });
    }

    try {
        // Check if order exists
        const [orderRows] = await db.query(
            "SELECT total_amount FROM orders WHERE id = ?", [orderId],
        );
        if (orderRows.length === 0) {
            return res.status(404).json({ msg: "Order not found" });
        }
        const orderTotal = orderRows[0].total_amount;

        // Get payment method id (by name)
        let methodId = null;
        if (payment_method) {
            const [methodRows] = await db.query(
                "SELECT id FROM payment_methods WHERE name = ?", [payment_method],
            );
            if (methodRows.length === 0) {
                return res.status(400).json({ msg: "Invalid payment method" });
            }
            methodId = methodRows[0].id;
        }

        // Insert payment
        const [result] = await db.query(
            `INSERT INTO payments (order_id, amount, payment_method_id, reference, notes, created_by)
       VALUES (?, ?, ?, ?, ?, ?)`, [orderId, amount, methodId, reference || null, notes || null, userId],
        );

        // Optional: If total paid now equals or exceeds order total, auto-update order status?
        const [paidSumRows] = await db.query(
            "SELECT SUM(amount) as total_paid FROM payments WHERE order_id = ?", [orderId],
        );
        const totalPaid = parseFloat(paidSumRows[0].total_paid || 0);
        if (totalPaid >= orderTotal) {
            // Optionally update order status to 'completed' or add a 'paid' flag
            await db.query('UPDATE orders SET payment_status = "paid" WHERE id = ?', [
                orderId,
            ]);
            // You can also add a 'payment_status' column to orders (see note below)
        } else {
            await db.query(
                'UPDATE orders SET payment_status = "partial" WHERE id = ?', [orderId],
            );
        }

        res.status(201).json({
            msg: "Payment recorded successfully",
            paymentId: result.insertId,
            total_paid_so_far: totalPaid,
            remaining_balance: orderTotal - totalPaid,
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server error" });
    }
};

// Get all payments for an order
exports.getOrderPayments = async(req, res) => {
    const { orderId } = req.params;
    try {
        const [payments] = await db.query(
            `SELECT p.*, pm.name as payment_method_name, u.name as recorded_by
       FROM payments p
       LEFT JOIN payment_methods pm ON p.payment_method_id = pm.id
       LEFT JOIN users u ON p.created_by = u.id
       WHERE p.order_id = ?
       ORDER BY p.created_at DESC`, [orderId],
        );
        res.json(payments);
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server error" });
    }
};

// Get payment summary for an order (full/partial/none)
exports.getPaymentStatus = async(req, res) => {
    const { orderId } = req.params;
    try {
        // Get order total
        const [orderRows] = await db.query(
            "SELECT total_amount FROM orders WHERE id = ?", [orderId],
        );
        if (orderRows.length === 0) {
            return res.status(404).json({ msg: "Order not found" });
        }
        const orderTotal = parseFloat(orderRows[0].total_amount);

        // Get total paid
        const [paidRows] = await db.query(
            "SELECT SUM(amount) as total_paid FROM payments WHERE order_id = ?", [orderId],
        );
        const totalPaid = parseFloat(paidRows[0].total_paid || 0);

        let status = "none";
        if (totalPaid >= orderTotal) status = "full";
        else if (totalPaid > 0) status = "partial";

        res.json({
            order_id: parseInt(orderId),
            order_total: orderTotal,
            total_paid: totalPaid,
            remaining_balance: orderTotal - totalPaid,
            payment_status: status,
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server error" });
    }
};