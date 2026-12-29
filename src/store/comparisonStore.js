import { create } from "zustand"
import { persist } from "zustand/middleware"

const useComparisonStore = create(
    persist(
        (set) => ({
            products: [],
            toggleProduct: (product) =>
                set((state) => {
                    const exists = state.products.some((item) => item.id === product.id)
                    if (exists) {
                        return {
                            products: state.products.filter((item) => item.id !== product.id)
                        }
                    }

                    if (state.products.length >= 4) return state

                    return { products: [...state.products, product] }
                }),
            clearProducts: () => set({ products: [] })
        }),
        { name: "product-comparison" }
    )
)

export default useComparisonStore
