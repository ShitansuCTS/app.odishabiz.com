# API v1 Documentation

This reference documents the API routes currently implemented in `src/app/api/v1`. It describes the handlers and response shapes in source code; it does not define new endpoints.

## Modules
- [Authentication](./auth/README.md) — login, signup, session, logout, and password recovery.
- [Categories](./category/README.md) — browse and administer listing categories.
- [Products](./products/README.md) — administer, browse, and retrieve product listings.

There is currently no separate `/api/v1/users` route. User records are managed through authentication and product/category operations documented here.

## Conventions
- Base path: `/api/v1`.
- Responses are JSON unless stated otherwise.
- Authenticated routes read the `token` HTTP-only cookie set by login. Send it with same-origin requests; JavaScript cannot read it.
- Errors generally use `{ "success": false, "message": "..." }`.
- Product pagination defaults to `page=1&limit=10`; the maximum effective limit is 100.
- Category and product image uploads use `multipart/form-data` with an `image` file field and accept images up to 5 MB.

## Endpoint index
| Module | Method | Endpoint | Documentation |
| --- | --- | --- | --- |
| Auth | POST | `/auth/login` | [Login](./auth/login.md) |
| Auth | POST | `/auth/signup` | [Signup](./auth/signup.md) |
| Auth | POST | `/auth/logout` | [Logout](./auth/logout.md) |
| Auth | GET | `/auth/session` | [Get session](./auth/session.md) |
| Auth | POST | `/auth/forgot-password` | [Forgot password](./auth/forgot-password.md) |
| Auth | POST | `/auth/reset-password` | [Reset password](./auth/reset-password.md) |
| Categories | GET | `/category` | [List categories](./category/list-categories.md) |
| Categories | POST | `/category` | [Create category](./category/create-category.md) |
| Categories | GET | `/category/slug/{slug}` | [Get category by slug](./category/get-category-by-slug.md) |
| Categories | PUT | `/category/{id}` | [Update category](./category/update-category.md) |
| Categories | DELETE | `/category/{id}` | [Delete category](./category/delete-category.md) |
| Products | GET | `/products` | [Admin product search](./products/list-products-admin.md) |
| Products | POST | `/products` | [Create product listing](./products/create-product.md) |
| Products | GET | `/products/{identifier}` | [Get product listing](./products/get-product.md) |
| Products | PUT | `/products/{identifier}` | [Update product listing](./products/update-product.md) |
| Products | DELETE | `/products/{identifier}` | [Delete product listing](./products/delete-product.md) |
| Products | GET | `/products/analytics` | [Product analytics](./products/get-product-analytics.md) |
| Products | GET | `/products/form-options` | [Listing form options](./products/get-form-options.md) |
| Products | POST | `/products/google-ratings/sync` | [Sync Google ratings](./products/sync-google-ratings.md) |
| Products | GET | `/products/mine` | [My listings](./products/get-my-products.md) |
| Products | GET | `/products/public` | [Public listings by category and district](./products/get-public-products.md) |
| Products | GET | `/products/public/{slug}` | [Public listings by category path](./products/get-public-products-by-category.md) |

