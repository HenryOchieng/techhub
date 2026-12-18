import api from "./api"

const productService = {
    getProducts: async () => {
        const response = await api.get("/products")
        return response.data
    },

    getProductById: async (id) => {
        const response = await api.get(`/products/${id}`)
        return response.data
    },

    createProduct: async (productData) => {
        const response = await api.post("/products", productData)
        return response.data
    },

    updateProduct: async (id, productData) => {
        const response  = await api.put(`/products/${id}`, productData)
        return response.data
    },

    deleteProduct: async (id) => {
        const response = await api.delete(`/products/${id}`)
        return response.data
    },

    uploadProductImage: async (file) => {
        const formData = new FormData()
        formData.append("image", file)

        const response = await api.post(
            "/products/upload-image",
            formData,
            {
                headers: {
                    "Content-Type": "multipart/form-data"
                }
            }
        )

        return response.data
    },

    uploadProductImages: async (files) => {
        const formData = new FormData()

        files.forEach((file) => {
            formData.append("images", file)
        })

        const response = await api.post(
            "/products/upload-images",
            formData,
            {
                headers: {
                    "Content-Type": "multipart/form-data"
                }
            }
        )

        return response.data
    }
}

export default productService