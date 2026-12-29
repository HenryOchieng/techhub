import { FiLayers, FiTrash2, FiX } from "react-icons/fi"
import useComparisonStore from "../../store/comparisonStore"

function ComparisonDrawer({ open, onClose }) {
    const products = useComparisonStore((state) => state.products)
    const toggleProduct = useComparisonStore((state) => state.toggleProduct)
    const clearProducts = useComparisonStore((state) => state.clearProducts)

    if (!open) return null

    const specifications = [
        ...new Set(
            products.flatMap((product) =>
                Object.keys(product.specifications || {})
            )
        )
    ]

    return (
        <div className="fixed inset-0 z-[70] bg-black/50 p-4 overflow-y-auto">
            <div className="max-w-6xl mx-auto bg-white rounded-2xl shadow-2xl mt-8">
                <div className="flex items-center justify-between p-6 border-b">
                    <div className="flex items-center gap-3">
                        <FiLayers className="text-blue-600 text-xl" />
                        <h2 className="text-2xl font-bold">Compare Products</h2>
                    </div>
                    <button onClick={onClose} aria-label="Close comparison">
                        <FiX className="text-2xl" />
                    </button>
                </div>

                {products.length === 0 ? (
                    <p className="p-10 text-center text-slate-500">
                        Add up to four products to compare.
                    </p>
                ) : (
                    <>
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[700px]">
                                <thead>
                                    <tr>
                                        <th className="p-4 text-left">Specification</th>
                                        {products.map((product) => (
                                            <th key={product.id} className="p-4 min-w-52">
                                                <img
                                                    src={product.image}
                                                    alt={product.name}
                                                    className="h-28 mx-auto object-contain"
                                                />
                                                <p className="mt-3">{product.name}</p>
                                                <button
                                                    onClick={() => toggleProduct(product)}
                                                    className="mt-2 text-sm text-red-500"
                                                >
                                                    Remove
                                                </button>
                                            </th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    <tr className="border-t">
                                        <td className="p-4 font-semibold">Price</td>
                                        {products.map((product) => (
                                            <td key={product.id} className="p-4 text-center font-bold text-blue-600">
                                                Kshs. {Number(product.price).toLocaleString()}
                                            </td>
                                        ))}
                                    </tr>
                                    <tr className="border-t">
                                        <td className="p-4 font-semibold">Stock</td>
                                        {products.map((product) => (
                                            <td key={product.id} className="p-4 text-center">
                                                {Number(product.stock) > 0 ? `${product.stock} available` : "Out of stock"}
                                            </td>
                                        ))}
                                    </tr>
                                    {specifications.map((specification) => (
                                        <tr key={specification} className="border-t">
                                            <td className="p-4 font-semibold">{specification}</td>
                                            {products.map((product) => (
                                                <td key={product.id} className="p-4 text-center">
                                                    {product.specifications?.[specification] || "—"}
                                                </td>
                                            ))}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <div className="p-6 border-t">
                            <button
                                onClick={clearProducts}
                                className="flex items-center gap-2 text-red-500"
                            >
                                <FiTrash2 /> Clear comparison
                            </button>
                        </div>
                    </>
                )}
            </div>
        </div>
    )
}

export default ComparisonDrawer
