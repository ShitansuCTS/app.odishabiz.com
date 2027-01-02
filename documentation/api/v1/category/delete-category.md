# Delete Category

## 1. API Name
Delete category
## 2. Endpoint URL and HTTP Method
`DELETE /api/v1/category/{id}`
## 3. Purpose
Deletes a category that has no product listings.
## 4. Authentication
Requires a valid `token` cookie and the `admin` role.
## 5. Request
Path parameter `id` is the category MongoDB ID. No body.
## 6. Request Example
```http
DELETE /api/v1/category/65f000000000000000000010
```
## 7. Response Type
JSON.
## 8. Success Response
`200 OK`
```json
{"success":true,"message":"Category deleted.","data":{"deleted":{"id":"65f000000000000000000010","slug":"food-services"}}}
```
## 9. Error Responses
- `400` — invalid category ID.
- `401` — authentication required.
- `403` — administrator access required.
- `404` — category not found.
- `409` — category contains one or more listings; deletion is blocked.
- `500` — unexpected category failure.
## 10. Working Process
The controller verifies admin access, validates and loads the category, counts product listings referencing it, rejects deletion when the count is nonzero, otherwise deletes the category and attempts to remove its stored image.

