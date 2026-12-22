import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { getCategories } from "../../api/categories"
import useProductStore from "../../store/productStore"
import productService from "../../services/productService"
import {
    FiSearch,
    FiEye,
    FiEdit,
    FiTrash2,
    FiFilter,
    FiPackage,
    FiX,
    FiPlus,
    FiAlertTriangle,
    FiXCircle
} from "react-icons/fi"

function AdminProducts() {
    const [search, setSearch] = useState("")
    const [categoryFilter, setCategoryFilter] = useState("All")
    const [selectedProduct, setSelectedProduct] = useState(null)
    const [editingProduct, setEditingProduct] = useState(null)
    const [addingProduct, setAddingProduct] = useState(false)
    const [deletingProduct, setDeletingProduct] = useState(null)
    const [stockFilter, setStockFilter] = useState("All")
    const [restockingProduct, setRestockingProduct] = useState(null)
    const [restockQuantity, setRestockQuantity] = useState(1)
    const [adjustingProduct, setAdjustingProduct] = useState(null)
    const [adjustmentQuantity, setAdjustmentQuantity] = useState(1)
    const [adjustmentDirection, setAdjustmentDirection] = useState("decrease")
    const [adjustmentReason, setAdjustmentReason] = useState("Physical stock count")
    const [adjustmentReference, setAdjustmentReference] = useState("")
    const [savingProduct, setSavingProduct] = useState(false)
    const [productError, setProductError] = useState("")
    const [newProductImages, setNewProductImages] = useState([])
    const [editProductImages, setEditProductImages] = useState([])
    const [newProductDescription, setNewProductDescription] = useState("")
    const [newProductSpecifications, setNewProductSpecifications] = useState([
        { key: "", value: "" }
    ])
    const [newProductReviews, setNewProductReviews] = useState([])
    const [editProductSpecifications, setEditProductSpecifications] = useState([])
    const [editProductReviews, setEditProductReviews] = useState([])

    const products = useProductStore((state) => state.products)

    const { data: categoryData } = useQuery({
        queryKey: ["categories"],
        queryFn: getCategories
    })
    const categories = categoryData ?? []

    const addProduct = useProductStore((state) => state.addProduct)

    const updateProduct = useProductStore(
        (state) => state.updateProduct
    )

    const deleteProduct = useProductStore(
        (state) => state.deleteProduct
    )

    const handleMultipleImageSelection = async (
        files,
        currentImages,
        setImages
    ) => {
        const selectedFiles = Array.from(files || [])

        if (selectedFiles.length === 0) return

        if (currentImages.length + selectedFiles.length > 4) {
            setProductError("A product can have a maximum of 4 images.")
            return
        }

        const validFiles = []

        for (const file of selectedFiles) {
            if (!file.type.startsWith("image/")) {
                setProductError(`${file.name} is not a valid image.`)
                return
            }

            if (file.size > 5 * 1024 * 1024) {
                setProductError(`${file.name} exceeds the 5MB limit.`)
                return
            }

            validFiles.push(file)
        }

        try {
            const imageObjects = await Promise.all(
                validFiles.map((file) => {
                    return new Promise((resolve, reject) => {
                        const reader = new FileReader()

                        reader.onload = () => {
                            resolve({
                                file,
                                preview: reader.result
                            })
                        }

                        reader.onerror = () => {
                            reject(new Error(`Could not preview ${file.name}`))
                        }

                        reader.readAsDataURL(file)
                    })
                })
            )

            setImages((previousImages) => [
                ...previousImages,
                ...imageObjects
            ])

            setProductError("")
        } catch (error) {
            setProductError(error.message || "Unable to preview selected images.")
        }
    }

    const removeProductImage = (index, setImages) => {
        setImages((previousImages) =>
            previousImages.filter((_, imageIndex) => imageIndex !== index)
        )
    }

    const moveProductImage = (index, setImages) => {
        setImages((previousImages) => {
            if (index === 0 || index >= previousImages.length) {
                return previousImages
            }

            const updatedImages = [...previousImages]
            const [selectedImages] = updatedImages.splice(index, 1)

            updatedImages.unshift(selectedImages)

            return updatedImages
        })
    }

    const addSpecification = (setSpecifications) => {
        setSpecifications((previous) => [
            ...previous,
            { key: "", value: ""}
        ])
    }

    const updateSpecification = (index, field, value, setSpecifications) => {
        setSpecifications((previous) =>
            previous.map((specification, specificationIndex) =>
                specificationIndex === index
                    ? { ...specification, [field]: value }
                    : specification
            )
        )
    }

    const removeSpecification = (index, setSpecifications) => {
        setSpecifications((previous) =>
            previous.filter((_, specificationIndex) => specificationIndex !== index)
        )
    }

    const addReview = (setReviews) => {
        setReviews((previous) => [
            ...previous,
            { user: "", rating: 5, comment: ""}
        ])
    }

    const updateReview = (index, field, value, setReviews) => {
        setReviews((previous) =>
            previous.map((review, reviewIndex) =>
                reviewIndex === index
                    ? { ...review, [field]: value }
                    : review
            )
        )
    }

    const removeReview = (index, setReviews) => {
        setReviews((previous) =>
            previous.filter((_, reviewIndex) => reviewIndex !== index)
        )
    }

    const filteredProducts = products.filter((product) => {
        const searchTerm = search.toLowerCase()

        const matchesSearch = 
            product.name.toLocaleLowerCase().includes(searchTerm) ||
            (product.brand || "").toLocaleLowerCase().includes(searchTerm)

        const matchesCategory =
            categoryFilter === "All" ||
            product.category === categoryFilter

        const stock = Number(product.stock ?? 0)
        const level = Number(product.lowStockLevel ?? 5)

        const matchesStock =
            stockFilter === "All" ||
            (stockFilter === "Low Stock" &&
                stock > 0 &&
                stock <= level) ||
            (stockFilter === "Out of Stock" && stock <= 0)
            

        return matchesSearch && matchesCategory && matchesStock
    })

    const totalProducts = products.length

    const lowStockProducts = products.filter((product) => {
        const stock = Number(product.stock ?? 0)
        const level = Number(product.lowStockLevel ?? 5)

        return stock > 0 && stock <= level
    })

    const outOfStockProducts = products.filter((product) => {
        return Number(product.stock ?? 0) <= 0
    })

    const getStockStatus = (product) => {
        const stock = Number(product.stock ?? 0)
        const level = Number(product.lowStockLevel ?? 5)

        if (!Number.isFinite(stock) || stock <= 0) {
            return "Out of Stock"
        }

        if (stock <= level) {
            return "Low Stock"
        }

        return "In Stock"
    }

    const getStockStyle = (product) => {
        const status = getStockStatus(product)

        if (status === "Out of Stock") {
            return "bg-red-100 text-red-700"
        }

        if (status === "Low Stock") {
            return "bg-yellow-100 text-yellow-700"
        }

        return "bg-green-100 text-green-700"
    }

    const restockProduct = useProductStore(
        (state) => state.restockProduct
    )

    const adjustStock = useProductStore(
        (state) => state.adjustStock
    )

    const handleRestock = async (e) => {
        e.preventDefault()

        const quantity = Number(restockQuantity)

        if (!Number.isInteger(quantity) || quantity <= 0 || !restockingProduct) {
            return
        }

        try {
            const success = await restockProduct(
                restockingProduct.id,
                quantity
            )

            if (!success) {
                return
            }

            setRestockingProduct(null)
            setRestockQuantity(1)
        } catch (error) {
            alert(
                error.response?.data?.message ||
                error.message ||
                "Unable to restock product."
            )
        }
    }

    const handleStockAdjustment = async (e) => {
        e.preventDefault()

        const quantity = Number(adjustmentQuantity)

        if (
            !adjustingProduct ||
            !Number.isInteger(quantity) ||
            quantity <= 0 ||
            !adjustmentReason.trim()
        ) {
            return
        }

        try {
            const success = await adjustStock(
                adjustingProduct.id,
                quantity,
                adjustmentDirection,
                {
                    reason: adjustmentReason,
                    reference: adjustmentReference,
                }
            )

            if (!success) {
                alert("Unable to adjust stock. Check the quantity and current stock level.")
                return
            }

            setAdjustingProduct(null)
            setAdjustmentQuantity(1)
            setAdjustmentDirection("decrease")
            setAdjustmentReason("Physical stock count")
            setAdjustmentReference("")
        } catch (error) {
            alert(
                error.response?.data?.message ||
                error.message ||
                "Unable to adjust stock."
            )
        }
    }

    return (
        <div className="p-6 lg:p-8">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <p className="text-blue-600  font-semibold text-sm">
                        MANAGEMENT
                    </p>
                    <h1 className="text-3xl font-bold text-slate-900 mt-1">
                        Products
                    </h1>
                    <p className="text-slate-500 mt-2">
                        Manage products in your store.
                    </p>
                </div>
                <button
                    onClick={() => setAddingProduct(true)}
                    className="flex items-center justify-center gap-2 px-5 py-3 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 transition"
                >
                    <FiPlus />
                    Add Product
                </button>
            </div>

            {/* Inventory Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6 py-5">
                <button
                    type="button"
                    onClick={() => {
                        setStockFilter("All")
                        setSearch("")
                        setCategoryFilter("All")
                    }} 
                    className="w-full text-left bg-white rounded-xl border border-gray-200 p-5 shadow-sm hover:shadow-md transition cursor-pointer">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm font-medium text-gray-500">
                                    Total Products
                                </p>
                                <h3 className="text-2xl font-bold text-gray-900 mt-2">
                                    {totalProducts}
                                </h3>
                                <p className="text-xs text-gray-500 mt-1">
                                    Products in your Inventory
                                </p>
                            </div>
                            <div className="bg-blue-100 text-blue-600 p-3 rounded-lg">
                                <FiPackage size={24} />
                            </div>
                        </div>
                </button>
                <button
                    type="button"
                    onClick={() => setStockFilter("Low Stock")}
                    className={`w-full text-left bg-white rounded-xl border p-5 shadow-sm shadow-sm hover:shadow-md transition cursor-pointer ${stockFilter === "Low Stock" ? "border-yellow-500 ring-2 ring-yellow-100" : "border-yellow-200"}`}>
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm font-medium text-gray-500">
                                    Low Stock
                                </p>
                                <h3 className="text-2xl font-bold text-yellow-600 mt-2">
                                    {lowStockProducts.length}
                                </h3>
                                <p className="text-xs text-gray-500 mt-1">
                                    Products needing restocking
                                </p>
                            </div>
                            <div className="bg-yellow-100 text-yellow-600 p-3 rounded-lg">
                                <FiAlertTriangle size={24} />
                            </div>
                        </div>
                </button>
                <button
                    type="button"
                    onClick={() => setStockFilter("Out of Stock")} 
                    className={`w-full text-left bg-white rounded-xl border p-5 shadow-sm hover:shadow-md transition cursor-pointer ${stockFilter === "Out of Stock" ? "border-red-500 ring-2 ring-red-100" : "border-red-200"}`}>
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm font-meduium text-gray-500">
                                    Out of Stock
                                </p>
                                <h3 className="text-2xl font-bold text-red-600 mt-2">
                                    {outOfStockProducts.length}
                                </h3>
                                <p className="text-xs text-gray-500 mt-1">
                                    Products unavailable
                                </p>
                            </div>
                            <div className="bg-red-100 text-red-600 p-3 rounded-lg">
                                <FiXCircle size={24} />
                            </div>
                        </div>
                </button>
            </div>

            {(lowStockProducts.length > 0 || outOfStockProducts.length > 0) && (
                <div className="mb-6 space-y-3">
                    {outOfStockProducts.length > 0 && (
                        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4">
                            <FiXCircle className="mt-0.5 shrink-0 text-red-600" size={20} />
                            <div>
                                <p className="font-semibold text-red-800">
                                    Out-of-stock alert
                                </p>
                                <p className="mt-1 text-sm text-red-700">
                                    {outOfStockProducts.length} product(s) are out of stock.
                                </p>
                                <button
                                    type="button"
                                    onClick={() => setStockFilter("Out of Stock")}
                                    className="mt-2 text-sm font-semibold text-red-800 underline"
                                >
                                    View unavailable products
                                </button>
                            </div>
                        </div>
                    )}

                    {lowStockProducts.length > 0 && (
                        <div className="flex items-start gap-3 rounded-xl border border-yellow-200 bg-yellow-50 p-4">
                            <FiAlertTriangle className="mt-0.5 shrink-0 text-yellow-700" size={20} />
                            <div>
                                <p className="font-semibold text-yellow-800">
                                    Low-stock alert
                                </p>
                                <p className="mt-1 text-sm text-yellow-700">
                                    {lowStockProducts.length} product(s) need restocking.
                                </p>
                                <button
                                    type="button"
                                    onClick={() => setStockFilter("Low Stock")}
                                    className="mt-2 text-sm font-semibold text-yellow-800 underline"
                                >
                                    View low-stock products
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {stockFilter !== "All" && (
                <div className="flex items-center justify-between mb-4">
                    <p className="text-sm text-slate-600">
                        Showing: <span className="font-semibold">{stockFilter}</span>
                    </p>
                    <button
                        type="button"
                        onClick={() => setStockFilter("All")}
                        className="text-sm font-semibold text-blue-600 hover:text-blue-700"
                    >
                        Clear stock filter
                    </button>
                </div>
            )}

            {/* Filters */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 mb-6">
                <div className="flex flex-col lg:flex-row gap-4 lg:items-center lg:justify-between">
                    <div className="relative w-full lg:max-w-md">
                        <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                            type="text"
                            placeholder="Search product or brand..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="w-full pl-11 pr-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                    </div>
                    <div className="flex items-center gap-3">
                        <FiFilter className="text-slate-500" />
                        <select
                            value={categoryFilter}
                            onChange={(e) => setCategoryFilter(e.target.value)}
                            className="px-4 py-3 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                            <option value="All">
                                All Categories
                            </option>
                            {categories.map((category) => (
                                <option key={category.id} value={category.name}>
                                    {category.name}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>
            </div>

            {productError && (
                <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                    {productError}
                </div>
            )}

            {/* Products Table */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="px-6 py-5 border-b border-slate-200">
                    <h2 className="text-lg font-bold text-slate-900">
                        All Products
                    </h2>
                    <p className="text-sm text-slate-500 mt-1">
                        {filteredProducts.length} product found
                    </p>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className="bg-slate-50">
                            <tr>
                                <th className="px-6 py-4 text-sm font-semibold text-slate-600">
                                    Product
                                </th>
                                <th className="px-6 py-4 text-sm font-semibold text-slate-600">
                                    Category
                                </th>
                                <th className="px-6 py-4 text-sm font-semibold text-slate-600">
                                    Price
                                </th>
                                <th className="px-6 py-4 text-sm font-semibold text-slate-600">
                                    Stock
                                </th>
                                <th className="px-6 py-4 text-sm font-semibold text-slate-600">
                                    Status
                                </th>
                                <th className="px-6 py-4 text-sm font-semibold text-slate-600">
                                    Actions
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {filteredProducts.map((product) => (
                                <tr
                                    key={product.id}
                                    className="hover:bg-slate-50 transition"
                                >

                                    {/* Product */}
                                    <td className="px-6 py-5">
                                        <div className="flex items-center gap-4">
                                            <div className="w-14 h-14 rounded-xl bg-slate-100 flex items-center justify-center overflow-hidden">
                                                {product.image ? (
                                                    <img
                                                        src={product.image}
                                                        alt={product.name}
                                                        className="w-full h-full object-contain"
                                                    />
                                                ): (
                                                    <FiPackage className="text-slate-400 text-xl" />
                                                )}
                                            </div>
                                            <div>
                                                <p className="font-semibold text-slate-900">
                                                    {product.name}
                                                </p>
                                                <p className="text-sm text-slate-500 mt-1">
                                                    {product.brand}
                                                </p>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-5 text-slate-600">
                                        {product.category}
                                    </td>
                                    <td className="px-6 py-5 font-semibold text-slate-900 whitespace-nowrap">
                                        Kshs. {product.price.toLocaleString()}
                                    </td>
                                    <td className="px-6 py-5 text-slate-700">
                                        {product.stock} units
                                    </td>
                                    <td className="px-6 py-5">
                                        <span
                                            className={`px-3 py-1 rounded-full text-xs font-semibold ${getStockStyle(
                                                product
                                            )}`}
                                        >
                                            {getStockStatus(product)}
                                        </span>
                                    </td>

                                    {/* Actions */}
                                    <td className="px-6 py-5">
                                        <div className="flex items-center gap-2">
                                            <button
                                                onClick={() => setSelectedProduct(product)}
                                                className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center hover:bg-blue-100 transition"
                                                aria-label={`View ${product.name}`}
                                            >
                                                <FiEye />
                                            </button>
                                            <button
                                                onClick={() => {
                                                    setEditingProduct({
                                                        ...product,
                                                        description: product.description || "",
                                                        specifications: product.specifications || {},
                                                        reviews: product.reviews || []
                                                    })

                                                    const existingImages = Array.isArray(product.images)
                                                        ? product.images
                                                        : []

                                                    const imageUrls = [
                                                        ... new Set(
                                                            [product.image, ...existingImages].filter(Boolean)
                                                        )
                                                    ]

                                                    setEditProductImages(
                                                        imageUrls.map((url) => ({
                                                            url,
                                                            preview: url,
                                                            file: null
                                                        }))
                                                    )

                                                    setEditProductSpecifications(
                                                        Object.entries(product.specifications || {}).map(([key, value]) => ({
                                                            key,
                                                            value: String(value ?? "")
                                                        }))
                                                    )

                                                    setEditProductReviews(
                                                        Array.isArray(product.reviews)
                                                            ? product.reviews.map((review) => ({
                                                                ...review,
                                                                user: review.user ?? review.name ?? ""
                                                            }))
                                                            : []
                                                    )

                                                    setProductError("")
                                                }}
                                                className="w-9 h-9 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center hover:bg-slate-200 transition"
                                                aria-label={`Edit ${product.name}`}
                                            >
                                                <FiEdit />
                                            </button>
                                            <button
                                                onClick={() => setDeletingProduct(product)}
                                                className="w-9 h-9 rounded-lg bg-red-50 text-red-600 flex items-center justify-center hover:bg-red-100 transition"
                                                aria-label={`Delete ${product.name}`}
                                            >
                                                <FiTrash2 />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setRestockingProduct(product)
                                                    setRestockQuantity(1)
                                                }}
                                                className="px-3 py-2 text-sm font-semibold text-green-700 bg-green-50 hover:bg-green-100 rounded-lg transition"
                                                title="Restock Product"
                                            >
                                                Restock
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setAdjustingProduct(product)
                                                    setAdjustmentQuantity(1)
                                                    setAdjustmentDirection("decrease")
                                                    setAdjustmentReason("Physical stock count")
                                                    setAdjustmentReference("")
                                                }}
                                                className="px-3 py-2 text-sm font-semibold text-orange-700 bg-orange-50 hover:bg-orange-100 rounded-lg transition"
                                                title="Adjust stock"
                                            >
                                                Adjust stock
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}

                            {filteredProducts.length === 0 && (
                                <tr>
                                    <td
                                        colSpan="6"
                                        className="px-6 py-12 text-center text-slate-500"
                                    >
                                        No product found
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* View Products */}
            {selectedProduct && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">

                    {/* Overlay */}
                    <div
                        className="absolute inset-0 bg-black/50"
                        onClick={() => setSelectedProduct(null)}
                    />

                    {/* Modal */}
                    <div className="relative bg-white w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl">
                        <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-6 flex items-center justify-between z-10">
                            <div>
                                <p className="text-sm text-slate-500">
                                    Product Details
                                </p>
                                <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mt-1">
                                    {selectedProduct.name}
                                </h2>
                            </div>
                            <button
                                onClick={() => setSelectedProduct(null)}
                                className="w-10 h-10 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center hover:bg-slate-200 transition"
                                aria-label="Close product details"
                            >
                                <FiX className="text-xl" />
                            </button>
                        </div>
                        <div className="p-6 space-y-6">
                            <div className="flex justify-center">
                                <div className="w-48 h-48 rounded-2xl bg-slate-100 flex items-center justify-center overflow-hidden">
                                    {selectedProduct.image ? (
                                        <img
                                            src={selectedProduct.image}
                                            alt={selectedProduct.name}
                                            className="w-full h-full object-contain"
                                        />
                                    ) : (
                                        <FiPackage className="text-slate-400 text-5xl" />
                                    )}
                                </div>
                            </div>
                            <div>
                                <h3 className="text-lg font-bold text-slate-900 mb-4">
                                    Product Information
                                </h3>
                                <div className="grid sm:grid-cols-2 gap-4">
                                    <div className="bg-slate-50 rounded-xl p-4">
                                        <p className="text-xs text-slate-500">
                                            Product Name
                                        </p>
                                        <p className="font-semibold text-slate-900 mt-1">
                                            {selectedProduct.name}
                                        </p>
                                    </div>
                                    <div className="bg-slate-50 rounded-xl p-4">
                                        <p className="text-xs text-slate-500">
                                            Brand
                                        </p>
                                        <p className="font-semibold text-slate-900 mt-1">
                                            {selectedProduct.brand}
                                        </p>
                                    </div>
                                    <div className="bg-slate-50 rounded-xl p-4">
                                        <p className="text-xs text-slate-500">
                                            Category
                                        </p>
                                        <p className="font-semibold text-slate-900 mt-1">
                                            {selectedProduct.category}
                                        </p>
                                    </div>
                                    <div className="bg-slate-50 rounded-xl p-4">
                                        <p className="text-xs text-slate-500">
                                            Price
                                        </p>
                                        <p className="font-semibold text-slate-900 mt-1">
                                            Kshs. {Number(selectedProduct.price).toLocaleString()}
                                        </p>
                                    </div>
                                    <div className="bg-slate-50 rounded-xl p-4">
                                        <p className="text-xs text-slate-500">
                                            Stock
                                        </p>
                                        <p className="font-semibold text-slate-900 mt-1">
                                            {selectedProduct.stock} units
                                        </p>
                                    </div>
                                    <div className="bg-slate-50 rounded-xl p-4">
                                        <p className="text-xs text-slate-500">
                                            Availability
                                        </p>
                                        <span
                                            className={`inline-block mt-1 px-3 rounded-full text-xs font-semibold ${getStockStyle(
                                                selectedProduct
                                            )}`}
                                        >
                                            {getStockStatus(selectedProduct)}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Edit Products */}
            {editingProduct && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">

                    {/* Overlay */}
                    <div
                        className="absolute inset-0 bg-black/50"
                        onClick={() => setEditingProduct(null)}
                    />

                    {/* Modal */}
                    <div className="relative bg-white w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl shadow-2xl">

                        {/* Header */}
                        <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-5 flex items-center justify-between z-10">
                            <div>
                                <p className="text-sm text-slate-500">
                                    Product Management
                                </p>
                                <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mt-1">
                                    Edit Product
                                </h2>
                            </div>
                            <button
                                onClick={() => setEditingProduct(null)}
                                className="w-10 h-10 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center hover:bg-slate-200 transition"
                                aria-label="Close edit product"
                            >
                                <FiX className="text-xl" />
                            </button>
                        </div>

                        {/* Form */}
                        <form
                            onSubmit={async (e) => {
                                e.preventDefault()

                                try {
                                    setSavingProduct(true)
                                    setProductError("")

                                    const newFiles = editProductImages
                                        .filter((image) => image.file)
                                        .map((image) => image.file)

                                    let uploadedImages = []

                                    if (newFiles.length > 0) {
                                        const uploadResponse =
                                            await productService.uploadProductImages(newFiles)

                                        uploadedImages = uploadResponse.images
                                    }

                                    const uploadedQueue = [...uploadedImages]

                                    const images = editProductImages.map((image) => {
                                        if (image.file) {
                                            return uploadedQueue.shift().url
                                        }

                                        return image.url
                                    })

                                    const specifications = Object.fromEntries(
                                        editProductSpecifications
                                            .filter((specification) =>
                                                specification.key.trim() && specification.value.trim()
                                            )
                                            .map((specification) => [
                                                specification.key.trim(),
                                                specification.value.trim()
                                            ])
                                    )

                                    const reviews = editProductReviews
                                        .filter((review) => {
                                            const customerName =
                                                review.user ?? review.name ?? ""

                                            return (
                                                customerName.trim() &&
                                                String(review.comment ?? "").trim()
                                            )
                                        })
                                        .map((review) => ({
                                            ...review,
                                            user: (review.user ?? review.name ?? "").trim(),
                                            rating: Number(review.rating),
                                            comment: String(review.comment ?? "").trim()
                                        }))

                                    const rating = reviews.length > 0
                                        ? reviews.reduce((total, review) => total + review.rating, 0) / reviews.length
                                        : 0

                                    await updateProduct({
                                        ...editingProduct,
                                        image: images[0] || null,
                                        images,
                                        description: editingProduct.description || "",
                                        specifications,
                                        reviews,
                                        rating
                                    })

                                    setEditingProduct(null)
                                    setEditProductImages([])
                                    setEditProductSpecifications([])
                                    setEditProductReviews([])

                                } catch (error) {
                                    setProductError(
                                        error.response?.data?.message ||
                                        error.message ||
                                        "Failed to update product"
                                    )
                                } finally {
                                    setSavingProduct(false)
                                }
                            }}
                            className="p-6 space-y-6"
                        >
                            
                            {/* Product Name */}
                            <div>
                                <label className="block text-sm font-semibold text-slate-700 mb-2">
                                    Product Name
                                </label>
                                <input
                                    type="text"
                                    value={editingProduct.name}
                                    onChange={(e) =>
                                        setEditingProduct({
                                            ...editingProduct,
                                            name: e.target.value
                                        })
                                    }
                                    className="w-full px-4 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    required
                                />
                            </div>

                            {/* Brand & Category */}
                            <div className="grid sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-semibold text-slate-700 mb-2">
                                        Brand
                                    </label>
                                    <input
                                        type="text"
                                        value={editingProduct.brand}
                                        onChange={(e) =>
                                            setEditingProduct({
                                                ...editingProduct,
                                                brand: e.target.value
                                            })
                                        }
                                        className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-semibold text-slate-700 mb-2">
                                        Category
                                    </label>
                                    <select
                                        value={editingProduct.category}
                                        onChange={(e) =>
                                            setEditingProduct({
                                                ...editingProduct,
                                                category: e.target.value
                                            })
                                        }
                                        className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-white focue:outline-none focus:ring-2 focus:ring-blue-500"
                                    >
                                        {!categories.some(
                                            (category) =>
                                                category.name === editingProduct.category
                                        ) && (
                                            <option value={editingProduct.category}>
                                                {editingProduct.category}
                                            </option>
                                        )}
                                        {categories.map((category) => (
                                            <option
                                                key={category.id}
                                                value={category.name}
                                            >
                                                {category.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            {/* Price & Stock */}
                            <div className="grid sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-semibold text-slate-700 mb-2">
                                        Price
                                    </label>
                                    <input
                                        type="number"
                                        value={editingProduct.price}
                                        onChange={(e) => 
                                            setEditingProduct({
                                                ...editingProduct,
                                                price: Number(e.target.value)
                                            }) 
                                        }
                                        className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        min="0"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-semibold text-slate-700 mb-2">
                                        Stock
                                    </label>
                                    <input
                                        type="number"
                                        value={editingProduct.stock}
                                        readOnly
                                        className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-500"
                                        min="0"
                                    />
                                    <p className="text-xs text-slate-500 mt-2">
                                        Use the inventory controls to change stock.
                                    </p>
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Product Description
                                </label>
                                <textarea
                                    value={editingProduct.description || ""}
                                    onChange={(e) =>
                                        setEditingProduct((previous) => ({
                                            ...previous,
                                            description: e.target.value
                                        }))
                                    }
                                    rows={5}
                                    placeholder="Describe the product, its features and benefits..."
                                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            </div>
                            <div>
                                <div className="flex items-center justify-between mb-3">
                                    <label className="block text-sm font-medium text-gray-700">
                                        Product Specifications
                                    </label>
                                    <button
                                        type="button"
                                        onClick={() => addSpecification(setEditProductSpecifications)}
                                        className="text-sm text-blue-600 hover:text-blue-700 font-medium"
                                    >
                                        + Add Specification
                                    </button>
                                </div>
                                <div className="space-y-3">
                                    {editProductSpecifications.map((specification, index) => (
                                        <div key={index} className="flex gap-2 items-center">
                                            <input
                                                type="text"
                                                value={specification.key}
                                                onChange={(e) =>
                                                    updateSpecification(
                                                        index,
                                                        "key",
                                                        e.target.value,
                                                        setEditProductSpecifications
                                                    )
                                                }
                                                placeholder="Specification (e.g. RAM)"
                                                className="w-1/2 border border-gray-300 rounded-lg px-3 py-2"
                                            />
                                            <input
                                                type="text"
                                                value={specification.value}
                                                onChange={(e) =>
                                                    updateSpecification(
                                                        index,
                                                        "value",
                                                        e.target.value,
                                                        setEditProductSpecifications
                                                    )
                                                }
                                                placeholder="Value (e.g. 16GB)"
                                                className="w-1/2 border border-gray-300 rounded-lg px-3 py-2"
                                            />
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    removeSpecification(index, setEditProductSpecifications)
                                                }
                                                className="text-red-500 hover:text-red-700"
                                                title="Remove specification"
                                            >
                                                <FiX />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            </div>
                            <div>
                                <div className="flex items-center justify-between mb-3">
                                    <label className="block text-sm font-medium text-gray-700">
                                        Customer Reviews
                                    </label>
                                    <button
                                        type="button"
                                        onClick={() => addReview(setEditProductReviews)}
                                        className="text-sm text-blue-700 font-medium"
                                    >
                                        + Add Review
                                    </button>
                                </div>
                                <div className="space-y-4">
                                    {editProductReviews.map((review, index) => (
                                        <div
                                            key={index}
                                            className="border border-gray-200 rounded-lg p-4 space-y-3"
                                        >
                                            <div className="flex items-center justify-between">
                                                <span className="text-sm font-medium text-gray-700">
                                                    Review {index + 1}
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() =>removeReview(index, setEditProductReviews)}
                                                    className="text-red-500 hover:text-red-700"
                                                >
                                                    <FiX />
                                                </button>
                                            </div>
                                            <input
                                                type="text"
                                                value={review.user}
                                                onChange={(e) =>
                                                    updateReview(index, "user", e.target.value, setEditProductReviews)
                                                }
                                                placeholder="Customer name"
                                                className="w-full border border-gray-300 rounded-lg px-3 py-2"
                                            />
                                            <select
                                                value={review.rating}
                                                onChange={(e) =>
                                                    updateReview(index, "rating", Number(e.target.value), setEditProductReviews)
                                                }
                                                className="w-full border border-gray-300 rounded-lg px-3 py-2"
                                            >
                                                {[5, 4, 3, 2, 1].map((rating) => (
                                                    <option key={rating} value={rating}>
                                                        {rating} {rating === 1 ? "Star" : "Stars"}
                                                    </option>
                                                ))}
                                            </select>
                                            <textarea
                                                value={review.comment}
                                                onChange={(e) => 
                                                    updateReview(index, "comment", e.target.value, setEditProductReviews)
                                                }
                                                rows={3}
                                                placeholder="Customer's review..."
                                                className="w-full border border-gray-300 rounded-lg px-3 py-2"
                                            />
                                        </div>
                                    ))}
                                </div>
                            </div>
                            <div>
                                <label classNameblock text-sm font-semibold text-slate-700 mb-2>
                                    Product Images
                                </label>
                                <input
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
                                    multiple
                                    disabled={editProductImages.length >= 4}
                                    onChange={(e) => {
                                        handleMultipleImageSelection(
                                            e.target.files,
                                            editProductImages,
                                            setEditProductImages
                                        )

                                        e.target.value = ""
                                    }}
                                    className="w-full px-4 py-3 rounded-xl border border-slate-200"
                                />
                                <p className="text-xs text-slate-500 mt-2">
                                    Add up to 4 images. Each image must not exceed 5MB.
                                </p>
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-4">
                                    {editProductImages.map((image, index) => (
                                        <div
                                            key={`${image.url || image.preview}-${index}`}
                                            className="relative rounded-xl border border-slate-200 bg-slate-50 p-2"
                                        >
                                            <img
                                                src={image.preview}
                                                alt={`Product image ${index + 1}`}
                                                className="w-full h-28 object-contain"
                                            />
                                            {index === 0 && (
                                                <span className="block mt-2 text-xs font-semibold text-green-700 text-center">
                                                    Primary Image
                                                </span>
                                            )}
                                            <div className="flex flex-col gap-1 mt-2">
                                                {index !== 0 && (
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            moveProductImage(index, setEditProductImages)
                                                        }
                                                        className="text-xs font-semibold text-blue-600 hover:text-blue-800"
                                                    >
                                                        Make Primary
                                                    </button>
                                                )}
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        removeProductImage(index, setEditProductImages)
                                                    }
                                                    className="text-xs font-semibold text-red-600 hover:text-red-800"
                                                >
                                                    Remove
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                                {editProductImages.length === 0 && (
                                    <p className="text-sm text-slate-400 mt-3">
                                        No product images selected.
                                    </p>
                                )}
                            </div>

                            {/* Actions */}
                            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-4 border-t border-slate-200">
                                <button
                                    type="button"
                                    onClick={() => setEditingProduct(null)}
                                    className="px-5 py-3 rounded-xl border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50 transition"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={savingProduct}
                                    className={`px-5 py-3 rounded-xl bg-blue-600 text-white font-semibold transition ${savingProduct ? "opacity-70 cursor-not-allowed" : "hover:bg-blue-700"}`}
                                >
                                    {savingProduct ? "Saving..." : "Save Changes"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Add Product */}
            {addingProduct && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">

                    {/* Overlay */}
                    <div
                        className="absolute inset-0 bg-black/50"
                        onClick={() => setAddingProduct(false)}
                    />

                    {/* Modal */}
                    <div className="relative bg-white w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl shadow-2xl">

                        {/* Header */}
                        <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-5 flex items-center justify-between z-10">
                            <div>
                                <p className="text-sm text-slate-500">
                                    Product Management
                                </p>
                                <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mt-1">
                                    Add Product
                                </h2>
                            </div>
                            <button
                                onClick={() => setAddingProduct(false)}
                                className="w-10 h-10 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center hover:bg-slate-200 transition"
                                aria-label="Close add product"
                            >
                                <FiX className="text-xl" />
                            </button>
                        </div>

                        {/* Form */}
                        <form
                            onSubmit={async (e) => {
                                e.preventDefault()

                                const form = e.currentTarget
                                const formData = new FormData(form)

                                const newProduct = {
                                    name: formData.get("name").trim(),
                                    brand: formData.get("brand").trim(),
                                    category: formData.get("category"),
                                    price: Number(formData.get("price")),
                                    stock: Number(formData.get("stock")),
                                    description: newProductDescription.trim(),
                                    specifications: Object.fromEntries(
                                        newProductSpecifications
                                            .filter((specification) =>
                                                specification.key.trim() && specification.value.trim()
                                            )
                                            .map((specification) => [
                                                specification.key.trim(),
                                                specification.value.trim()
                                            ])
                                    ),
                                    reviews: newProductReviews
                                        .filter((review) =>
                                            review.user.trim() && review.comment.trim()
                                        )
                                        .map((review) => ({
                                            user: review.user.trim(),
                                            rating: Number(review.rating),
                                            comment: review.comment.trim()
                                        })),
                                    rating: newProductReviews.length > 0
                                        ? newProductReviews.reduce((total, review) => total + Number(review.rating), 0) /
                                        newProductReviews.length
                                        : 0
                                }

                                try {
                                    setSavingProduct(true)
                                    setProductError("")

                                    let images = []

                                    if (newProductImages.length > 0) {
                                        const files = newProductImages.map(
                                            (image) => image.file
                                        )

                                        const uploadResponse =
                                            await productService.uploadProductImages(files)

                                        images = uploadResponse.images.map(
                                            (image) => image.url
                                        )
                                    }

                                    await addProduct({
                                        ...newProduct,
                                        image: images[0] || null,
                                        images
                                    })
                                    setAddingProduct(false)
                                    form.reset()
                                    setNewProductImages([])
                                    setNewProductDescription("")
                                    setNewProductSpecifications([{ key: "", value: "" }])
                                    setNewProductReviews([])

                                    setAddingProduct(false)
                                    form.reset()
                                    setNewProductImages([])
                                } catch (error) {
                                    setProductError(
                                        error.response?.data?.message ||
                                        error.message ||
                                        "Failed to create product"
                                    )
                                } finally {
                                    setSavingProduct(false)
                                }
                            }}
                            className="p-6 space-y-6"
                        >

                            {/* Product Name */}
                            <div>
                                <label className="block text-sm font-semibold text-slate-700 mb-2">
                                    Product Name
                                </label>
                                <input
                                    type="text"
                                    name="name"
                                    placeholder="e.g. Lenovo ThinkPad T14"
                                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    required
                                />
                            </div>

                            {/* Brand & Category */}
                            <div className="grid sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="blokck text-sm font-semibold text-slate-700 mb-2">
                                        Brand
                                    </label>
                                    <input
                                        type="text"
                                        name="brand"
                                        placeholder="e.g. Lenovo"
                                        className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-semibold text-slate-700 mb-2">
                                        Category
                                    </label>
                                    <select
                                        name="category"
                                        defaultValue=""
                                        required
                                        className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    >
                                        <option value="" disabled>
                                            Select a category
                                        </option>
                                        {categories.map((category) => (
                                            <option
                                                key={category.id}
                                                value={category.name}
                                            >
                                                {category.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            {/* Price & Stock */}
                            <div className="grid sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-semibold text-slate-700 mb-2">
                                        Price
                                    </label>
                                    <input
                                        type="number"
                                        name="price"
                                        placeholder="e.g. 75000"
                                        min="0"
                                        className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-semibold text-slate-700 mb-2">
                                        Stock
                                    </label>
                                    <input
                                        type="number"
                                        name="stock"
                                        placeholder="e.g. 10"
                                        min="0"
                                        className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        required
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Product Description
                                </label>
                                <textarea
                                    value={newProductDescription}
                                    onChange={(e) => setNewProductDescription(e.target.value)}
                                    rows={5}
                                    placeholder="Decsribe the product, its features and benefits..."
                                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            </div>
                            <div>
                                <div className="flex items-center justify-between mb-3">
                                    <label className="block text-sm font-medium text-gray-700">
                                        Product Specifications
                                    </label>
                                    <button
                                        type="button"
                                        onClick={() => addSpecification(setNewProductSpecifications)}
                                        className="text-sm text-blue-600 hover:text-blue-700 font-medium"
                                    >
                                        + Add Specification
                                    </button>
                                </div>
                                <div className="space-y-3">
                                    {newProductSpecifications.map((specification, index) => (
                                        <div key={index} className="flex gap-2 items-center">
                                            <input
                                                type="text"
                                                value={specification.key}
                                                onChange={(e) =>
                                                    updateSpecification(
                                                        index,
                                                        "key",
                                                        e.target.value,
                                                        setNewProductSpecifications
                                                    )
                                                }
                                                placeholder="Specifications (e.g. RAM)"
                                                className="w-1/2 border border-gray-300 rounded-lg px-3 py-2"
                                            />
                                            <input
                                                type="text"
                                                value={specification.value}
                                                onChange={(e) =>
                                                    updateSpecification(
                                                        index,
                                                        "value",
                                                        e.target.value,
                                                        setNewProductSpecifications
                                                    )
                                                }
                                                placeholder="Value (e.g. 16GB)"
                                                className="w-1/2 border border-gray-300 rounded-lg px-3 py-2"
                                            />
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    removeSpecification(index, setNewProductSpecifications)
                                                }
                                                className="text-red-500 hover:text-red-700"
                                                title="Remove specification"
                                            >
                                                <FiX/>
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            </div>
                            <div>
                                <div className="flex items-center justify-between mb-3">
                                    <label className="block text-sm font-medium text-gray-700">
                                        Customer Reviews
                                    </label>
                                    <button
                                        type="button"
                                        onClick={() => addReview(setNewProductReviews)}
                                        className="text-sm text-blue-600 hover:text-blue-700 font-medium"
                                    >
                                        + Add Review
                                    </button>
                                </div>
                                <div className="space-y-4">
                                    {newProductReviews.map((review, index) => (
                                        <div
                                            key={index}
                                            className="border border-gray-200 rounded-lg space-y-3"
                                        >
                                            <div className="flex items-center justify-between">
                                                <span className="text-sm font-medium text-gray-700">
                                                    Review {index + 1}
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() => removeReview(index, setNewProductReviews)}
                                                    className="text-red-500 hover:textred-700"
                                                >
                                                    <FiX/>
                                                </button>
                                            </div>
                                            <input
                                                type="text"
                                                value={review.user}
                                                onChange={(e) =>
                                                    updateReview(index, "user", e.target.value, setNewProductReviews)
                                                }
                                                placeholder="Customer name"
                                                className="w-full border border-gray-300 rounded-lg px-3 py-2"
                                            />
                                            <select
                                                value={review.rating}
                                                onChange={(e) =>
                                                    updateReview(index, "rating", Number(e.target.value), setNewProductReviews)
                                                }
                                                className="w-full border border-gray-300 rounded-lg px-3 py-2"
                                            >
                                                {[5, 4, 3, 2, 1].map((rating) => (
                                                    <option key={rating} value={rating}>
                                                        {rating} {rating === 1 ? "Star" : "Stars"}
                                                    </option>
                                                ))}
                                            </select>
                                            <textarea
                                                value={review.comment}
                                                onChange={(e) =>
                                                    updateReview(index, "comment", e.target.value, setNewProductReviews)
                                                }
                                                rows={3}
                                                placeholder="Customer's reiew..."
                                                className="w-full border border-gray-300 rounded-lg px-3 py-2"
                                            />
                                        </div>
                                    ))}
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-semibold text-slate-700 mb-2">
                                    Product Images
                                </label>
                                <input
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
                                    multiple
                                    disabled={newProductImages.length >= 4}
                                    onChange={(e) => {
                                        handleMultipleImageSelection(
                                            e.target.files,
                                            newProductImages,
                                            setNewProductImages
                                        )
                                    }}
                                    className="w-full px-4 py-3 rounded-xl border border-slate-200"
                                />
                                <p className="text-xs text-slate-500 mt-2">
                                    Select up to 4 product images. Each image must not exceed 5MB.
                                    The first image will be the primary image.
                                </p>
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-4">
                                    {newProductImages.map((image, index) => (
                                        <div
                                            key={`${image.preview}-${index}`}
                                            className="rounded-xl border border-slate-200 bg-slate-50 p-2"
                                        >
                                            <img
                                                src={image.preview}
                                                alt={`New product image ${index + 1}`}
                                                className="w-full h-28 object-contain"
                                            />
                                            {index === 0 && (
                                                <span className="block mt-2 text-xs font-semibold text-green-700 text-center">
                                                    Primary image
                                                </span>
                                            )}
                                            <div className="flex flex-col gap-1 mt-2">
                                                {index !== 0 && (
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            moveProductImage(index, setNewProductImages)
                                                        }
                                                        className="text-xs font-semibold text-bold-600 hover:text-blue-800"
                                                    >
                                                        Make Primary
                                                    </button>
                                                )}
                                                <button
                                                    type="button"
                                                    onClick={() => 
                                                        removeProductImage(index, setNewProductImages)
                                                    }
                                                    className="text-xs font-semibold text-red-600 hover:text-red-800"
                                                >
                                                    Remove
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Actions */}
                            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-4 border-slate-200">
                                <button
                                    type="button"
                                    onClick={() => setAddingProduct(false)}
                                    className="px-5 py-3 rounded-xl border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50 transition"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="px-5 py-3 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700 transitio"
                                >
                                    Add Product
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Delete Products */}
            {deletingProduct && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">

                    {/* Overlay */}
                    <div
                        className="absolute inset-0 bg-black/50"
                        onClick={() => setDeletingProduct(null)}
                    />

                    {/* Modal */}
                    <div className="relative bg-white w-full max-w-md rounded-2xl shadow-2xl p-6">
                        <div className="w-14 h-14 rounded-full bg-red-100 text-red-600 flex items-center justify-center mb-5">
                            <FiTrash2 className="text-2xl" />
                        </div>
                        <h2 className="text-xl font-bold text-slate-900">
                            Delete Product?
                        </h2>
                        <p className="text-slate-500 mt-2 leading-relaxed">
                            Are you sure you want to delete{" "}
                            <span className="font-semibold text-slate-700">
                                {deletingProduct.name}
                            </span>
                            ? This action cannot be undone.
                        </p>

                        {/* Actions */}
                        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 mt-7">
                            <button
                                type="button"
                                onClick={() => setDeletingProduct(null)}
                                className="px-5 py-3 rounded-xl border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50 transition"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={async () => {
                                    try {
                                        setSavingProduct(true)
                                        setProductError("")

                                        await deleteProduct(deletingProduct.id)

                                        setDeletingProduct(null)
                                    } catch (error) {
                                        setProductError(
                                            error.response?.data?.message ||
                                            error.message ||
                                            "Failed to delete product"
                                        )
                                    } finally {
                                        setSavingProduct(false)
                                    }
                                }}
                                className="px-5 py-3 rounded-xl bg-red-600 text-white font-semibold hover:bg-red-700 transition"
                            >
                                Delete Product
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Restock Product Modal */}
            {restockingProduct && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <div className="w-full max-w-md rounded-2xl bg-white shadow-xl">
                        <div className="flex items-center justify-between border-b border-slate-200 p-5">
                            <div>
                                <h2 className="text-xl font-bold text-slate-900">
                                    Restock Product
                                </h2>
                                <p className="text-xl text-sm text-slate-500">
                                    Add incoming units to inventory
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setRestockingProduct(null)}
                                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                                aria-label="Close restock modal"
                            >
                                <FiX size={20} />
                            </button>
                        </div>
                        <form onSubmit={handleRestock} className="space-y-5 p-5">
                            <div>
                                <p className="font-semibold text-slate-800">
                                    {restockingProduct.name}
                                </p>
                                <p className="mt-1 text-sm text-slate-500">
                                    Current stock: {restockingProduct.stock ?? 0} units
                                </p>
                            </div>
                            <div>
                                <label
                                    htmlFor="restockQuantity"
                                    className="mb-2 block text-sm font-semibold text-slate-700"
                                >
                                    Quantity to add
                                </label>
                                <input
                                    id="restockQuantity"
                                    type="number"
                                    min="1"
                                    step="1"
                                    required
                                    value={restockQuantity}
                                    onChange={(e) => setRestockQuantity(e.target.value)}
                                    className="w-full rounded-xl border border-slate-200 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-green-500"
                                />
                            </div>
                            <div className="rounded-xl bg-green-50 p-4">
                                <p className="text-sm text-green-800">
                                    New stock level
                                </p>
                                <p className="mt-1 text-2xl font-bold text-green-700">
                                    {Number(restockingProduct.stock ?? 0) + (Number(restockQuantity) || 0)} units
                                </p>
                            </div>
                            <div className="flex justify-end gap-3">
                                <button
                                    type="button"
                                    onClick={() => setRestockingProduct(null)}
                                    className="rounded-xl border border-slate-200 px-4 py-3 font-semibold text-slate-700 hover:bg-slate-50"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="rounded-xl bg-green-600 px-5 py-3 font-semibold text-white hover:bg-green-700"
                                >
                                    Confirm Restock
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {adjustingProduct && (
                <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
                    <div className="my-auto max-h-[calc(100vh-2rem)] w-full max-w-md overflow-y-auto rounded-2xl bg-white shadow-xl">
                        <div className="flex items-center justify-between border-b border-slate-200 p-5">
                            <div>
                                <h2 className="text-xl font-bold text-slate-900">
                                    Adjust Stock
                                </h2>
                                <p className="mt-1 text-sm text-slate-500">
                                    Correct the recorded inventory quantity
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setAdjustingProduct(null)}
                                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                                aria-label="Close stock adjustment"
                            >
                                <FiX size={20} />
                            </button>
                        </div>
                        <form
                            onSubmit={handleStockAdjustment}
                            className="space-y-5 p-5"
                        >
                            <div>
                                <p className="font-semibold text-slate-800">
                                    {adjustingProduct.name}
                                </p>
                                <p className="mt-1 text-sm text-slate-500">
                                    Current stock: {adjustingProduct.stock ?? 0} units
                                </p>
                            </div>
                            <div>
                                <label className="mb-2 block text-sm font-semibold text-slate-700">
                                    Adjustment direction
                                </label>
                                <select
                                    value={adjustmentDirection}
                                    onChange={(e) => setAdjustmentDirection(e.target.value)}
                                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3"
                                >
                                    <option value="decrease">Decrease stock (-)</option>
                                    <option value="increase">Increase stock (+)</option>
                                </select>
                            </div>
                            <div>
                                <label
                                    htmlFor="adjustmentQuantity"
                                    className="mb-2 block text-sm font-semibold text-slate-700"
                                >
                                    Quantity
                                </label>
                                <input
                                    id="adjustmentQuantity"
                                    type="number"
                                    min="1"
                                    step="1"
                                    required
                                    value={adjustmentQuantity}
                                    onChange={(e) => setAdjustmentQuantity(e.target.value)}
                                    className="w-full rounded-xl border border-slate-200 px-4 py-3"
                                />
                            </div>
                            <div className="rounded-xl bg-orange-50 p-4">
                                <p className="text-sm text-orange-800">
                                    New stock level
                                </p>
                                <p className="mt-1 text-2xl font-bold text-orange-700">
                                    {Number(adjustingProduct.stock ?? 0) +
                                        (adjustmentDirection === "increase" ? 1 : -1) *
                                        (Number(adjustmentQuantity) || 0)} units
                                </p>
                            </div>
                            <div>
                                <label className="mb-2 block text-sm font-semibold text-slate-700">
                                    Reason
                                </label>
                                <select
                                    value={adjustmentReason}
                                    onChange={(e) => setAdjustmentReason(e.target.value)}
                                    required
                                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3"
                                >
                                    <option value="Physical stock count">Physical stock count</option>
                                    <option value="Damaged items">Damaged items</option>
                                    <option value="Lost or missing items">Lost or missing items</option>
                                    <option value="Data entry correction">Data entry correction</option>
                                    <option value="Other">Other</option>
                                </select>
                            </div>
                            <div>
                                <label className="mb-2 block text-sm font-semibold text-slate-700">
                                    Reference (optional)
                                </label>
                                <input
                                    type="text"
                                    value={adjustmentReference}
                                    onChange={(e) => setAdjustmentReference(e.target.value)}
                                    placeholder="e.g. STOCK-ADJ-001"
                                    className="w-full rounded-xl border border-slate-200 px-4 py-3"
                                />
                            </div>
                            <div className="flex justify-end gap-3">
                                <button
                                    type="button"
                                    onClick={() => setAdjustingProduct(null)}
                                    className="rounded-xl border border-slate-200 px-4 py-3 font-semibold text-slate-700 hover:bg-slate-50"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="rounded-xl bg-orange-600 px-5 py-3 font-semibold text-white hover:bg-orange-700"
                                >
                                    Confirm Adjustment
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    )
} 

export default AdminProducts