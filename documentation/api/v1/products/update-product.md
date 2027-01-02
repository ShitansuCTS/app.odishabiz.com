# Update Product Listing

## 1. API Name
Update product listing
## 2. Endpoint URL and HTTP Method
`PUT /api/v1/products/{identifier}`
## 3. Purpose
Updates an existing listing by ID or slug.
## 4. Authentication
Requires a valid `token` cookie. Only the listing owner or an admin can update it. Only admins can update `status` and Google fields.
## 5. Request
Path `identifier`: ID or slug, 1–200 characters. Send JSON or multipart form data. Supported fields: `title`, `description`, `category`, `email`, `phone`, `address` object (`district`, `state`, `pincode`), `socialMedia` object (`facebook`, `instagram`, `twitter`, `linkedin`, `website`), and multipart `image` (image, max 5 MB). Omitted core fields retain current values. Admin-only fields: `status` (`active`, `pending`, `inactive`), `googlePlaceId`, `googleRating`, `googleReviewsCount`, `googleLastUpdated`.
## 6. Request Example
```json
{"title":"Example Catering and Events","address":{"district":"Cuttack","state":"Odisha","pincode":"753001"},"status":"active","googleRating":4.5,"googleReviewsCount":120}
```
## 7. Response Type
JSON. The updated listing is returned with populated category.
## 8. Success Response
`200 OK`
```json
{"success":true,"message":"Product listing updated successfully.","listing":{"_id":"65f000000000000000000020","title":"Example Catering and Events","category":{"_id":"65f000000000000000000010","name":"Food Services","slug":"food-services","imageUrl":"https://cdn.example/category.png"},"slug":"example-catering-and-events","status":"active","googleRating":4.5,"googleReviewsCount":120}}
```
## 9. Error Responses
- `400` — invalid identifier/body/fields/image/category or invalid model data.
- `401` — authentication required.
- `403` — caller is not owner/admin.
- `404` — listing not found.
- `500` — update failed.
## 10. Working Process
The route checks session and ownership, parses the body, merges supplied core fields with stored values, validates the merged listing and active category, validates optional admin fields, optionally uploads a replacement image, saves changes, then removes the old stored image after a successful replacement.

