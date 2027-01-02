# Create Category

## 1. API Name
Create category
## 2. Endpoint URL and HTTP Method
`POST /api/v1/category`
## 3. Purpose
Creates a category for product listings.
## 4. Authentication
Requires a valid `token` cookie and the `admin` role.
## 5. Request
Send JSON or `multipart/form-data`. `name` is required text (1–120 characters after trimming). Optional: `order` (non-negative integer), `metaTitle` (up to 200 characters), `metaDescription` (up to 500), `isActive` (boolean; multipart also accepts `true`/`false`/`1`/`0`), and `image` (image file up to 5 MB).
## 6. Request Example
```json
{"name":"Food Services","order":2,"metaTitle":"Food Services","metaDescription":"Local food and catering businesses","isActive":true}
```
## 7. Response Type
JSON. The created category is in both `data.category` and top-level `category`.
## 8. Success Response
`201 Created`
```json
{"success":true,"message":"Category created.","data":{"category":{"_id":"65f000000000000000000010","name":"Food Services","slug":"food-services","order":2,"metaTitle":"Food Services","metaDescription":"Local food and catering businesses","isActive":true,"imageUrl":"https://cdn.example/category.png"}},"category":{"_id":"65f000000000000000000010","name":"Food Services","slug":"food-services","order":2,"metaTitle":"Food Services","metaDescription":"Local food and catering businesses","isActive":true,"imageUrl":"https://cdn.example/category.png"}}
```
## 9. Error Responses
- `400` — malformed/unsupported body, missing/invalid name, invalid order/metadata/active flag, or invalid image.
- `401` — authentication required.
- `403` — administrator access required.
- `409` — duplicate category name or slug.
- `500` — unexpected category failure.
## 10. Working Process
The controller verifies the admin cookie, parses JSON or multipart data, validates fields and image, checks name uniqueness, generates a unique slug from the name, optionally uploads the image, saves the category, and returns it. Failed saves clean up a newly uploaded image.

