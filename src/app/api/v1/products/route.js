import mongoose from "mongoose";
import { connectDB } from "@/lib/dbConnect";
import ProductListing from "@/models/ProductListingModel";
import User from "@/models/UserModel";
import {
    findGooglePlaceId,
    getProductSession,
    parseProductPayload,
    productError,
    productSuccess,
    readPagination,
    resolveCategory,
    uploadProductImage,
    validateRequiredProductFields,
} from "@/lib/product-listings";

const ALLOWED_STATUSES = new Set(["active", "pending", "inactive"]);

export async function GET(request) {
    const session = await getProductSession();
    if (!session) return productError("Authentication required.", 401);
    if (session.role !== "admin") {
        return productError("Administrator access required.", 403);
    }

    const { searchParams } = new URL(request.url);
    const pagination = readPagination(searchParams);
    if (pagination.error) return productError(pagination.error, 400);

    const categoryValue = (searchParams.get("category") || "").trim();
    const status = (searchParams.get("status") || "").trim().toLowerCase();
    const state = (searchParams.get("state") || "").trim().toLowerCase();
    const search = (searchParams.get("search") || "").trim();
    const date = (searchParams.get("date") || "").trim();
    if (status && status !== "all" && !ALLOWED_STATUSES.has(status)) {
        return productError("Status must be active, pending, or inactive.", 400);
    }
    if (state.length > 100) return productError("State filter is too long.", 400);
    if (search.length > 100) return productError("Search text is too long.", 400);
    if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) return productError("Date must use YYYY-MM-DD format.", 400);

    try {
        await connectDB();
        const filter = {};

        if (categoryValue && categoryValue.toLowerCase() !== "all") {
            const category = await resolveCategory(categoryValue);
            if (!category) {
                return productSuccess({
                    listings: [],
                    total: 0,
                    currentPage: pagination.page,
                    totalPages: 0,
                });
            }
            filter.category = category._id;
        }
        if (status && status !== "all") filter.status = status;
        if (state && state !== "all") filter["address.state"] = state;
        if (search) filter.title = { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
        if (date) {
            const startDate = new Date(`${date}T00:00:00.000Z`);
            if (Number.isNaN(startDate.getTime()) || startDate.toISOString().slice(0, 10) !== date) return productError("Date is invalid.", 400);
            const endDate = new Date(startDate.getTime() + 24 * 60 * 60 * 1000);
            filter.createdAt = { $gte: startDate, $lt: endDate };
        }

        const skip = (pagination.page - 1) * pagination.limit;
        const [listings, total] = await Promise.all([
            ProductListing.find(filter)
                .populate({ path: "category", select: "name slug imageUrl" })
                .populate({ path: "owner", select: "name email", model: User })
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(pagination.limit)
                .lean(),
            ProductListing.countDocuments(filter),
        ]);

        return productSuccess({
            listings,
            total,
            currentPage: pagination.page,
            totalPages: Math.ceil(total / pagination.limit),
        });
    } catch (error) {
        console.error("Products list failed:", error?.message || "Unknown error");
        return productError("Unable to fetch product listings right now.", 500);
    }
}

export async function POST(request) {
    const session = await getProductSession();
    if (!session) return productError("Authentication required.", 401);

    let payload;
    try {
        payload = await parseProductPayload(request);
    } catch (error) {
        return productError(error.message || "Invalid product request.", 400);
    }

    const validation = validateRequiredProductFields(payload);
    if (validation.error) return productError(validation.error, 400);
    if (payload.imageFile) {
        const imageError = payload.imageFile.type && !payload.imageFile.type.startsWith("image/")
            ? "Listing image must be an image file."
            : payload.imageFile.size > 5 * 1024 * 1024
                ? "Listing image must be 5 MB or smaller."
                : null;
        if (imageError) return productError(imageError, 400);
    }

    let uploadedImage = null;
    try {
        await connectDB();
        const category = await resolveCategory(validation.value.category);
        if (!category || category.isActive === false) return productError("Selected category was not found or is inactive.", 400);

        if (payload.imageFile) uploadedImage = await uploadProductImage(payload.imageFile);
        const socialMedia =
            payload.socialMedia && typeof payload.socialMedia === "object"
                ? payload.socialMedia
                : {};
        const googlePlaceId = await findGooglePlaceId(
            validation.value.title,
            validation.value.address
        );

        const listing = new ProductListing({
            ...validation.value,
            category: category._id,
            socialMedia,
            imageUrl: uploadedImage?.imageUrl || "",
            imagePublicId: uploadedImage?.imagePublicId || "",
            googlePlaceId,
            status: "pending",
            owner: new mongoose.Types.ObjectId(session.id),
        });
        await listing.save();

        const populatedListing = await ProductListing.findById(listing._id)
            .populate({ path: "category", select: "name slug imageUrl" })
                .populate({ path: "owner", select: "name email", model: User })
            .lean();

        return productSuccess(
            { message: "Product listing created.", listing: populatedListing },
            201
        );
    } catch (error) {
        if (uploadedImage?.imagePublicId) {
            try {
                const { destroyProductImage } = await import("@/lib/product-listings");
                await destroyProductImage(uploadedImage.imagePublicId);
            } catch {
                console.error("Could not clean up a failed listing image upload.");
            }
        }
        console.error("Product listing create failed:", error?.message || "Unknown error");
        const status = error?.message === "Image storage is not configured." ? 503 : 500;
        return productError(
            status === 503 ? error.message : "Unable to create product listing right now.",
            status
        );
    }
}


