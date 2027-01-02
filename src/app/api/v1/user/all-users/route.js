import { cookies } from "next/headers";
import { connectDB } from "@/lib/dbConnect";
import { verifyAuthToken } from "@/lib/auth";
import User from "@/models/UserModel";
import ProductListing from "@/models/ProductListingModel";

function errorResponse(message, status) {
    return Response.json(
        { success: false, message },
        { status, headers: { "Cache-Control": "no-store" } }
    );
}

export async function GET() {
    const token = (await cookies()).get("token")?.value;
    const session = verifyAuthToken(token);

    if (!session) return errorResponse("Authentication required.", 401);
    if (session.role !== "admin") {
        return errorResponse("Administrator access required.", 403);
    }

    try {
        await connectDB();

        const [users, listingCounts] = await Promise.all([
            User.find()
                .select("-password -resetPasswordToken -resetPasswordExpires -__v")
                .sort({ createdAt: -1 })
                .lean(),
            ProductListing.aggregate([
                { $group: { _id: "$owner", listingCount: { $sum: 1 } } },
            ]),
        ]);

        const countsByUserId = new Map(
            listingCounts
                .filter((item) => item._id)
                .map((item) => [String(item._id), item.listingCount])
        );
        const usersWithListingCounts = users.map((user) => ({
            ...user,
            listingCount: countsByUserId.get(String(user._id)) || 0,
        }));

        return Response.json(
            { success: true, users: usersWithListingCounts },
            { status: 200, headers: { "Cache-Control": "no-store" } }
        );
    } catch (error) {
        console.error("Error fetching users:", error?.message || "Unknown error");
        return errorResponse("Unable to fetch users right now.", 500);
    }
}
