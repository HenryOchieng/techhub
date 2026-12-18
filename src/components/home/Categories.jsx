
import { Link } from "react-router-dom"
import { useQuery } from "@tanstack/react-query"
import { getCategories } from "../../api/categories"
import useProductStore from "../../store/productStore"

function Categories() {
    const products = useProductStore((state) => state.products)
    const productsLoading = useProductStore((state) => state.isLoading)

    const { data = [], isLoading, isError } = useQuery({
        queryKey: ["categories"],
        queryFn: getCategories
    })

    if (isLoading || productsLoading) {
        return (
            <div className="text-center py-20">
                Loading Categories...
            </div>
        )
    }

    if (isError) {
        return (
            <div className="text-center py-20 text-red-600">
                Unable to load categories. Please try again.
            </div>
        )
    }

    return (
        <section className="py-20 bg-slate-100">
            <div className="max-w-7xl mx-auto px-6">
                <h2 className="text-4xl font-bold text-center mb-14">
                    Shop by Category
                </h2>

                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {data.map(category => {
                        const Icon = category.icon
                        const totalProducts = products.filter(
                            (product) =>
                                String(product.categoryId) === String(category.id)
                        ).length

                        return (
                            <Link
                                key={category.id}
                                to={`/shop?categoryId=${encodeURIComponent(category.id)}`}
                                className="block bg-white rounded-2xl p-8 shadow hover:shadow-xl hover:-translate-y-1 transition cursor-pointer"
                            >
                                <Icon className="text-blue-600 text-5xl mb-6"/>

                                <h3 className="text-2xl font-semibold">
                                    {category.name}
                                </h3>

                                <p className="text-slate-500 mt-2">
                                    {totalProducts} Products
                                </p>
                            </Link>
                        )
                    })}
                </div>
            </div>
        </section>
    )
}

export default Categories
