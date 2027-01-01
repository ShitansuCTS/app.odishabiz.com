import { connectDB } from "@/lib/dbConnect";
import ProductListing from "@/models/ProductListingModel";
import { productError, productSuccess, readPagination, resolveCategory } from "@/lib/product-listings";

function escapeRegex(value) {
  return value.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, "\\$&");
}
function extractKeywords(text) {
  return (text || "").toLowerCase().replace(/[^a-z0-9\s]/gi, " ").split(/\s+/).filter((word) => word.length > 3);
}

export async function getPublicProducts(request, forcedSlug) {
  try {
    await connectDB();
    const { searchParams } = new URL(request.url);
    const pagination = readPagination(searchParams);
    if (pagination.error) return productError(pagination.error, 400);
    const categorySlug = (forcedSlug || searchParams.get("categorySlug") || searchParams.get("slug") || "").trim();
    const district = (searchParams.get("district") || "").trim();
    if (!categorySlug || !district) return productError("Category and district are required.", 400);
    if (categorySlug.length > 150 || district.length > 100) return productError("A filter value is too long.", 400);

    const category = await resolveCategory(categorySlug);
    if (!category || category.isActive === false) return productSuccess({ mainListings: [], related: [], otherListings: [], total: 0, currentPage: pagination.page, totalPages: 0 });
    const districtFilter = { $regex: escapeRegex(district), $options: "i" };
    const query = { category: category._id, "address.district": districtFilter, status: "active" };
    const total = await ProductListing.countDocuments(query);
    const mainListings = await ProductListing.find(query)
      .populate("category", "name slug imageUrl")
      .sort({ googleRating: -1, googleReviewsCount: -1, createdAt: -1 })
      .skip((pagination.page - 1) * pagination.limit)
      .limit(pagination.limit)
      .lean();

    let related = [];
    let otherListings = [];
    if (mainListings.length) {
      const keywords = [...new Set(mainListings.flatMap((item) => [...extractKeywords(item.title), ...extractKeywords(item.description)]))];
      if (keywords.length) {
        const keywordMatches = keywords.slice(0, 100).map((word) => ({
          $or: [
            { title: { $regex: escapeRegex(word), $options: "i" } },
            { description: { $regex: escapeRegex(word), $options: "i" } },
          ],
        }));
        related = await ProductListing.distinct("category", {
          "address.district": districtFilter,
          category: { $ne: category._id },
          status: "active",
          $or: keywordMatches,
        });
      }
      otherListings = await ProductListing.aggregate([
        { $match: { "address.district": districtFilter, category: { $ne: category._id }, status: "active" } },
        { $lookup: { from: "categories", localField: "category", foreignField: "_id", as: "categoryData" } },
        { $unwind: "$categoryData" },
        { $group: { _id: { category: "$categoryData.name", slug: "$categoryData.slug" }, count: { $sum: 1 } } },
        { $project: { _id: 0, category: "$_id.category", categorySlug: "$_id.slug", count: 1 } },
        { $sort: { count: -1, category: 1 } },
      ]);
    }
    return productSuccess({ mainListings, related, otherListings, total, currentPage: pagination.page, totalPages: Math.ceil(total / pagination.limit) });
  } catch (error) {
    console.error("Public product listings fetch failed:", error);
    return productError("Unable to fetch product listings.", 500);
  }
}

export async function GET(request) {
  return getPublicProducts(request);
}
