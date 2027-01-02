# Product Listing APIs

Implemented under `/api/v1/products`. Session-protected listing operations use the `token` cookie. Admin-only operations are identified below; public listing routes only return active listings.

## Endpoints
- [Admin product search](./list-products-admin.md)
- [Create product listing](./create-product.md)
- [Get product listing](./get-product.md)
- [Update product listing](./update-product.md)
- [Delete product listing](./delete-product.md)
- [Product analytics](./get-product-analytics.md)
- [Listing form options](./get-form-options.md)
- [Sync Google ratings](./sync-google-ratings.md)
- [My listings](./get-my-products.md)
- [Public listings by category and district](./get-public-products.md)
- [Public listings by category path](./get-public-products-by-category.md)

## Listing fields
The product model stores title, description, category, generated slug, email, phone, address (`district`, `state`, `pincode`), social links (`facebook`, `instagram`, `twitter`, `linkedin`, `website`), image URL/storage ID, Google Place ID/rating/review count/last-updated date, status (`active`, `pending`, `inactive`), owner, and timestamps. Some fields are populated or added only by particular endpoints.

