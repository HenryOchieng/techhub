
import cloudinary from "../config/cloudinary.js"

const uploadToCloudinary = (file) => {
    return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
            {
                folder: "techhub-kenya/products",
                resource_type: "image",
                transformation: [
                    {
                        quality: "auto",
                        fetch_format: "auto"
                    }
                ]
            },
            (error, result) => {
                if (error) {
                    reject(error)
                } else {
                    resolve({
                        url: result.secure_url,
                        publicId: result.public_id
                    })
                }
            }
        )

        stream.end(file.buffer)
    })
}

// Single image upload
export const uploadProductImage = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Please select a file to upload"
            })
        }

        const image = await uploadToCloudinary(req.file)

        return res.status(200).json({
            success: true,
            message: "Product image uploaded successfully.",
            image
        })
    } catch (error) {
        console.error("Product image upload failed:", error)

        return res.status(500).json({
            success: false,
            message: "Failed to upload product image."
        })
    }
}

// Multiple image upload — maximum 4 images
export const uploadProductImages = async (req, res) => {
    try {
        if (!req.files || req.files.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Please select at least one image to upload"
            })
        }

        if (req.files.length > 4) {
            return res.status(400).json({
                success: false,
                message: "You can upload a maximum of 4 product images"
            })
        }

        const images = await Promise.all(
            req.files.map((file) => uploadToCloudinary(file))
        )

        return res.status(200).json({
            success: true,
            message: "Product images uploaded successfully.",
            images
        })
    } catch (error) {
        console.error("Product images upload failed:", error)

        return res.status(500).json({
            success: false,
            message: "Failed to upload product images."
        })
    }
}