import { FiHeart, FiShoppingCart, FiLayers, FiEye, FiX } from "react-icons/fi"
import { useEffect, useState } from "react"
import useCartStore from "../../store/cartStore"
import useWishlistStore from "../../store/wishlistStore"
import { Link } from "react-router-dom"
import Rating from "./Rating"
import useComparisonStore from "../../store/comparisonStore"


function ProductCard({ product }) {

    const [quickViewOpen, setQuickViewOpen] = useState(false)
    const addToCart = useCartStore((state) => state.addToCart)
    const comparisonProducts = useComparisonStore((state) => state.products)
    const toggleComparison = useComparisonStore((state) => state.toggleProduct)
    const isCompared = comparisonProducts.some((item) => item.id === product.id)

    const toggleWishlist = useWishlistStore(
        (state) => state.toggleWishlist
    )

    const discountPercentage = 
        product.oldPrice > 0 && product.oldPrice > product.price
            ? Math.round(
                ((product.oldPrice - product.price) / product.oldPrice) * 100
            ) : 0

    const reviewCount = Array.isArray(product.reviews)
            ? product.reviews.length
            : Number(product.reviews || 0)

    useEffect(() => {
        if (!quickViewOpen) return

        const closeOnEscape = (event) => {
            if (event.key === "Escape") setQuickViewOpen(false)
        }

        document.addEventListener("keydown", closeOnEscape)
        document.body.style.overflow = "hidden"

        return () => {
            document.removeEventListener("keydown", closeOnEscape)
            document.body.style.overflow = ""
        }
    }, [quickViewOpen])

    return (
        <>
        <div className="bg-white rounded-2xl overflow-hidden shadow hover:shadow-xl transition duration-300 group ">
            <div className="relative w-full h-48 sm:h-56 md:h-60 overflow-hidden bg-white">
                <Link 
                    to={`/product/${product.id}`}
                    className="flex w-full h-full items-center justify-center"
                >
                    <img
                        src={product.image || product.image?.[0]}
                        alt={product.name}
                        className="block w-full h-full object-contain transition-transform duration-500 group-hover:scale-105" 
                    />
                </Link>
                {product.oldPrice != null && product.oldPrice > product.price && (
                    <span className="absolute top-3 left-4 z-10 bg-red-500 text-white px-3 py-1 rounded-full text-sm font-semibold">
                        {discountPercentage}% OFF
                    </span>
                )}
                <button
                    onClick={() => setQuickViewOpen(true)}
                    className="absolute bottom-3 right-3 bg-white/95 text-slate-900 border border-slate-200 px-3 py-2 rounded-lg shadow flex items-center gap-2 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition dark:bg-slate-800 dark:text-white dark:border-slate-600"
                >
                    <FiEye />
                    Quick View
                </button>
            </div>

            <div className="p-6">
                <p className="text-sm text-slate-500">
                    {product.brand}
                </p>
                <Link to={`/product/${product.id}`}>
                    <h3 className="font-semibold text-lg mt-2">
                        {product.name}
                    </h3>
                </Link>
                <Rating
                    rating={Number(product.rating) || 0}
                    reviews={reviewCount}
                    size={14}
                />
                <div className="mt-4">
                    <div className="flex items-center gap-3">
                        <span className="text-blue-600 font-bold text-xl">
                            KSHS. {product.price.toLocaleString()}
                        </span>
                        {product.oldPrice && product.oldPrice > product.price && (
                            <span className="line-through text-slate-400">
                                KSHS. {product.oldPrice.toLocaleString()}
                            </span>
                        )}
                    </div>
                    {discountPercentage > 0 && (
                        <p className="text-sm text-green-600 font-medium mt-1">
                            Save KSHS.{" "}
                            {(product.oldPrice - product.price).toLocaleString()}
                        </p>
                    )}

                </div>

                <div className="flex items-center gap-2 mt-6">
                    <button className="flex-1 bg-blue-600 hover:bg-blue-700 text-white px-4 py-3 rounded-xl flex items-center justify-center gap-2" onClick={() => addToCart(product)}>
                        <FiShoppingCart />
                        Add to Cart
                    </button>
                    <button className="border p-3 rounded-xl hover:bg-slate-100" onClick={() => toggleWishlist(product)}>
                        <FiHeart />
                    </button>
                    <button
                        className={`border p-3 rounded-xl transition ${
                            isCompared
                                ? "bg-blue-600 text-white border-blue-600"
                                : "hover:bg-slate-100"
                        }`}
                        onClick={() => toggleComparison(product)}
                        aria-label={`${isCompared ? "Remove" : "Add"} ${product.name} ${isCompared ? "from" : "to"} comparison`}
                        title="Compare product"
                    >
                        <FiLayers />
                    </button>
                </div>
            </div>
        </div>
        {quickViewOpen && (
            <div
                className="fixed inset-0 z-[80] bg-black/60 p-4 flex items-center justify-center"
                onClick={() => setQuickViewOpen(false)}
            >
                <div
                    className="relative bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto"
                    onClick={(event) => event.stopPropagation()}
                    role="dialog"
                    aria-modal="true"
                    aria-label={`Quick view ${product.name}`}
                >
                    <button
                        onClick={() => setQuickViewOpen(false)}
                        className="absolute top-4 right-4 z-10 w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center"
                        aria-label="Close quick view"
                    >
                        <FiX />
                    </button>
                    <div className="grid md:grid-cols-2">
                        <div className="bg-slate-100 min-h-80 flex items-center justify-center p-8">
                            <img
                                src={product.image || product.images?.[0]}
                                alt={product.name}
                                className="max-h-96 w-full object-contain"
                            />
                        </div>
                        <div className="p-8">
                            <p className="text-sm text-slate-500">{product.brand}</p>
                            <h2 className="text-3xl font-bold mt-2">{product.name}</h2>
                            <div className="mt-3">
                                <Rating
                                    rating={Number(product.rating) || 0}
                                    reviews={reviewCount}
                                    size={16}
                                />
                            </div>
                            <p className="text-2xl font-bold text-blue-600 mt-5">
                                KSHS. {Number(product.price || 0).toLocaleString()}
                            </p>
                            <p className="mt-5 text-slate-600 leading-7">
                                {product.description || "No description available."}
                            </p>
                            <p className={`mt-5 font-semibold ${Number(product.stock) > 0 ? "text-green-600" : "text-red-600"}`}>
                                {Number(product.stock) > 0
                                    ? `In stock (${product.stock} available)`
                                    : "Out of stock"}
                            </p>
                            <button
                                onClick={() => addToCart(product)}
                                disabled={Number(product.stock) <= 0}
                                className="w-full mt-6 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-400 text-white py-3 rounded-xl font-semibold flex items-center justify-center gap-2"
                            >
                                <FiShoppingCart />
                                Add to Cart
                            </button>
                            <Link
                                to={`/product/${product.id}`}
                                onClick={() => setQuickViewOpen(false)}
                                className="block text-center mt-3 border border-blue-600 text-blue-600 py-3 rounded-xl font-semibold"
                            >
                                View Full Details
                            </Link>
                        </div>
                    </div>
                </div>
            </div>
        )}
        </>
    )
}

export default ProductCard