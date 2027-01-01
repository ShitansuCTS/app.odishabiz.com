import { getCategorySlug } from "@/lib/category/controller";

export async function GET(request, { params }) {
  const { slug } = await params;
  return getCategorySlug(slug);
}
