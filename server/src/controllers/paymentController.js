import { randomUUID } from "node:crypto"
import process from "node:process"
import prisma from "../config/db.js"
import { initiateStkPush, normalizeMpesaPhone, queryStkPushStatus, getMpesaAccessToken } from "../services/mpesaService.js"

export const getPayment = async (req, res) => {
    try {
        const { orderId } = req.params

        const payment = await prisma.payment.findFirst({
            where: {
                orderId,
                ...(req.user.role !== "ADMIN"
                    ? {
                        order: {
                            is: {
                                userId: req.user.id
                            }
                        }
                    }
                    : {}
                )
            },
            include: {
                order: {
                    select: {
                        id: true,
                        orderNumber: true,
                        customerName: true,
                        total: true,
                        status: true
                    }
                }
            }
        })

        if (!payment) {
            return res.status(404).json({
                success: false,
                message: "Payment not found"
            })
        }

        return res.status(200).json({
            success: true,
            data: payment
        })
    } catch (error) {
        console.error("Get payment error:", error)

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve payment"
        })
    }
}

export const initiateMpesaPayment = async (req, res) => {
    let reservationId = null
    try {
        const { orderId } = req.params
        const { phoneNumber } = req.body || {}

        const order = await prisma.order.findFirst({
            where: {
                id: orderId,
                userId: req.user.id
            },
            include: {
                payment: true
            }
        })

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found"
            })
        }

        const payment = order.payment

        if (!payment) {
            return res.status(404).json({
                success: false,
                message: "Payment record not found"
            })
        }

        if (payment.method !== "MPESA") {
            return res.status(400).json({
                success: false,
                message: "This order is not configured for M-pesa"
            })
        }

        if (payment.status === "PAID") {
            return res.status(409).json({
                success: false,
                message: "This order has already been paid"
            })
        }

        if (payment.status !== "PENDING") {
            return res.status(409).json({
                success: false,
                message: "This payment cannot be initiated"
            })
        }

        if (order.status === "CANCELLED") {
            return res.status(409).json({
                success: false,
                message: "Payment cannot bt initiated for a cancelled order"
            })
        }

        if (payment.checkoutRequestId) {
            return res.status(409).json({
                success: false,
                message: "An M-Pesa payment request already exists for this order"
            })
        }

        const selectedPhone = phoneNumber || payment.phoneNumber || order.customerPhone
        const normalizedPhone = normalizeMpesaPhone(selectedPhone)
        const paymentAmount = Number(payment.amount)
        const orderAmount = Number(order.total)

        if (
            !Number.isSafeInteger(paymentAmount) ||
            paymentAmount < 1 ||
            paymentAmount !== orderAmount
        ) {
            return res.status(400).json({
                success: false,
                message: "The payment amount is invalid or does not match the order total"
            })
        }

        //validate configuration and obtain an access token before reserving payment.
        if (
            !process.env.MPESA_SHORTCODE ||
            !process.env.MPESA_PASSKEY ||
            !process.env.MPESA_CALLBACK_URL ||
            !process.env.MPESA_BASE_URL
        ) {
            return res.status(503).json({
                success: false,
                message: "M-Pesa payment service is not fully configured"
            })
        }

        try {
            const callbackUrl = new URL(process.env.MPESA_CALLBACK_URL)

            if (callbackUrl.protocol !== "https:") {
                throw new Error("Callback URL must use HTTPS")
            }
        } catch {
            return res.status(503).json({
                success: false,
                message: "M-Pesa allback URL configuration is invalid"
            })
        }

        await getMpesaAccessToken()

        // Reserve this payment request to prevent duplicate STK pushes.
        reservationId = `INITIATING-${randomUUID()}`

        const reservation = await prisma.payment.updateMany({
            where: {
                id: payment.id,
                status: "PENDING",
                checkoutRequestId: null
            },
            data: {
                checkoutRequestId: reservationId,
                phoneNumber: normalizedPhone
            }
        })

        if (reservation.count !== 1) {
            reservationId = null 

            return res.status(409).json({
                success: false,
                message: "Another M-Pesa payment request is already being processed"
            })
        }

        console.log("M-Pesa callback URL:", process.env.MPESA_CALLBACK_URL)

        const stkResponse = await initiateStkPush({
            phoneNumber: normalizedPhone,
            amount: paymentAmount,
            accountReference: order.orderNumber,
            transactionDesc: "Techhub order"
        })

        console.log("Daraja STK Push accepted:", {
            MerchantRequestID: stkResponse.MerchantRequestID,
            CheckoutRequestID: stkResponse.CheckoutRequestID,
            ResponseCode: stkResponse.ResponseCode,
            ResponseDescription: stkResponse.ResponseDescription
        })

        if (
            stkResponse.ResponseCode !== "0" ||
            !stkResponse.CheckoutRequestID ||
            !stkResponse.MerchantRequestID
        ) {
           throw new Error("Safaricom did not return valid STK request identifiers") 
        }

         const savedRequest = await prisma.payment.updateMany({
            where: {
                id: payment.id,
                status: "PENDING",
                checkoutRequestId: reservationId
            },
            data: {
                phoneNumber: normalizedPhone,
                checkoutRequestId: stkResponse.CheckoutRequestID,
                merchantRequestId: stkResponse.MerchantRequestID
            }
        })

        if (savedRequest.count !== 1) {
            throw new Error("STK Push was accepted but its request details could not be saved. Reconciliation is required.")
        }

        reservationId = null

        return res.status(200).json({
            success: true,
            message: "STK Push request accepted. Check your phone to complete payment.",
            data: {
                orderId: order.id,
                orderNumber: order.orderNumber,
                checkoutRequestId: stkResponse.CheckoutRequestID,
                merchantRequestId: stkResponse.MerchantRequestID,
                responseDescription: stkResponse.ResponseDescription
            }
        })
    } catch (error) {
        console.error("Initiate M-Pesa payment error:", error)

        if (
            error.message === "Invalid Kenyan M-Pesa phone number."
        ) {
            return res.status(400).json({
                success: false,
                message: error.message
            })
        }

        if (reservationId) {
            return res.status(503).json({
                success: false,
                message: "The payment request outcome is uncertain. Do not retry yet; the payment requires reconciliation."
            })
        }

        return res.status(502).json({
            success: false,
            message: error.message || "Unable to initiate M-Pesa payment"
        })
    }
}


export const mpesaCallback = async (req, res) => {
    console.log("M-Pesa callback received:", {
        method: req.method,
        path: req.originalUrl,
        bodyKeys: Object.keys(req.body || {}),
        hasStkCallback: Boolean(req.body?.Body?.stkCallback)
    })

    try {
        const callback = req.body?.Body?.stkCallback

        const rawResultCode = callback?.ResultCode

        const validResultCode =
            (typeof rawResultCode === "number" &&
                Number.isInteger(rawResultCode)) ||
            (typeof rawResultCode === "string" &&
               /^\d+$/.test(rawResultCode.trim()))

        if (
            !callback ||
            typeof callback.CheckoutRequestID !== "string" ||
            !callback.CheckoutRequestID.trim() ||
            !validResultCode ||
            typeof callback.MerchantRequestID !== "string" ||
            !callback.MerchantRequestID.trim()
        ) {
            return res.status(400).json({
                ResultCode: 1,
                ResultDesc: "Invalid callback data"
            })
        }

        const {
            CheckoutRequestID,
            MerchantRequestID,
            ResultCode,
            ResultDesc
        } = callback

        const payment = await prisma.payment.findUnique({
            where: {
                checkoutRequestId: CheckoutRequestID
            },
            include: {
                order: true
            }
        })

        if (!payment) {
            console.error("M-Pesa callback payment not found:", {
                CheckoutRequestID
            })

            return res.status(200).json({
                ResultCode: 0,
                ResultDesc: "Callback acknowledged"
            })
        }

        if (
            payment.status === "PAID" ||
            payment.status === "FAILED"
        ) {
            return res.status(200).json({
                ResultCode: 0,
                ResultDesc: "Callback already processed"
            })
        }

        if (
            !MerchantRequestID ||
            payment.merchantRequestId !== MerchantRequestID
        ) {
            console.error("M-Pesa merchant request ID mismatch:", {
                paymentId: payment.id
            })

            return res.status(200).json({
                ResultCode: 0,
                ResultDesc: "Callback acknowledged"
            })
        }

        const resultCode = Number(ResultCode)

        const callbackMetadata = callback.CallbackMetadata?.Item || []

        const getMetadataValue = (name) =>
            callbackMetadata.find((item) => item.Name === name)?.Value

        // Verify successful callbacks against Safaricom's STK Query API.
        if (resultCode === 0) {
            const receiptNumber = getMetadataValue("MpesaReceiptNumber")
            const callbackAmount = getMetadataValue("Amount")
            const callbackPhone = getMetadataValue("PhoneNumber")

            const expectedAmount = Number(payment.amount)
            const receivedAmount = Number(callbackAmount)

            let expectedPhone
            let receivedPhone

            try {
                expectedPhone = normalizeMpesaPhone(payment.phoneNumber)
                receivedPhone = normalizeMpesaPhone(callbackPhone)
            } catch {
                console.error("M-Pesa callback phone validation failed:", {
                    paymentId: payment.id
                })

                return res.status(200).json({
                    ResultCode: 0,
                    ResultDesc: "Callback acknowledged for investigation"
                })
            }

            if (
                !receiptNumber ||
                !Number.isSafeInteger(receivedAmount) ||
                receivedAmount !== expectedAmount ||
                receivedPhone !== expectedPhone
            ) {
                console.error("M-Pesa callback metadata mismatch:", {
                    paymentId: payment.id
                })

                await prisma.payment.updateMany({
                    where: {
                        id: payment.id,
                        status: "PENDING"
                    },
                    data: {
                        gatewayResponse: req.body,
                        resultCode,
                        resultDescription:
                            "Callback validation failed: amount, phone or receipt mismatch"
                    }
                })

                return res.status(200).json({
                    ResultCode: 0,
                    ResultDesc: "Callback acknowledged for investigation"
                })
            }

            // Query Safaricom independently before recording successful payment.
            const queryResult = await queryStkPushStatus(CheckoutRequestID)

            if (
                Number(queryResult.ResultCode) !== 0 ||
                queryResult.CheckoutRequestID !== CheckoutRequestID ||
                queryResult.MerchantRequestID !== MerchantRequestID
            ) {
                console.error("M-Pesa STK query did not confirm payment:", {
                    paymentId: payment.id,
                    queryResultCode: queryResult.ResultCode,
                    queryDescription: queryResult.ResultDesc
                })

                return res.status(200).json({
                    ResultCode: 0,
                    ResultDesc: "Callback received; payment remains pending verification"
                })
            }

            // Conditional update ensures duplicate callbacks cannot pay twice.
            await prisma.$transaction(async (tx) => {
                const updateResult = await tx.payment.updateMany({
                    where: {
                        id: payment.id,
                        status: "PENDING",
                        checkoutRequestId: CheckoutRequestID,
                        merchantRequestId: MerchantRequestID
                    },
                    data: {
                        status: "PAID",
                        transactionId: String(receiptNumber),
                        resultCode,
                        resultDescription: ResultDesc || "Payment successful",
                        gatewayResponse: req.body,
                        paidAt: new Date()
                    }
                })

                if (updateResult.count === 0) {
                    return
                }

                // Never overwrite a cancelled or advanced order.
                await tx.order.updateMany({
                    where: {
                        id: payment.orderId,
                        status: "PENDING"
                    },
                    data: {
                        status: "CONFIRMED"
                    }
                })
            })
        } else {
            const queryResult = await queryStkPushStatus(CheckoutRequestID)

            const queryResultCode = Number(queryResult.ResultCode)

            if (
                !Number.isInteger(queryResultCode) ||
                queryResultCode !== resultCode ||
                queryResult.CheckoutRequestID !== CheckoutRequestID ||
                queryResult.MerchantRequestID !== MerchantRequestID
            ) {
                console.error("M-Pesa failure callback could not be verfied:", {
                    paymentId: payment.id,
                    callbackResultCode: resultCode,
                    callbackResultDescription: ResultDesc,
                    callbackCheckoutRequestID: CheckoutRequestID,
                    callbackMerchantRequestID: MerchantRequestID,
                    queryResultCode: queryResult.ResultCode
                })

                return res.status(200).json({
                    ResultCode: 0,
                    ResultDesc: "Callback received; payment remains pending verification"
                })
            }

            await prisma.payment.updateMany({
                where: {
                    id: payment.id,
                    status: "PENDING",
                    checkoutRequestId: CheckoutRequestID,
                    merchantRequestId: MerchantRequestID
                },
                data: {
                    status: "FAILED",
                    resultCode,
                    resultDescription: ResultDesc || "M-Pesa payment failed",
                    gatewayResponse: req.body
                }
            })
        }

        return res.status(200).json({
            ResultCode: 0,
            ResultDesc: "Callback processed"
        })
    } catch (error) {
        console.error("M-Pesa callback processing error:", error)

        return res.status(500).json({
            ResultCode: 1,
            ResultDesc: "Callback processing failed"
        })
    }
}


const allowedPaymentTransitions = {
    PENDING: ["PAID", "FAILED"],
    FAILED: ["PENDING", "PAID"],
    PAID: ["REFUNDED"],
    REFUNDED: []
}

export const updatePaymentStatus = async (req, res) => {
    const { orderId } = req.params
    const body =
        req.body &&
        typeof req.body === "object" &&
        !Array.isArray(req.body)
            ? req.body
            : {}
    const { status, transactionId } = body

    if (
        typeof status !== "string" ||
        !Object.prototype.hasOwnProperty.call(allowedPaymentTransitions, status)
    ) {
        return res.status(400).json({
            success: false,
            message: "A valid payment status is required"
        })
    }

    if (
        transactionId !== undefined &&
        (typeof transactionId !== "string" || !transactionId.trim())
    ) {
        return res.status(400).json({
            success: false,
            message: "Transaction ID must be a non-empty string"
        })
    }

    try {
        const payment = await prisma.$transaction(async (tx) => {
            const currentPayment = await tx.payment.findUnique({
                where: { orderId },
                include: {
                    order: true
                }
            })

            if (!currentPayment) {
                const error = new Error("Payment not found")
                error.statusCode = 404
                throw error
            }

            if (
                currentPayment.status !== status &&
                !allowedPaymentTransitions[currentPayment.status]?.includes(status)
            ) {
                const error = new Error(
                    `Cannot change payment status from ${currentPayment.status} to ${status}`
                )
                error.statusCode = 409
                throw error
            }

            const updatedPayment = await tx.payment.update({
                where: { orderId },
                data: {
                    status,
                    paidAt: status === "PAID"
                        ? currentPayment.paidAt ?? new Date()
                        : status === "PENDING"
                            ? null
                            : currentPayment.paidAt,
                    ...(transactionId !== undefined
                        ? { transactionId: transactionId.trim() }
                        : {}
                    )
                }
            })

            if (status === "PAID") {
                await tx.order.updateMany({
                    where: {
                        id: currentPayment.orderId,
                        status: "PENDING"
                    },
                    data: {
                        status: "CONFIRMED"
                    }
                })
            }
            
            return updatedPayment
        })

        return res.status(200).json({
            success: true,
            message: "Payment status updated successfully",
            data: payment
        })
    } catch (error) {
        console.error("Update payment status error:", error)

        if (error.statusCode) {
            return res.status(error.statusCode).json({
                success: false,
                message: error.message
            })
        }

        if (error.code === "P2002") {
            return res.status(409).json({
                success: false,
                message: "Transaction ID is already in use"
            })
        }

        return res.status(500).json({
            success: false,
            message: "Unable to update payment status"
        })
    }
}
