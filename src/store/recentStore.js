import { create } from "zustand"
import { persist } from "zustand/middleware"

const useRecentStore = create(
    persist(
        (set) => ({
            recent: [],
            addRecent: (product) =>
                set((state) => ({
                    recent: [
                        product,
                        ...state.recent.filter((item) => item.id !== product.id)
                    ].slice(0, 8)
                }))
        }),
        { name: "recent-products" }
    )
)

export default useRecentStore
