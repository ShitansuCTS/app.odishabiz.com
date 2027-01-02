# Get Product Listing

## 1. API Name
Get product listing
## 2. Endpoint URL and HTTP Method
`GET /api/v1/products/{identifier}`
## 3. Purpose
Returns one listing identified by MongoDB ID or slug.
## 4. Authentication
Active listings are public. An inactive or pending listing is returned only to its owner or an admin. Otherwise the route responds as not found.
## 5. Request
Path parameter `identifier` is an ID or slug and must be 1–200 characters. No body.
## 6. Request Example
```http
GET /api/v1/products/example-catering
```
## 7. Response Type
JSON. The listing's category is populated with `name`, `slug`, and `imageUrl`.
## 8. Success Response
`200 OK`
```json
{"success":true,"listing":{"_id":"65f000000000000000000020","title":"Example Catering","description":"Local catering service","category":{"_id":"65f000000000000000000010","name":"Food Services","slug":"food-services","imageUrl":"https://cdn.example/category.png"},"slug":"example-catering","email":"hello@example.com","phone":"1234567890","address":{"district":"Cuttack","state":"Odisha","pincode":"753001"},"socialMedia":{"website":"https://example.com"},"imageUrl":"https://cdn.example/listing.png","googlePlaceId":"example-place-id","status":"active","owner":"65f000000000000000000001","createdAt":"2026-06-01T10:00:00.000Z","updatedAt":"2026-06-01T10:00:00.000Z"}}
```
## 9. Error Responses
- `400` — invalid identifier.
- `404` — listing does not exist or is not visible to caller.
- `500` — fetch failed.
## 10. Working Process
The route validates the identifier, queries by ObjectId when valid or by lowercased slug otherwise, populates category details, then checks visibility. Active listings are public; non-active listings require owner/admin access.

