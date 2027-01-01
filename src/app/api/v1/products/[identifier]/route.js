import mongoose from "mongoose";
import { connectDB } from "@/lib/dbConnect";
import ProductListing from "@/models/ProductListingModel";
import { destroyProductImage, getProductSession, parseProductPayload, productError, productSuccess, resolveCategory, uploadProductImage, validateImageFile, validateRequiredProductFields } from "@/lib/product-listings";

function queryFor(identifier) {
  return mongoose.Types.ObjectId.isValid(identifier) ? { _id: identifier } : { slug: identifier.toLowerCase() };
}
function mayManage(session, listing) {
  return session?.role === "admin" || String(listing.owner) === session?.id;
}

export async function GET(request, { params }) {
  try {
    await connectDB();
    const { identifier } = await params;
    if (!identifier || identifier.length > 200) return productError("Invalid listing identifier.", 400);
    const listing = await ProductListing.findOne(queryFor(identifier)).populate("category", "name slug imageUrl");
    if (!listing) return productError("Product listing not found.", 404);
    const session = await getProductSession();
    if (listing.status !== "active" && !mayManage(session, listing)) return productError("Product listing not found.", 404);
    return productSuccess({ listing });
  } catch (error) {
    console.error("Product detail fetch failed:", error);
    return productError("Unable to fetch product listing.", 500);
  }
}

export async function PUT(request, { params }) {
  let uploadedImage;
  let saved = false;
  try {
    const session = await getProductSession();
    if (!session) return productError("Authentication required.", 401);
    await connectDB();
    const { identifier } = await params;
    if (!identifier || identifier.length > 200) return productError("Invalid listing identifier.", 400);
    const listing = await ProductListing.findOne(queryFor(identifier));
    if (!listing) return productError("Product listing not found.", 404);
    if (!mayManage(session, listing)) return productError("You cannot update this listing.", 403);

    let payload;
    try {
      payload = await parseProductPayload(request);
    } catch (error) {
      return productError(error.message || "Invalid product request.", 400);
    }
    const merged = {};
    for (const field of ["title", "description", "category", "email", "phone", "address"]) {
      const current = field === "category" ? String(listing.category) : listing[field];
      merged[field] = payload[field] === undefined ? current : payload[field];
    }
    if (payload.socialMedia === undefined) merged.socialMedia = listing.socialMedia;
    const validated = validateRequiredProductFields(merged);
    if (validated.error) return productError(validated.error, 400);
    const category = await resolveCategory(validated.value.category);
    if (!category || category.isActive === false) return productError("Choose an active product category.", 400);

    if (session.role === "admin" && payload.status !== undefined && !["active", "pending", "inactive"].includes(String(payload.status).toLowerCase())) {
      return productError("Status must be active, pending, or inactive.", 400);
    }

    if (payload.imageFile) {
      const imageError = validateImageFile(payload.imageFile);
      if (imageError) return productError(imageError, 400);
      uploadedImage = await uploadProductImage(payload.imageFile);
    }
    const oldPublicId = listing.imagePublicId;
    Object.assign(listing, validated.value, { category: category._id });
    if (payload.socialMedia !== undefined) listing.socialMedia = payload.socialMedia;
    if (session.role === "admin" && payload.status !== undefined) {
      const status = String(payload.status).toLowerCase();
      if (!["active", "pending", "inactive"].includes(status)) return productError("Status must be active, pending, or inactive.", 400);
      listing.status = status;
    }
    if (session.role === "admin") {
      if (payload.googlePlaceId !== undefined) listing.googlePlaceId = payload.googlePlaceId || "";
      if (payload.googleRating !== undefined) listing.googleRating = payload.googleRating === "" ? undefined : Number(payload.googleRating);
      if (payload.googleReviewsCount !== undefined) listing.googleReviewsCount = payload.googleReviewsCount === "" ? undefined : Number(payload.googleReviewsCount);
      if (payload.googleLastUpdated !== undefined) listing.googleLastUpdated = payload.googleLastUpdated || undefined;
    }
    if (uploadedImage) Object.assign(listing, uploadedImage);
    await listing.save();
    saved = true;
    if (uploadedImage && oldPublicId) await destroyProductImage(oldPublicId).catch((error) => console.error("Old listing image cleanup failed:", error));
    const updated = await ProductListing.findById(listing._id).populate("category", "name slug imageUrl");
    return productSuccess({ message: "Product listing updated successfully.", listing: updated });
  } catch (error) {
    if (uploadedImage && !saved) await destroyProductImage(uploadedImage.imagePublicId).catch(() => {});
    if (error?.name === "ValidationError" || error?.name === "CastError") return productError("Product listing data is invalid.", 400);
    console.error("Product update failed:", error);
    return productError(error.message || "Unable to update product listing.", 500);
  }
}

export async function DELETE(request, { params }) {
  try {
    const session = await getProductSession();
    if (!session) return productError("Authentication required.", 401);
    await connectDB();
    const { identifier } = await params;
    if (!identifier || identifier.length > 200) return productError("Invalid listing identifier.", 400);
    const listing = await ProductListing.findOne(queryFor(identifier));
    if (!listing) return productError("Product listing not found.", 404);
    if (!mayManage(session, listing)) return productError("You cannot delete this listing.", 403);
    await listing.deleteOne();
    if (listing.imagePublicId) await destroyProductImage(listing.imagePublicId).catch((error) => console.error("Listing image cleanup failed:", error));
    return productSuccess({ message: "Product listing deleted successfully.", deletedListing: { id: String(listing._id), slug: listing.slug } });
  } catch (error) {
    console.error("Product delete failed:", error);
    return productError("Unable to delete product listing.", 500);
  }
}

