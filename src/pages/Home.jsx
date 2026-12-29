import Hero from "../components/home/Hero"
import Features from "../components/home/Features"
import Categories from "../components/home/Categories"
import FeaturedProducts from "../components/home/FeaturedProducts"
import useRecentStore from "../store/recentStore"
import ProductCard from "../components/product/ProductCard"
import Faq from "../components/home/Faq"

function Home() {
    const recent = useRecentStore((state) => state.recent)

    return (
        <>
            <Hero />
            <Features />
            <Categories />
            <FeaturedProducts />
            {recent.length > 0 && (
                <section className="py-20 bg-slate-50">
                    <div className="max-w-7xl mx-auto px-6">
                        <h2 className="text-4xl font-bold text-center">
                            Recently Viewed
                        </h2>
                        <p className="text-center text-slate-500 mt-4 mb-12">
                            Pick up where you left off
                        </p>
                        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
                            {recent.slice(0, 4).map((product) => (
                                <ProductCard key={product.id} product={product} />
                            ))}
                        </div>
                    </div>
                </section>
            )}
            <Faq />
        </>
    )
}

export default Home