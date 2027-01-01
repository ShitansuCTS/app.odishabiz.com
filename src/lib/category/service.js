import mongoose from "mongoose";
import { connectDB } from "@/lib/dbConnect";
import Category from "@/models/CategoryModel";
import ProductListing from "@/models/ProductListingModel";
import { CategoryApiError } from "./validation";
import { destroyCategoryImage, uploadCategoryImage } from "./cloudinary";

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function slugBase(name) {
  return name.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "category";
}

async function uniqueSlug(name, excludeId) {
  const base = slugBase(name);
  const excluded = excludeId ? { _id: { $ne: excludeId } } : {};
  let candidate = base;
  let suffix = 2;
  while (await Category.exists({ slug: candidate, ...excluded })) candidate = `${base}-${suffix++}`;
  return candidate;
}

async function ensureUniqueName(name, excludeId) {
  const escaped = escapeRegex(name);
  const excluded = excludeId ? { _id: { $ne: excludeId } } : {};
  const existing = await Category.findOne({ name: { $regex: `^${escaped}$`, $options: "i" }, ...excluded }).select("_id").lean();
  if (existing) throw new CategoryApiError("Category already exists.", 409);
}

export async function listCategories({ activeOnly = false } = {}) {
  await connectDB();
  const categories = await Category.find(activeOnly ? { isActive: true } : {}).sort({ order: 1, createdAt: -1 }).lean();
  const listingTotals = await ProductListing.aggregate([
    { $group: { _id: "$category", totalListings: { $sum: 1 } } },
  ]);
  const totalsByCategory = new Map(listingTotals.map((item) => [String(item._id), item.totalListings]));
  return categories.map((category) => ({
    ...category,
    totalListings: totalsByCategory.get(String(category._id)) || 0,
  }));
}

export async function getCategoryBySlug(slug) {
  await connectDB();
  return Category.findOne({ slug: slug.toLowerCase() }).lean();
}

export async function createCategory(payload) {
  await connectDB();
  await ensureUniqueName(payload.name);
  const category = new Category({
    name: payload.name,
    slug: await uniqueSlug(payload.name),
    order: payload.order ?? 0,
    metaTitle: payload.metaTitle ?? "",
    metaDescription: payload.metaDescription ?? "",
    isActive: payload.isActive ?? true,
  });
  let uploaded;
  try {
    if (payload.image) {
      uploaded = await uploadCategoryImage(payload.image);
      category.imageUrl = uploaded.imageUrl;
      category.imagePublicId = uploaded.imagePublicId;
    }
    await category.save();
    return category.toObject();
  } catch (error) {
    if (uploaded?.imagePublicId) await destroyCategoryImage(uploaded.imagePublicId).catch((cleanupError) => console.error("Category image cleanup after failed create failed:", cleanupError));
    if (error?.code === 11000) throw new CategoryApiError("Category name or slug already exists.", 409);
    throw error;
  }
}

export async function updateCategory(id, payload) {
  if (!mongoose.Types.ObjectId.isValid(id)) throw new CategoryApiError("Invalid category ID.");
  await connectDB();
  const category = await Category.findById(id);
  if (!category) throw new CategoryApiError("Category not found.", 404);
  const previousName = category.name;
  if (payload.name !== undefined && payload.name.toLowerCase() !== previousName.toLowerCase()) {
    await ensureUniqueName(payload.name, category._id);
  }

  const oldPublicId = category.imagePublicId;
  let uploaded;
  try {
    if (payload.name !== undefined) {
      category.name = payload.name;
      if (payload.name !== previousName) category.slug = await uniqueSlug(payload.name, category._id);
    }
    if (payload.order !== undefined) category.order = payload.order;
    if (payload.metaTitle !== undefined) category.metaTitle = payload.metaTitle;
    if (payload.metaDescription !== undefined) category.metaDescription = payload.metaDescription;
    if (payload.isActive !== undefined) category.isActive = payload.isActive;
    if (payload.image) {
      uploaded = await uploadCategoryImage(payload.image);
      category.imageUrl = uploaded.imageUrl;
      category.imagePublicId = uploaded.imagePublicId;
    }
    await category.save();
  } catch (error) {
    if (uploaded?.imagePublicId) await destroyCategoryImage(uploaded.imagePublicId).catch((cleanupError) => console.error("Category image cleanup after failed update failed:", cleanupError));
    if (error?.code === 11000) throw new CategoryApiError("Category name or slug already exists.", 409);
    throw error;
  }
  if (uploaded && oldPublicId) await destroyCategoryImage(oldPublicId).catch((error) => console.error("Old category image cleanup failed:", error));
  return category.toObject();
}

export async function deleteCategory(id) {
  if (!mongoose.Types.ObjectId.isValid(id)) throw new CategoryApiError("Invalid category ID.");
  await connectDB();
  const category = await Category.findById(id);
  if (!category) throw new CategoryApiError("Category not found.", 404);
  const totalListings = await ProductListing.countDocuments({ category: category._id });
  if (totalListings > 0) throw new CategoryApiError(`Cannot delete this category because it contains ${totalListings} listing${totalListings === 1 ? "" : "s"}.`, 409);
  await category.deleteOne();
  if (category.imagePublicId) await destroyCategoryImage(category.imagePublicId).catch((error) => console.error("Category image cleanup failed:", error));
  return { id: String(category._id), slug: category.slug };
}


