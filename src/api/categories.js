import {
    FiCpu,
    FiHardDrive,
    FiHeadphones,
    FiMonitor,
    FiPackage,
    FiPrinter,
    FiWifi
} from "react-icons/fi"
import categoryService from "../services/categoryService"

const categoryIcons = {
    laptops: FiMonitor,
    "desktop-computers": FiCpu,
    storage: FiHardDrive,
    "storage-devices": FiHardDrive,
    networking: FiWifi,
    "networking-equipment": FiWifi,
    printers: FiPrinter,
    "printers-scanners": FiPrinter,
    accessories: FiHeadphones,
    "accessories-peripherals": FiHeadphones,
    monitors: FiMonitor
}

export const getCategories = async () => {
    const response = await categoryService.getCategories()

    return (response.categories || []).map((category) => ({
        ...category,
        icon: categoryIcons[category.slug] || FiPackage
    }))
}