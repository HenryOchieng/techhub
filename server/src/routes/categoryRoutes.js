import express from "express"
import {
    getCategories,
    createCategory,
    updateCategory,
    deleteCategory
} from "../controllers/categoryController.js"
import { authenticateToken, authorizeRoles } from "../middleware/authMiddleware.js"

const router = express.Router()

//Public category browsing
router.get("/", getCategories)

//Admin category creation
router.post("/", authenticateToken, authorizeRoles("ADMIN"), createCategory)
router.put("/:id", authenticateToken, authorizeRoles("ADMIN"), updateCategory)
router.delete("/:id", authenticateToken, authorizeRoles("ADMIN"), deleteCategory)

export default router