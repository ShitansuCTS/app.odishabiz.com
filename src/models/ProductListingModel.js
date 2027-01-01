import crypto from "node:crypto";
import mongoose from "mongoose";

const productListingSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: true,
    },
    slug: { type: String, unique: true, lowercase: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, required: true },
    address: {
      district: { type: String, required: true },
      state: { type: String, required: true },
      pincode: { type: String, required: true },
    },
    socialMedia: {
      facebook: String,
      instagram: String,
      twitter: String,
      linkedin: String,
      website: String,
    },
    imageUrl: String,
    imagePublicId: String,
    googlePlaceId: String,
    googleRating: Number,
    googleReviewsCount: Number,
    googleLastUpdated: Date,
    status: {
      type: String,
      enum: ["active", "pending", "inactive"],
      default: "pending",
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  { timestamps: true }
);

productListingSchema.index({ "address.district": 1, category: 1, status: 1 });
productListingSchema.index({ title: "text", description: "text" });

productListingSchema.pre("save", async function () {
  if (this.address) {
    if (this.address.state) this.address.state = this.address.state.trim().toLowerCase();
    if (this.address.district) {
      this.address.district = this.address.district.trim().toLowerCase();
    }
    if (this.address.pincode) this.address.pincode = this.address.pincode.trim();
  }

  if (this.isModified("title") || !this.slug) {
    const baseSlug =
      this.title
        .toLowerCase()
        .trim()
        .normalize("NFKD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "") || "listing";
    let candidate = baseSlug;
    let existing = await mongoose.models.ProductListing.findOne({
      slug: candidate,
      _id: { $ne: this._id },
    })
      .select("_id")
      .lean();

    while (existing) {
      candidate = baseSlug + "-" + crypto.randomBytes(3).toString("hex");
      existing = await mongoose.models.ProductListing.findOne({
        slug: candidate,
        _id: { $ne: this._id },
      })
        .select("_id")
        .lean();
    }
    this.slug = candidate;
  }
});

const ProductListing =
  mongoose.models.ProductListing ||
  mongoose.model("ProductListing", productListingSchema);

export default ProductListing;
