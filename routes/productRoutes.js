const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth");
const roleCheck = require("../middleware/roleCheck");
const {
    getProducts,
    getProductById,
    createProduct,
    updateProduct,
    deleteProduct,
} = require("../controllers/productController");

router.get("/", auth, getProducts);
router.get("/:id", auth, getProductById);
router.post("/", auth, roleCheck("admin", "manager"), createProduct);
router.put("/:id", auth, roleCheck("admin", "manager"), updateProduct);
router.delete("/:id", auth, roleCheck("admin"), deleteProduct);

module.exports = router;