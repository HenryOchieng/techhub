import { useState } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { getCategories } from "../../api/categories"
import categoryService from "../../services/categoryService"
import useProductStore from "../../store/productStore"
import {
    FiSearch,
    FiPlus,
    FiEdit2,
    FiTrash2,
    FiX,
    FiPackage
} from "react-icons/fi"

function AdminCategories() {
    const queryClient = useQueryClient()
    const products = useProductStore((state) => state.products)
    const productsLoading = useProductStore((state) => state.isLoading)
    const productsError = useProductStore((state) => state.error)
    const fetchProducts = useProductStore((state) => state.fetchProducts)
    const {
        data: categoryData,
        isLoading: categoriesLoading,
        isError: categoriesError
    } = useQuery({
        queryKey: ["categories"],
        queryFn: getCategories
    })
    const categories = categoryData ?? []

    const [search, setSearch] = useState("")
    const [addingCategory, setAddingCategory] = useState(false)
    const [editingCategory, setEditingCategory] = useState(null)
    const [deletingCategory, setDeletingCategory] = useState(null)
    const [categoryError, setCategoryError] = useState("")
    const [savingCategory, setSavingCategory] = useState(false)

    const getProductCount = (categoryId) =>
        products.filter(
            (product) => String(product.categoryId) === String(categoryId)
        ).length

    const filteredCategories = categories.filter((category) =>
        category.name.toLowerCase().includes(search.toLowerCase())
    )

    const handleSaveCategory = async (formData) => {
        const name = formData.get("name").trim()
        const slug = editingCategory && name === editingCategory.name
            ? editingCategory.slug
            : name
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, "-")
                .replace(/^-|-$/g, "")

        if (!slug) {
            setCategoryError("Enter a category name containing letters or numbers.")
            return
        }

        setSavingCategory(true)
        setCategoryError("")

        try {
            const categoryData = {
                name,
                slug,
                description: formData.get("description").trim()
            }

            if (editingCategory) {
                await categoryService.updateCategory(
                    editingCategory.id,
                    categoryData
                )
            } else {
                await categoryService.createCategory(categoryData)
            }

            await queryClient.invalidateQueries({ queryKey: ["categories"] })
            await fetchProducts()

            if (useProductStore.getState().error) {
                throw new Error("Category was saved, but products could not be refreshed.")
            }

            setAddingCategory(false)
            setEditingCategory(null)
        } catch (error) {
            setCategoryError(
                error.response?.data?.message ||
                error.message ||
                "Unable to save category."
            )
        } finally {
            setSavingCategory(false)
        }
    }

    const handleDeleteCategory = async () => {
        if (!deletingCategory || getProductCount(deletingCategory.id) > 0) {
            return
        }

        setSavingCategory(true)
        setCategoryError("")

        try {
            await categoryService.deleteCategory(deletingCategory.id)
            await queryClient.invalidateQueries({ queryKey: ["categories"] })
            setDeletingCategory(null)
        } catch (error) {
            setCategoryError(
                error.response?.data?.message || "Unable to delete category."
            )
        } finally {
            setSavingCategory(false)
        }
    }

    if (categoriesLoading || productsLoading) {
        return (
            <div className="p-5 lg:p-8 text-center text-slate-500">
                Loading categories and product counts...
            </div>
        )
    }

    if (categoriesError || productsError) {
        return (
            <div className="p-5 lg:p-8 text-center text-red-600">
                Unable to load categories or product counts. Please try again.
            </div>
        )
    }

    return (
        <div className="p-5 lg:p-8">

            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">

                <div>
                    <h1 className="text-2xl lg:text-3xl font-bold text-slate-900">
                        Categories
                    </h1>

                    <p className="text-slate-500 mt-1">
                        Manage your product categories
                    </p>
                </div>

                <button
                    onClick={() => setAddingCategory(true)}
                    className="flex items-center justify-center gap-2 px-5 py-3 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 transition"
                >
                    <FiPlus />
                    Add Category
                </button>

            </div>

            {/* Search */}
            <div className="bg-white border border-slate-200 rounded-2xl p-4 mb-6">

                <div className="relative max-w-xl">

                    <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />

                    <input
                        type="text"
                        placeholder="Search categories..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="w-full pl-11 pr-4 py-3 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
                    />

                </div>

            </div>

            {/* Categories */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">

                {filteredCategories.map((category) => (

                    <div
                        key={category.id}
                        className="bg-white border border-slate-200 rounded-2xl p-6 hover:shadow-md transition"
                    >

                        <div className="flex items-start justify-between gap-4">

                            <div className="w-12 h-12 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center">
                                <FiPackage className="text-xl" />
                            </div>

                            <div className="flex items-center gap-1">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setEditingCategory(category)
                                        setCategoryError("")
                                    }}
                                    className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:bg-blue-50 hover:text-blue-600 transition"
                                    aria-label={`Edit ${category.name}`}
                                >
                                    <FiEdit2 />
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setDeletingCategory(category)
                                        setCategoryError("")
                                    }}
                                    className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:bg-red-50 hover:text-red-600 transition"
                                    aria-label={`Delete ${category.name}`}
                                >
                                    <FiTrash2 />
                                </button>
                            </div>

                        </div>

                        <div className="mt-5">

                            <h2 className="text-lg font-bold text-slate-900">
                                {category.name}
                            </h2>

                            <p className="text-sm text-slate-500 mt-2 min-h-[40px]">
                                {category.description}
                            </p>

                        </div>

                        <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">

                            <span className="text-sm text-slate-500">
                                Products
                            </span>

                            <span className="font-bold text-slate-900">
                                {getProductCount(category.id)}
                            </span>

                        </div>

                    </div>

                ))}

            </div>

            {/* Empty State */}
            {filteredCategories.length === 0 && (
                <div className="bg-white border border-slate-200 rounded-2xl py-12 text-center text-slate-500">
                    No categories found.
                </div>
            )}

            {/* Add Category Modal */}
            {(addingCategory || editingCategory) && (
                <CategoryFormModal
                    category={editingCategory}
                    onClose={() => {
                        setAddingCategory(false)
                        setEditingCategory(null)
                        setCategoryError("")
                    }}
                    onSubmit={handleSaveCategory}
                    error={categoryError}
                    isSaving={savingCategory}
                />
            )}

            {deletingCategory && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
                        <div className="flex items-start justify-between gap-4">
                            <div>
                                <h2 className="text-xl font-bold text-slate-900">
                                    Delete Category
                                </h2>
                                <p className="mt-2 text-sm text-slate-600">
                                    Delete “{deletingCategory.name}”?
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => {
                                    setDeletingCategory(null)
                                    setCategoryError("")
                                }}
                                disabled={savingCategory}
                                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                                aria-label="Close delete category confirmation"
                            >
                                <FiX />
                            </button>
                        </div>

                        {getProductCount(deletingCategory.id) > 0 && (
                            <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                                This category has {getProductCount(deletingCategory.id)} product(s).
                                Reassign them before deleting the category.
                            </p>
                        )}

                        {categoryError && (
                            <p className="mt-4 text-sm text-red-600" role="alert">
                                {categoryError}
                            </p>
                        )}

                        <div className="mt-6 flex justify-end gap-3">
                            <button
                                type="button"
                                onClick={() => {
                                    setDeletingCategory(null)
                                    setCategoryError("")
                                }}
                                disabled={savingCategory}
                                className="rounded-xl border border-slate-200 px-4 py-3 font-semibold text-slate-700 hover:bg-slate-50"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={handleDeleteCategory}
                                disabled={
                                    savingCategory ||
                                    getProductCount(deletingCategory.id) > 0
                                }
                                className="rounded-xl bg-red-600 px-5 py-3 font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {savingCategory ? "Deleting..." : "Delete Category"}
                            </button>
                        </div>
                    </div>
                </div>
            )}

        </div>
    )
}


/* Category Form Modal */

function CategoryFormModal({
    category,
    onClose,
    onSubmit,
    error,
    isSaving
}) {

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">

            <div
                className="absolute inset-0 bg-black/50"
                onClick={onClose}
            />

            <div className="relative bg-white w-full max-w-lg rounded-2xl shadow-xl overflow-hidden">

                <div className="flex items-center justify-between px-6 py-5 border-b border-slate-200">

                    <div>
                        <h2 className="text-xl font-bold text-slate-900">
                            {category ? "Edit Category" : "Add Category"}
                        </h2>

                        <p className="text-sm text-slate-500 mt-1">
                            {category
                                ? "Update category information"
                                : "Create a new product category"}
                        </p>
                    </div>

                    <button
                        onClick={onClose}
                        className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100"
                    >
                        <FiX />
                    </button>

                </div>

                <form
                    onSubmit={(e) => {
                        e.preventDefault()
                        onSubmit(new FormData(e.currentTarget))
                    }}
                    className="p-6"
                >

                    <div className="space-y-5">

                        <div>
                            <label className="block text-sm font-semibold text-slate-700 mb-2">
                                Category Name
                            </label>

                            <input
                                name="name"
                                type="text"
                                required
                                defaultValue={category?.name || ""}
                                placeholder="e.g. Gaming Laptops"
                                className="w-full px-4 py-3 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-semibold text-slate-700 mb-2">
                                Description
                            </label>

                            <textarea
                                name="description"
                                rows="4"
                                defaultValue={category?.description || ""}
                                placeholder="Describe this category..."
                                className="w-full px-4 py-3 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                            />
                        </div>

                    </div>

                    {error && (
                        <p className="mt-4 text-sm text-red-600" role="alert">
                            {error}
                        </p>
                    )}

                    <div className="flex justify-end gap-3 mt-7">

                        <button
                            type="button"
                            onClick={onClose}
                            disabled={isSaving}
                            className="px-5 py-3 border border-slate-200 rounded-xl font-semibold text-slate-700 hover:bg-slate-50 transition"
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            disabled={isSaving}
                            className="px-5 py-3 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 transition disabled:opacity-70 disabled:cursor-not-allowed"
                        >
                            {isSaving
                                ? "Saving..."
                                : category
                                    ? "Save Changes"
                                    : "Add Category"}
                        </button>

                    </div>

                </form>

            </div>

        </div>
    )
}

export default AdminCategories