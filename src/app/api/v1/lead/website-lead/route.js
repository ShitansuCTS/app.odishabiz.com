import { cookies } from "next/headers";
import { connectDB } from "@/lib/dbConnect";
import { verifyAuthToken } from "@/lib/auth";
import Lead from "@/models/LeadModel";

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
    const leads = await Lead.find().sort({ createdAt: -1 }).lean();
    return Response.json(
      { success: true, leads },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("Error fetching leads:", error?.message || "Unknown error");
    return errorResponse("Unable to fetch leads right now.", 500);
  }
}
