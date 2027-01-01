import { getPublicProducts } from "../route";

export async function GET(request, { params }) {
  const { slug } = await params;
  return getPublicProducts(request, slug);
}
