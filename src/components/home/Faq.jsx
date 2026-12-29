import { useState } from "react"
import { FiChevronDown } from "react-icons/fi"

const faqs = [
    {
        question: "Do you deliver across Kenya?",
        answer: "Yes. We offer delivery across Kenya. Nairobi orders are usually delivered in 1–2 working days, while other counties may take 2–5 working days."
    },
    {
        question: "Which payment methods do you accept?",
        answer: "We accept M-Pesa, Visa and Mastercard. Payment options shown during checkout may vary according to order eligibility."
    },
    {
        question: "Do products include a warranty?",
        answer: "Most products include a manufacturer warranty. Warranty duration varies by product and brand, so check the product page or contact support."
    },
    {
        question: "Can I track my order?",
        answer: "Yes. Sign in and open My Orders to view the current status of confirmed, processing, shipped and delivered orders."
    }
]

function Faq() {
    const [openIndex, setOpenIndex] = useState(0)

    return (
        <section className="py-20 bg-white">
            <div className="max-w-4xl mx-auto px-6">
                <h2 className="text-4xl font-bold text-center">Frequently Asked Questions</h2>
                <p className="text-center text-slate-500 mt-4 mb-12">
                    Quick answers before you shop
                </p>
                <div className="space-y-4">
                    {faqs.map((faq, index) => {
                        const open = openIndex === index
                        return (
                            <div key={faq.question} className="border border-slate-200 rounded-xl overflow-hidden">
                                <button
                                    onClick={() => setOpenIndex(open ? -1 : index)}
                                    className="w-full px-5 py-4 flex items-center justify-between text-left font-semibold"
                                    aria-expanded={open}
                                >
                                    {faq.question}
                                    <FiChevronDown className={`transition ${open ? "rotate-180" : ""}`} />
                                </button>
                                {open && (
                                    <p className="px-5 pb-5 text-slate-600 leading-7">
                                        {faq.answer}
                                    </p>
                                )}
                            </div>
                        )
                    })}
                </div>
            </div>
        </section>
    )
}

export default Faq
