import { getCategories, postCategory } from "@/lib/category/controller";

export async function GET(request) {
  return getCategories(request);
}

export async function POST(request) {
  return postCategory(request);
}
