# Get Public Listings by Category Path

## 1. API Name
Public product listings by category path
## 2. Endpoint URL and HTTP Method
`GET /api/v1/products/public/{slug}`
## 3. Purpose
Runs the public category-and-district listing query using the category slug from the path.
## 4. Authentication
Public. Only active listings are included.
## 5. Request
Path parameter `slug` is passed as the category value. Required query parameter: `district`. Optional: `page` and `limit` (default 1 and 10, maximum effective limit 100). No body.
## 6. Request Example
```http
GET /api/v1/products/public/food-services?district=Cuttack&page=1&limit=10
```
## 7. Response Type
JSON with the same structure as [public listings by category and district](./get-public-products.md): `mainListings`, `related`, `otherListings`, `total`, `currentPage`, and `totalPages`.
## 8. Success Response
`200 OK`
```json
{"success":true,"mainListings":[],"related":[],"otherListings":[],"total":0,"currentPage":1,"totalPages":0}
```
## 9. Error Responses
- `400` — invalid pagination, missing district, or category/district value too long.
- `500` — public listings could not be fetched.
## 10. Working Process
The route reads the path slug and delegates to the same handler as `/products/public`, forcing the path slug as the category filter. District filtering, pagination, visibility, sorting, suggestions, and response shape are otherwise the same.

