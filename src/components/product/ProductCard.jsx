import { FiHeart, FiShoppingCart, FiLayers } from "react-icons/fi"
import useCartStore from "../../store/cartStore"
import useWishlistStore from "../../store/wishlistStore"
import { Link } from "react-router-dom"
import Rating from "./Rating"
import useComparisonStore from "../../store/comparisonStore"


function ProductCard({ product }) {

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

    return (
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
    )
}

export default ProductCard