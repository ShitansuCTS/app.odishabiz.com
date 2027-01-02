# Update Category

## 1. API Name
Update category
## 2. Endpoint URL and HTTP Method
`PUT /api/v1/category/{id}`
## 3. Purpose
Updates one or more category fields.
## 4. Authentication
Requires a valid `token` cookie and the `admin` role.
## 5. Request
Path parameter `id` is the category MongoDB ID. Send JSON or multipart form data with at least one field: `name` (1–120 characters), `order` (non-negative integer), `metaTitle` (max 200), `metaDescription` (max 500), `isActive` (boolean), or `image` (image file up to 5 MB). Omitted fields remain unchanged.
## 6. Request Example
```json
{"name":"Catering Services","isActive":true}
```
## 7. Response Type
JSON. The updated category is available in `data.category` and top-level `category`.
## 8. Success Response
`200 OK`
```json
{"success":true,"message":"Category updated.","data":{"category":{"_id":"65f000000000000000000010","name":"Catering Services","slug":"catering-services","order":2,"metaTitle":"Food Services","metaDescription":"Local food and catering businesses","isActive":true,"imageUrl":"https://cdn.example/category.png"}},"category":{"_id":"65f000000000000000000010","name":"Catering Services","slug":"catering-services","order":2,"metaTitle":"Food Services","metaDescription":"Local food and catering businesses","isActive":true,"imageUrl":"https://cdn.example/category.png"}}
```
## 9. Error Responses
- `400` — invalid ID, body, field value, image, or no update fields supplied.
- `401` — authentication required.
- `403` — administrator access required.
- `404` — category not found.
- `409` — category name or slug already exists.
- `500` — unexpected category failure.
## 10. Working Process
The controller verifies admin access, parses and validates the submitted fields, verifies the ID and record, checks name uniqueness if renamed, generates a new unique slug when the name changes, applies only supplied fields, optionally uploads a replacement image, saves, and cleans up the previous image after success.

