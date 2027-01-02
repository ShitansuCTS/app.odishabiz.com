# Category APIs

Implemented under `/api/v1/category`. Browsing categories and fetching a category by slug are public. Creating, updating, and deleting categories require an authenticated administrator.

## Endpoints
- [List categories](./list-categories.md)
- [Create category](./create-category.md)
- [Get category by slug](./get-category-by-slug.md)
- [Update category](./update-category.md)
- [Delete category](./delete-category.md)

Category images can be uploaded as `image` in multipart form data (image file, maximum 5 MB). The list response adds `totalListings` to each category.

