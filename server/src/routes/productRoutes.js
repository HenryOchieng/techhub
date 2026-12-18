import express from "express"
import { getProducts, createProduct, updateProduct, deleteProduct } from "../controllers/productController.js"
import { uploadProductImage, uploadProductImages } from "../controllers/imageController.js"
import upload from "../middleware/uploadMiddleware.js"
import { restockProduct, adjustStock } from "../controllers/inventoryController.js"
import { authenticateToken, authorizeRoles } from "../middleware/authMiddleware.js"

const router = express.Router()

//Public product browsing
router.get("/", getProducts)

// Admin product image upload
router.post("/upload-image", authenticateToken, authorizeRoles("ADMIN"), upload.single("image"), uploadProductImage)
router.post("/upload-images", authenticateToken, authorizeRoles("ADMIN"), upload.array("images", 4), uploadProductImages)

//Admin product management
router.post("/", authenticateToken, authorizeRoles("ADMIN"), createProduct)
router.put("/:id", authenticateToken, authorizeRoles("ADMIN"), updateProduct)
router.delete("/:id", authenticateToken, authorizeRoles("ADMIN"), deleteProduct)

//Admin inventory management
router.post("/:id/restock", authenticateToken, authorizeRoles("ADMIN"), restockProduct)
router.post("/:id/adjust-stock", authenticateToken, authorizeRoles("ADMIN"), adjustStock)

export default router