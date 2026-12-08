
import { Buffer } from "node:buffer"
import process from "node:process"

const TOKEN_REFRESH_BUFFER = 60 * 1000

let cachedToken = null
let tokenExpiresAt = 0

const getKenyaTimestamp = () => {
    const parts = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Africa/Nairobi",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hourCycle: "h23",
    }).formatToParts(new Date())

    const values = Object.fromEntries(
        parts.map(({ type, value }) => [type, value])
    )

    return (
        values.year +
        values.month +
        values.day +
        values.hour +
        values.minute +
        values.second
    )
}

const getBaseUrl = () => {
    return process.env.MPESA_BASE_URL.replace(/\/+$/, "")
}

const parseSafaricomResponse = async (response) => {
    const responseText = await response.text()

    try {
        return JSON.parse(responseText)
    } catch {
        throw new Error("Safaricom returned an invalid response.")
    }
}

export const normalizeMpesaPhone = (phoneNumber) => {
    let phone = String(phoneNumber ?? "").replace(/[-\s()+]/g, "")

    if (phone.startsWith("0")) {
        phone = `254${phone.slice(1)}`
    } else if (/^[17]\d{8}$/.test(phone)) {
        phone = `254${phone}`
    }

    if (!/^254[17]\d{8}$/.test(phone)) {
        throw new Error("Invalid Kenyan M-Pesa phone number.")
    }

    return phone
}

export const getMpesaAccessToken = async () => {
    if (
        cachedToken &&
        Date.now() < tokenExpiresAt - TOKEN_REFRESH_BUFFER
    ) {
        return cachedToken
    }

    const consumerKey = process.env.MPESA_CONSUMER_KEY
    const consumerSecret = process.env.MPESA_CONSUMER_SECRET
    const baseUrl = process.env.MPESA_BASE_URL

    if (!consumerKey || !consumerSecret || !baseUrl) {
        throw new Error("M-Pesa environment configuration is incomplete.")
    }

    const credentials = Buffer
        .from(`${consumerKey}:${consumerSecret}`)
        .toString("base64")

    const url = `${getBaseUrl()}/oauth/v1/generate?grant_type=client_credentials`

    try {
        const response = await fetch(url, {
            method: "GET",
            headers: {
                Authorization: `Basic ${credentials}`,
                Accept: "application/json",
            },
            signal: AbortSignal.timeout(30000),
        })

        const data = await parseSafaricomResponse(response)

        if (!response.ok || !data.access_token) {
            throw new Error(
                data.errorMessage || "Unable to obtain M-Pesa access token."
            )
        }

        const expiresIn = Number(data.expires_in) || 3600

        cachedToken = data.access_token
        tokenExpiresAt = Date.now() + expiresIn * 1000

        return cachedToken
    } catch (error) {
        cachedToken = null
        tokenExpiresAt = 0

        console.error("M-Pesa OAuth error:", {
            message: error.message,
            cause: error.cause?.message,
            code: error.cause?.code,
        })

        throw error
    }
}

export const initiateStkPush = async ({
    phoneNumber,
    amount,
    accountReference,
    transactionDesc = "TechHub order",
}) => {
    const shortcode = process.env.MPESA_SHORTCODE
    const passkey = process.env.MPESA_PASSKEY
    const callbackUrl = process.env.MPESA_CALLBACK_URL
    const transactionType =
        process.env.MPESA_TRANSACTION_TYPE || "CustomerPayBillOnline"
    const baseUrl = process.env.MPESA_BASE_URL

    if (!shortcode || !passkey || !callbackUrl || !baseUrl) {
        throw new Error("M-Pesa STK Push configuration is incomplete.")
    }

    let parsedCallbackUrl

    try {
        parsedCallbackUrl = new URL(callbackUrl)
    } catch {
        throw new Error("MPESA_CALLBACK_URL must be a valid public HTTPS URL.")
    }

    if (parsedCallbackUrl.protocol !== "https:") {
        throw new Error("M-Pesa callback URL must use HTTPS.")
    }

    if (!Number.isInteger(amount) || amount < 1) {
        throw new Error("M-Pesa amount must be a positive whole number.")
    }

    const phone = normalizeMpesaPhone(phoneNumber)
    const timestamp = getKenyaTimestamp()

    const password = Buffer
        .from(`${shortcode}${passkey}${timestamp}`)
        .toString("base64")

    const token = await getMpesaAccessToken()

    const safeReference = String(accountReference || "TECHHUB")
        .replace(/[^a-zA-Z0-9]/g, "")
        .slice(0, 12) || "TECHHUB"

    const safeDescription = String(transactionDesc)
        .replace(/[^a-zA-Z0-9 ]/g, "")
        .slice(0, 13) || "TechHub order"

    const payload = {
        BusinessShortCode: shortcode,
        Password: password,
        Timestamp: timestamp,
        TransactionType: transactionType,
        Amount: amount,
        PartyA: phone,
        PartyB: shortcode,
        PhoneNumber: phone,
        CallBackURL: callbackUrl,
        AccountReference: safeReference,
        TransactionDesc: safeDescription,
    }

    console.log("STK Push callback URL:", payload.CallBackURL)
    console.log("STK Push checkout reference:", payload.AccountReference)

    try {
        const response = await fetch(
            `${getBaseUrl()}/mpesa/stkpush/v1/processrequest`,
            {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                    Accept: "application/json",
                },
                body: JSON.stringify(payload),
                signal: AbortSignal.timeout(30000),
            }
        )

        const data = await parseSafaricomResponse(response)

        if (!response.ok || data.ResponseCode !== "0") {
            console.error("M-Pesa STK request rejected:", {
                status: response.status,
                responseCode: data.ResponseCode,
                responseDescription: data.ResponseDescription,
            })

            throw new Error(
                data.ResponseDescription ||
                data.errorMessage ||
                "Safaricom rejected the STK Push request."
            )
        }

        return data
    } catch (error) {
        console.error("M-Pesa STK Push error:", {
            message: error.message,
            cause: error.cause?.message,
            code: error.cause?.code,
        })

        throw error
    }
}

export const queryStkPushStatus = async (checkoutRequestId) => {
    const shortcode = process.env.MPESA_SHORTCODE
    const passkey = process.env.MPESA_PASSKEY
    const baseUrl = process.env.MPESA_BASE_URL

    if (!shortcode || !passkey || !baseUrl) {
        throw new Error("M-Pesa query configuration is incomplete.")
    }

    if (
        typeof checkoutRequestId !== "string" ||
        !checkoutRequestId.trim()
    ) {
        throw new Error("A valid CheckoutRequestID is required.")
    }

    const timestamp = getKenyaTimestamp()

    const password = Buffer
        .from(`${shortcode}${passkey}${timestamp}`)
        .toString("base64")

    const token = await getMpesaAccessToken()

    const response = await fetch(
        `${getBaseUrl()}/mpesa/stkpushquery/v1/query`,
        {
            method: "POST",
            headers: {
                Authorization: `Bearer ${token}`,
                "Content-Type": "application/json",
                Accept: "application/json",
            },
            body: JSON.stringify({
                BusinessShortCode: shortcode,
                Password: password,
                Timestamp: timestamp,
                CheckoutRequestID: checkoutRequestId,
            }),
            signal: AbortSignal.timeout(30000),
        }
    )

    const data = await parseSafaricomResponse(response)

    if (!response.ok) {
        console.error("M-Pesa STK query rejected:", {
            status: response.status,
            errorCode: data.errorCode,
            errorMessage: data.errorMessage,
        })

        throw new Error(
            data.errorMessage || "Unable to query M-Pesa payment."
        )
    }

    return data
}
