# Search Product Listings (Admin)

## 1. API Name
Admin product listing search
## 2. Endpoint URL and HTTP Method
`GET /api/v1/products`
## 3. Purpose
Returns a paginated admin listing table with optional filters.
## 4. Authentication
Requires a valid `token` cookie and the `admin` role.
## 5. Request
Optional query parameters: `page` (positive integer, default 1), `limit` (positive integer, default 10, capped at 100), `category` (ID, slug, or exact category name), `status` (`active`, `pending`, `inactive`, or `all`), `state`, `search` (product title, max 100 chars), `date` (`YYYY-MM-DD`, UTC day). No body.
## 6. Request Example
```http
GET /api/v1/products?page=1&limit=20&category=food-services&status=active&search=catering&date=2026-06-01
```
## 7. Response Type
JSON. `category` and `owner` are populated with selected fields.
## 8. Success Response
`200 OK`
```json
{"success":true,"listings":[{"_id":"65f000000000000000000020","title":"Example Catering","description":"Catering service","category":{"_id":"65f000000000000000000010","name":"Food Services","slug":"food-services","imageUrl":"https://cdn.example/category.png"},"email":"hello@example.com","phone":"1234567890","address":{"district":"Cuttack","state":"Odisha","pincode":"753001"},"status":"active","owner":{"name":"A User","email":"person@example.com"},"createdAt":"2026-06-01T10:00:00.000Z","updatedAt":"2026-06-01T10:00:00.000Z"}],"total":1,"currentPage":1,"totalPages":1}
```
## 9. Error Responses
- `400` — invalid pagination, status, state/search length, or date format/value.
- `401` — authentication required.
- `403` — administrator access required.
- `500` — listings could not be fetched.
## 10. Working Process
The handler checks the session and admin role, validates query filters, resolves category values, builds a MongoDB filter, applies title search and UTC date range when supplied, then fetches and counts matching listings with category and owner population.

