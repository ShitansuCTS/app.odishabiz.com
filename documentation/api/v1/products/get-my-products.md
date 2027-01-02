# Get My Product Listings

## 1. API Name
My product listings
## 2. Endpoint URL and HTTP Method
`GET /api/v1/products/mine`
## 3. Purpose
Returns the signed-in user's own paginated listings.
## 4. Authentication
Requires a valid `token` cookie (`admin` or `user`). Results are always restricted to the current owner, including for admins.
## 5. Request
Optional query parameters: `page` (default 1), `limit` (default 10, capped at 100), `category` (ID, slug, or exact name), `status` (`active`, `pending`, `inactive`, or `all`), and `state`. No body.
## 6. Request Example
```http
GET /api/v1/products/mine?page=1&limit=10&status=pending&state=odisha
```
## 7. Response Type
JSON. Listings are sorted newest first; category/owner are not populated by this route.
## 8. Success Response
`200 OK`
```json
{"success":true,"listings":[{"_id":"65f000000000000000000020","title":"Example Catering","category":"65f000000000000000000010","status":"pending","owner":"65f000000000000000000001","createdAt":"2026-06-01T10:00:00.000Z","updatedAt":"2026-06-01T10:00:00.000Z"}],"total":1,"currentPage":1,"totalPages":1}
```
## 9. Error Responses
- `400` — invalid pagination, status, or state length.
- `401` — authentication required.
- `500` — listings could not be fetched.
## 10. Working Process
The route verifies the session, validates pagination and filters, starts with an owner filter for the session ID, resolves optional category, adds status/state filters, fetches the requested page and matching count, then returns pagination metadata.

