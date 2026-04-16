const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth");
const roleCheck = require("../middleware/roleCheck");
const {
    getOrders,
    getOrderById,
    createOrder,
    updateOrderStatus,
    deleteOrder,
} = require("../controllers/orderController");
const {
    addPayment,
    getOrderPayments,
    getPaymentStatus,
} = require("../controllers/paymentController");

// All authenticated users can view orders
router.get("/", auth, getOrders);
router.get("/:id", auth, getOrderById);

// Staff, manager, admin can create orders
router.post("/", auth, roleCheck("staff", "manager", "admin"), createOrder);

// Staff/manager/admin can update status (maybe add finer rules)
router.put(
    "/:id/status",
    auth,
    roleCheck("staff", "manager", "admin", "baker"),
    updateOrderStatus,
);

// Only admin can delete
router.delete("/:id", auth, roleCheck("admin"), deleteOrder);

// Payment routes (nested under order)
router.post(
    "/:orderId/payments",
    auth,
    roleCheck("staff", "manager", "admin"),
    addPayment,
);
router.get("/:orderId/payments", auth, getOrderPayments);
router.get("/:orderId/payment-status", auth, getPaymentStatus);

module.exports = router;