import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import useOrderStore from "../store/orderStore"
import useCheckoutStore from "../store/checkoutStore"
import useCartStore from "../store/cartStore"
import PaymentCard from "../components/checkout/PaymentCard"
import paymentService from "../services/paymentService"
import {
    FiSmartphone,
    FiCreditCard,
    FiDollarSign,
    FiShield
} from "react-icons/fi"
import toast from "react-hot-toast"

function Payment() {
    const clearCart = useCartStore(
        (state) => state.clearCart
    )

    const clearCheckout = useCheckoutStore(
        (state) => state.clearCheckout
    )

    const shippingDetails = useCheckoutStore(
        state => state.shippingDetails
    )

    const cart = useCartStore(
        state => state.cart
    )

    const [paymentMethod, setPaymentMethod] = useState("")

    const subtotal = cart.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0
    )

    const shipping = 0

    const total = subtotal + shipping

    const [mpesaNumber, setMpesaNumber] = useState("")
    const [cardNumber, setCardNumber] = useState("")
    const [expiryDate, setExpiryDate] = useState("")
    const [cvv, setCvv] = useState("")

    const navigate = useNavigate()

    const createOrder = useOrderStore(
        (state) => state.createOrder
    )

    const [isProcessing, setIsProcessing] = useState(false)
    const [activeMpesaOrderId, setActiveMpesaOrderId] = useState(null)
    const [mpesaStatus, setMpesaStatus] = useState("idle")

    useEffect(() => {
        if (!activeMpesaOrderId || mpesaStatus !== "awaiting") {
            return
        }

        let isChecking = false

        const checkPaymentStatus = async () => {
            if (isChecking) return

            isChecking = true

            try {
                const result = await paymentService.getPayment(activeMpesaOrderId)

                const payment = result?.data

                if (payment?.status === "PAID") {
                    setMpesaStatus("success")
                    toast.success("M-Pesa payment confirmed.")
                } else if (payment?.status === "FAILED") {
                    setMpesaStatus("failed")
                    toast.error("M-Pesa payment was not completed.")
                }
            } catch (error) {
                console.error("Payment status check failed:", error)
            } finally {
                isChecking = false
            }
        }

        checkPaymentStatus()

        const intervalId = setInterval(checkPaymentStatus, 4000)

        return () => clearInterval(intervalId)
    }, [activeMpesaOrderId, mpesaStatus])

    const isPaymentValid = () => {
        if (!paymentMethod) {
            return false
        }

        if (paymentMethod === "M-Pesa") {
            return mpesaNumber.trim().length > 0
        }

        if (paymentMethod === "Credit/Debit Card") {
            return (
                cardNumber.trim().length > 0 &&
                expiryDate.trim().length > 0 &&
                cvv.trim().length > 0
            )
        }

        if (paymentMethod === "Cash On Delivery") {
            return true
        }

        return false
    }

    const buildOrderPayload = () => {
        const customerName = `${shippingDetails.firstName ?? ""} ${shippingDetails.lastName ?? ""}`.trim()

        return {
            customerName,
            customerEmail: shippingDetails.email ?? "",
            customerPhone: shippingDetails.phone ?? "",
            shippingAddress: shippingDetails.address ?? "",
            city: shippingDetails.town ?? "",
            county: shippingDetails.county ?? "",
            postalCode: shippingDetails.postalCode ?? "",
            notes: shippingDetails.notes ?? "",
            paymentMethod,
            phoneNumber:
                paymentMethod === "M-Pesa"
                    ? mpesaNumber.trim()
                    : undefined,
            items: cart.map((item) => ({
                productId: item.productId ?? item.id,
                quantity: Number(item.quantity)
            }))
        }
    }

    const handleMpesaPayment = async () => {
        if (
            !mpesaNumber.trim() ||
            isProcessing ||
            mpesaStatus === "awaiting" ||
            mpesaStatus === "success"
        ) {
            return
        } 
        
        setIsProcessing(true)
        setMpesaStatus("processing")

        try {
            let orderId = activeMpesaOrderId

            // Create the order only once
            if (!orderId) {
                const created = await createOrder(buildOrderPayload())

                if (!created?.id) {
                    setMpesaStatus("failed")
                    toast.error("Unable to create order.Check stock availability.")
                    return
                }

                orderId = created.id
                setActiveMpesaOrderId(orderId)
            }

            //Initiat the real Safaricom STK Push.
            await paymentService.initiateMpesaPayment(
                orderId,
                mpesaNumber.trim()
            )

            setMpesaStatus("awaiting")
            toast.success("STK Push sent. Check your phone and enter your M-Pesa PIN.")
        } catch (error) {
            console.error("M-Pesa payment error:", error)

            const statusCode = error.response?.status

            if (statusCode === 503) {
                setMpesaStatus("waiting")
                toast.error("Payment request outcome is being verified. Please wait.")
            } else {
                setMpesaStatus("failed")
                toast.error(
                    error.response?.data?.message || "Unable to initiate M-Pesa payment."
                )
            }
        } finally {
            setIsProcessing(false)
        }
    }

    const handlePlaceOrder = async () => {
        if (!isPaymentValid() || isProcessing) return

        if (!cart.length) {
            toast.error("Your cart is empty.")
            return
        }

        if (paymentMethod === "M-Pesa") {
            if (mpesaStatus !== "success" || !activeMpesaOrderId) {
                toast.error("Please complete the M-PESA payment first.")
                return
            }

            clearCart()
            clearCheckout()
            navigate("/order-success")
            return
        }

        setIsProcessing(true)

        try {
            const created = await createOrder(buildOrderPayload())

            if (!created) {
                toast.error("Unable to place order. Check stock availability and try again.")
                return
            }

            clearCart()
            clearCheckout()

            navigate("/order-success")
        } catch (error) {
            console.error("Failed to place order:", error)
            toast.error("Unable to place your order. Please try again.")
        } finally {
            setIsProcessing(false)
        }
    }

    return (
        <div className="max-w-7xl mx-auto px-6 py-12">
            <h1 className="text-4xl font-bold mb-10">
                Payment
            </h1>
            <div className="grid lg:grid-cols-[2fr_1fr] gap-10">

                {/* Payment Options */}
                <div className="space-y-5">
                    <PaymentCard
                        title="M-Pesa"
                        description="Pay securely using Safaricom M-Pesa"
                        value="M-Pesa"
                        icon={<FiSmartphone className="text-green-600" />}
                        selected={paymentMethod === "M-Pesa"}
                        onSelect={setPaymentMethod}
                        recommended
                    />
                    {paymentMethod === "M-Pesa" && (
                        <div className="mt-6 border rounded-2xl p-6 bg-green-50">
                            <h3 className="text-xl font-semibold mb-3 text-green-700">
                                Pay via M-Pesa
                            </h3>
                            <p className="text-gray-600 mb-4">
                                Enter your M-Pesa number. You will receive an STK Push
                                notification on your phone to complete the payment.
                            </p>
                            <label className="block mb-2 font-medium">
                                M-Pesa Phone Number
                            </label>
                            <input
                                type="tel"
                                placeholder="07xxxxxxxx"
                                value={mpesaNumber}
                                onChange={(e) => setMpesaNumber(e.target.value)}
                                className="w-full border rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-green-500"
                            />

                            <button
                                onClick={handleMpesaPayment}
                                disabled={!mpesaNumber.trim() || isProcessing || mpesaStatus === "awating" || mpesaStatus === "success"}
                                className={`mt-5 w-full py-3 rounded-xl font-semibold text-white transition ${
                                    !mpesaNumber || mpesaStatus === "processing"
                                        ? "bg-gray-400 cursor-not-allowed"
                                        : "bg-green hover:bg-green-700"
                                }`}
                            >
                                
                                {isProcessing
                                    ? "Sending STK Push..."
                                    : mpesaStatus === "awaiting"
                                        ? "Waiting for M-Pesa payment..."
                                        : mpesaStatus === "success"
                                            ? "Payment Confirmed"
                                            : "Send STK Push"
                                }    
                            </button>

                            {mpesaStatus === "processing" && (
                                <p className="mt-3 text-sm text-green-700">
                                    Sending payment request to your phone...
                                </p>
                            )}

                            {mpesaStatus === "awaiting" && (
                                <div className="mt-4 bg-yellow-100 border border-yellow rounded-xl p-4">
                                    <p className="font-semibold text-yellow-800">
                                        Waiting for payment confirmation...
                                    </p>
                                    <p className="text-sm text-yellow-700 mt-1">
                                        Check your phone and enter your M-Pesa PIN.
                                        Techhub will confirm your payment automatically once completed.
                                    </p>
                                </div>
                            )}

                            {mpesaStatus === "success" && (
                                <div className="mt-4 bg-green-100 border border-green-200 rounded-xl p-4">
                                    <p className="font-semibold text-green-700">
                                        M-Pesa payment confirmed!
                                    </p>
                                    <p className="text-sm text-green-600 mt-1">
                                        Your payment has been verified. You can now place your order.
                                    </p>
                                </div>
                            )}

                            {mpesaStatus === "failed" && (
                                <div className="mt-4 bg-red-100 border border-red-200 rounded-xl p-4">
                                    <p className="font-semibold text-red-700">
                                        Payment request failed.
                                    </p>
                                    <p className="text-sm text-red-600 mt-1">
                                        Payment was not completed. You can retry without losing your cart.
                                    </p>
                                </div>
                            )}
                        </div>
                    )}

                    <PaymentCard
                        title="Credit/Debit Card"
                        description="Pay with Visa, Mastercard"
                        value="Credit/Debit Card"
                        icon={<FiCreditCard className="text-blue-600" />}
                        selected={paymentMethod === "Credit/Debit Card"}
                        onSelect={setPaymentMethod}
                    />
                    {paymentMethod === "Credit/Debit Card" && (
                        <div className="mt-6 border rounded-2xl p-6 bg-blue-50">
                            <h3 className="text-xl font-semibold mb-4 text-blue-700">
                                Card Payment
                            </h3>
                            <div className="space-y-4">
                                <div>
                                    <label className="block mb-2 font-medium">
                                        Card Number
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="1234 5678 9012 3456"
                                        value={cardNumber}
                                        onChange={(e) => setCardNumber(e.target.value)}
                                        className="w-full border rounded-xl px-4 py-3"
                                    />
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block mb-2 font-medium">
                                            Expiry Date
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="MM/YY"
                                            value={expiryDate}
                                            onChange={(e) => setExpiryDate(e.target.value)}
                                            className="w-full border rounded-xl px-4 py-3" 
                                        />
                                    </div>
                                    <div>
                                        <label className="block mb-2 font-medium">
                                            CVV
                                        </label>
                                        <input
                                            type="password"
                                            placeholder="123"
                                            value={cvv}
                                            onChange={(e) => setCvv(e.target.value)}
                                            className="w-full border rounded-xl px-4 py-3"
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    <PaymentCard
                        title="Cash on Delivery"
                        description="Pay when your order arrives"
                        value="Cash On Delivery"
                        icon={<FiDollarSign className="text-orange-500" />}
                        selected={paymentMethod === "Cash On Delivery"}
                        onSelect={setPaymentMethod}
                    />
                    {paymentMethod === "Cash On Delivery" && (
                        <div className="mt-6 border rounded-2xl p-6 bg-yellow-50">
                            <h3 className="text-xl font-semibold text-yellow-700 mb-3">
                                Cash on Delivery
                            </h3>
                            <p className="text-gray-700">
                                You will pay in cash when your order is delivered.
                            </p>
                        </div>
                    )}

                    <div className="bg-green-50 border border-green-200 rounded-2xl p-5">
                        <div className="flex gap-4">
                            <FiShield className="text-green-600 mt-1" size={28}/>
                            <div>
                                <h3 className="font-semibold text-green-700">
                                    Secure Checkout
                                </h3>
                                <p className="text-sm text-green-600">
                                    Payments are processed securely.
                                    For M-Pesa, you'll receive an STK Push on your registered phone number.
                                    Your PIN is entered only in the official M-Pesa prompt and is never stored by TechHub.
                                </p>
                            </div>
                        </div>
                    </div>
                    <button
                        onClick={handlePlaceOrder}
                        disabled={!isPaymentValid() || isProcessing}
                        className={`w-full mt-8 py-4 rounded-xl font-semibold transition ${
                            !isPaymentValid() || isProcessing
                                ? "bg-slate-300 text-slate-500 cursor-not-allowed"
                                : "bg-blue-600 hover:bg-blue-700 text-white"  
                        }`}
                    >
                        {isProcessing 
                            ? "Processing Order..."
                            : `Place Order - Kshs. ${total.toLocaleString()}`
                        }
                    </button>

                </div>

                {/* Order Summary */}
                <div className="space-y-6">
                    <div className="bg-white rounded-2xl shadow-lg p-6 sticky top-24">
                        <h2 className="text-xl font-bold mb-5">
                            Deliver To
                        </h2>
                        <p className="font-semibold">
                            {shippingDetails.firstName} {shippingDetails.lastName}
                        </p>
                        <p>{shippingDetails.phone}</p>
                        <p>{shippingDetails.email}</p>
                        <p className="mt-4">{shippingDetails.address}</p>
                        <p>
                            {shippingDetails.town}, {shippingDetails.county}
                        </p>

                    </div>
                    <hr className="my-6"/>
                    <div className="space-y-3">
                        <div className="flex justify-between">
                            <span>Subtotal</span>
                            <span>Kshs. {subtotal.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between">
                            <span>Shipping</span>
                            <span>{shipping === 0 ? "FREE" : `Kshs. ${shipping}`}</span>
                        </div>
                        <hr />
                        <div className="flex justify-between text-xl font-bold">
                            <span>Total</span>
                            <span className="text-blue-600">
                                Kshs. {total.toLocaleString()}
                            </span>
                        </div>
                    </div>   
                </div>
            </div>
        </div>
    )
}

export default Payment