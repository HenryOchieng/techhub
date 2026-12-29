import { create } from "zustand"

const getInitialTheme = () => {
    if (typeof window === "undefined") return "light"

    const savedTheme = window.localStorage.getItem("theme")
    if (savedTheme === "light" || savedTheme === "dark") {
        return savedTheme
    }

    return window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light"
}

const useThemeStore = create((set) => ({
    theme: getInitialTheme(),
    toggleTheme: () =>
        set((state) => ({
            theme: state.theme === "dark" ? "light" : "dark"
        }))
}))

export default useThemeStore