import { connectDB } from "@/lib/dbConnect";
import ProductListing from "@/models/ProductListingModel";
import { getProductSession, productError, productSuccess } from "@/lib/product-listings";

export async function POST() {
  try {
    const session = await getProductSession();
    if (!session) return productError("Authentication required.", 401);
    if (session.role !== "admin") return productError("Administrator access required.", 403);
    const apiKey = process.env.GOOGLE_API_KEY;
    if (!apiKey) return productError("Google rating sync is not configured.", 503);
    await connectDB();

    const hasPlaceId = { googlePlaceId: { $exists: true, $ne: "" } };
    const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const staleFilter = { ...hasPlaceId, $or: [{ googleLastUpdated: { $lt: cutoff } }, { googleLastUpdated: { $exists: false } }] };
    const [total, updatedBeforeRun, pending] = await Promise.all([
      ProductListing.countDocuments(hasPlaceId),
      ProductListing.countDocuments({ ...hasPlaceId, googleLastUpdated: { $gte: cutoff } }),
      ProductListing.countDocuments(staleFilter),
    ]);
    const listings = await ProductListing.find(staleFilter).sort({ googleLastUpdated: 1 }).limit(20);
    let updatedNow = 0;
    for (const listing of listings) {
      try {
        const url = new URL("https://maps.googleapis.com/maps/api/place/details/json");
        url.searchParams.set("place_id", listing.googlePlaceId);
        url.searchParams.set("fields", "rating,user_ratings_total");
        url.searchParams.set("key", apiKey);
        const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
        const result = await response.json();
        if (!response.ok || result.status !== "OK" || !result.result) continue;
        listing.googleRating = result.result.rating ?? 0;
        listing.googleReviewsCount = result.result.user_ratings_total ?? 0;
        listing.googleLastUpdated = new Date();
        await listing.save();
        updatedNow += 1;
      } catch (error) {
        console.error("Google rating update failed for one listing:", error);
      }
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
    return productSuccess({ updatedNow, total, updated: updatedBeforeRun, pending });
  } catch (error) {
    console.error("Google rating sync failed:", error);
    return productError("Unable to sync product listing ratings.", 500);
  }
}
