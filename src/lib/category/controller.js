import { cookies } from "next/headers";
import { verifyAuthToken } from "@/lib/auth";
import { CategoryApiError, parseCategoryPayload, validateCreateCategory, validateUpdateCategory } from "./validation";
import { createCategory, deleteCategory, getCategoryBySlug, listCategories, updateCategory } from "./service";

function success(data, status = 200, message) {
  return Response.json({ success: true, ...(message ? { message } : {}), data }, { status, headers: { "Cache-Control": "no-store" } });
}

function failure(error) {
  const status = error instanceof CategoryApiError ? error.status : error?.code === 11000 ? 409 : 500;
  if (status === 500) console.error("Category API failed:", error);
  const message = status === 500 ? "Unable to complete the category request." : error.message;
  return Response.json({ success: false, message }, { status, headers: { "Cache-Control": "no-store" } });
}

async function requireAdmin() {
  const token = (await cookies()).get("token")?.value;
  const session = verifyAuthToken(token);
  if (!session) throw new CategoryApiError("Authentication required.", 401);
  if (session.role !== "admin") throw new CategoryApiError("Administrator access required.", 403);
}

export async function getCategories(request) {
  try {
    const activeOnly = new URL(request.url).searchParams.get("activeOnly") === "true";
    const categories = await listCategories({ activeOnly });
    return Response.json({ success: true, message: "Categories fetched.", data: { categories }, categories }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return failure(error);
  }
}

export async function postCategory(request) {
  try {
    await requireAdmin();
    const payload = await parseCategoryPayload(request);
    validateCreateCategory(payload);
    const category = await createCategory(payload);
    return Response.json({ success: true, message: "Category created.", data: { category }, category }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return failure(error);
  }
}

export async function getCategorySlug(slug) {
  try {
    if (typeof slug !== "string" || !slug.trim() || slug.length > 160) throw new CategoryApiError("Invalid category slug.");
    const category = await getCategoryBySlug(slug.trim());
    if (!category) throw new CategoryApiError("Category not found.", 404);
    return Response.json({ success: true, data: { category }, category }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return failure(error);
  }
}

export async function putCategory(request, id) {
  try {
    await requireAdmin();
    const payload = await parseCategoryPayload(request);
    validateUpdateCategory(payload);
    const category = await updateCategory(id, payload);
    return Response.json({ success: true, message: "Category updated.", data: { category }, category }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return failure(error);
  }
}

export async function removeCategory(id) {
  try {
    await requireAdmin();
    const deleted = await deleteCategory(id);
    return success({ deleted }, 200, "Category deleted.");
  } catch (error) {
    return failure(error);
  }
}
