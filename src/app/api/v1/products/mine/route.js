import mongoose from "mongoose";
import { connectDB } from "@/lib/dbConnect";
import ProductListing from "@/models/ProductListingModel";
import {
  getProductSession,
  productError,
  productSuccess,
  readPagination,
  resolveCategory,
} from "@/lib/product-listings";

const ALLOWED_STATUSES = new Set(["active", "pending", "inactive"]);

export async function GET(request) {
  const session = await getProductSession();
  if (!session) return productError("Authentication required.", 401);

  const { searchParams } = new URL(request.url);
  const pagination = readPagination(searchParams);
  if (pagination.error) return productError(pagination.error, 400);

  const categoryValue = (searchParams.get("category") || "").trim();
  const status = (searchParams.get("status") || "").trim().toLowerCase();
  const state = (searchParams.get("state") || "").trim().toLowerCase();
  if (status && status !== "all" && !ALLOWED_STATUSES.has(status)) {
    return productError("Status must be active, pending, or inactive.", 400);
  }
  if (state.length > 100) return productError("State filter is too long.", 400);

  try {
    await connectDB();
    const filter = { owner: new mongoose.Types.ObjectId(session.id) };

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

    const skip = (pagination.page - 1) * pagination.limit;
    const [listings, total] = await Promise.all([
      ProductListing.find(filter)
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
    console.error("My product listings failed:", error?.message || "Unknown error");
    return productError("Unable to fetch your product listings right now.", 500);
  }
}
