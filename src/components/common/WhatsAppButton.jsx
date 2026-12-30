import { FiMessageCircle } from "react-icons/fi"

function WhatsAppButton() {
    const phone = "254790238118"
    const message = encodeURIComponent(
        "Hello TechHub Kenya, I need help with a product."
    )

    return (
        <a
            href={`https://wa.me/${phone}?text=${message}`}
            target="_blank"
            rel="noreferrer"
            aria-label="Chat with TechHub on WhatsApp"
            className="fixed bottom-20 right-5 z-50 w-14 h-14 rounded-full bg-green-500 text-white shadow-xl flex items-center justify-center hover:bg-green-600 transition"
        >
            <FiMessageCircle className="text-3xl" />
        </a>
    )
}

export default WhatsAppButton
