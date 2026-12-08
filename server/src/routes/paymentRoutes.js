import express from "express"

import {
    getPayment,
    updatePaymentStatus,
    initiateMpesaPayment,
    mpesaCallback
} from "../controllers/paymentController.js"
import {
    authenticateToken,
    authorizeRoles
} from "../middleware/authMiddleware.js"

const router = express.Router()

router.post("/callback", mpesaCallback)

router.use(authenticateToken)

router.get("/:orderId", getPayment)

router.post("/:orderId/stk-push", initiateMpesaPayment)

router.patch(
    "/:orderId/status",
    authorizeRoles("ADMIN"),
    updatePaymentStatus
)

export default router