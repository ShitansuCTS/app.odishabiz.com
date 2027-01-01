import { putCategory, removeCategory } from "@/lib/category/controller";

export async function PUT(request, { params }) {
  const { id } = await params;
  return putCategory(request, id);
}

export async function DELETE(request, { params }) {
  const { id } = await params;
  return removeCategory(id);
}
