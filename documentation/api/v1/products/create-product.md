# Create Product Listing

## 1. API Name
Create product listing
## 2. Endpoint URL and HTTP Method
`POST /api/v1/products`
## 3. Purpose
Creates a product listing for the signed-in user.
## 4. Authentication
Requires a valid `token` cookie (`admin` or `user`). The listing owner is taken from the session.
## 5. Request
Send JSON or multipart form data. Required: `title`, `description`, `category` (ID, slug, or exact name), `email`, `phone` (at least 6 chars), and `address` with `district`, `state`, and `pincode` (at least 3 chars). Optional `socialMedia` object supports `facebook`, `instagram`, `twitter`, `linkedin`, `website`. Multipart additionally accepts one `image` file (image, max 5 MB). Category must exist and be active. New listings are always `pending`; submitted status is not used.
## 6. Request Example
```json
{"title":"Example Catering","description":"Local catering service","category":"food-services","email":"hello@example.com","phone":"1234567890","address":{"district":"Cuttack","state":"Odisha","pincode":"753001"},"socialMedia":{"website":"https://example.com"}}
```
## 7. Response Type
JSON. Created listing includes populated category and owner.
## 8. Success Response
`201 Created`
```json
{"success":true,"message":"Product listing created.","listing":{"_id":"65f000000000000000000020","title":"Example Catering","description":"Local catering service","category":{"_id":"65f000000000000000000010","name":"Food Services","slug":"food-services","imageUrl":"https://cdn.example/category.png"},"slug":"example-catering","email":"hello@example.com","phone":"1234567890","address":{"district":"Cuttack","state":"Odisha","pincode":"753001"},"socialMedia":{"website":"https://example.com"},"status":"pending","owner":{"name":"A User","email":"person@example.com"},"createdAt":"2026-06-01T10:00:00.000Z","updatedAt":"2026-06-01T10:00:00.000Z"}}
```
## 9. Error Responses
- `400` — malformed/unsupported body, required-field validation failure, invalid image, or missing/inactive category.
- `401` — authentication required.
- `503` — image storage is not configured when an image is submitted.
- `500` — create/upload/database failure.
## 10. Working Process
The handler verifies the session, parses JSON or multipart input, validates required fields and image, connects to MongoDB, resolves an active category, optionally uploads the image, attempts Google Place ID lookup, creates a pending listing with the session user as owner, and returns the populated record.

