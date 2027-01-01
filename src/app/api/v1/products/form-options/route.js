import { connectDB } from "@/lib/dbConnect";
import Category from "@/models/CategoryModel";
import locations from "@/data/indiaLocations.json";

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const state = (searchParams.get("state") || "").trim();
    if (state) {
      const match = locations.find((item) => item.state.toLowerCase() === state.toLowerCase());
      return Response.json({ success: true, districts: (match?.districts || []).map((name) => ({ name })) });
    }

    await connectDB();
    const categories = await Category.find({ isActive: true }).sort({ order: 1, name: 1 }).select("name slug imageUrl").lean();
    return Response.json({ success: true, categories, states: locations.map((item) => ({ name: item.state })) }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Product listing form options failed:", error);
    return Response.json({ success: false, message: "Unable to load listing options." }, { status: 500 });
  }
}
