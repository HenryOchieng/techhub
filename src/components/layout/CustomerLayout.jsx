import { useState } from "react"
import { Outlet } from "react-router-dom"
import Navbar from "./Navbar"
import Footer from "./Footer"
import CartDrawer from "../cart/CartDrawer"
import ComparisonDrawer from "../product/ComparisonDrawer"
import WhatsAppButton from "../common/WhatsAppButton"
import BackToTop from "../common/BackToTop"
import useUIStore from "../../store/uiStore"
import useComparisonStore from "../../store/comparisonStore"

function CustomerLayout() {
    const cartOpen = useUIStore((state) => state.cartOpen)
    const comparisonCount = useComparisonStore((state) => state.products.length)
    const [comparisonOpen, setComparisonOpen] = useState(false)

    return (
        <>
            <Navbar />
            <main>
                <Outlet />
            </main>
            <Footer />
            {cartOpen && <CartDrawer />}
            {comparisonCount > 0 && (
                <button
                    onClick={() => setComparisonOpen(true)}
                    className="fixed bottom-24 left-5 z-40 bg-slate-900 text-white px-5 py-3 rounded-xl shadow-xl"
                >
                    Compare ({comparisonCount})
                </button>
            )}
            <ComparisonDrawer
                open={comparisonOpen}
                onClose={() => setComparisonOpen(false)}
            />
            <WhatsAppButton />
            <BackToTop />
        </>
    )
}

export default CustomerLayout