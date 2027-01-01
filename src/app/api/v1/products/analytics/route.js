import mongoose from "mongoose";
import { connectDB } from "@/lib/dbConnect";
import ProductListing from "@/models/ProductListingModel";
import { getProductSession, productError, productSuccess } from "@/lib/product-listings";

export async function GET() {
  try {
    const session = await getProductSession();
    if (!session) return productError("Authentication required.", 401);
    await connectDB();
    const match = session.role === "admin" ? {} : { owner: new mongoose.Types.ObjectId(session.id) };
    const [totalListings, byCategory, byState, byDistrict, byStatus] = await Promise.all([
      ProductListing.countDocuments(match),
      ProductListing.aggregate([{ $match: match }, { $group: { _id: "$category", count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
      ProductListing.aggregate([{ $match: match }, { $group: { _id: "$address.state", count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
      ProductListing.aggregate([{ $match: match }, { $group: { _id: "$address.district", count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
      ProductListing.aggregate([{ $match: match }, { $group: { _id: "$status", count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
    ]);
    const categoryIds = byCategory.map((row) => row._id).filter(Boolean);
    const categories = await (await import("@/models/CategoryModel")).default.find({ _id: { $in: categoryIds } }).select("name slug").lean();
    const categoryMap = new Map(categories.map((item) => [String(item._id), item]));
    return productSuccess({ data: { totalListings, byCategory: byCategory.map((row) => ({ category: categoryMap.get(String(row._id)) || null, count: row.count })), byState, byDistrict, byStatus, role: session.role } });
  } catch (error) {
    console.error("Product analytics fetch failed:", error);
    return productError("Unable to fetch product listing analytics.", 500);
  }
}


