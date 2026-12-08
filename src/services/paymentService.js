import api from "./api"

const paymentService = {
    getPayment: async (orderId) => {
        const response = await api.get(`/payments/${orderId}`)
        return response.data
    },

    initiateMpesaPayment: async (orderId, phoneNumber) => {
        const response = await api.post(
            `/payments/${orderId}/stk-push`,
            { phoneNumber }
        )  
        return response.data
    },

    updatePaymentStatus: async (orderId, status, transactionId) => {
        const response = await api.patch(`/payments/${orderId}/status`, {
            status,
            ...(transactionId && { transactionId })
        })
        return response.data
    }
}

export default paymentService