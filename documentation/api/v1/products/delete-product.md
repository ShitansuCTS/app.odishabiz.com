# Delete Product Listing

## 1. API Name
Delete product listing
## 2. Endpoint URL and HTTP Method
`DELETE /api/v1/products/{identifier}`
## 3. Purpose
Deletes one listing by ID or slug.
## 4. Authentication
Requires a valid `token` cookie. Only the listing owner or an admin can delete it.
## 5. Request
Path `identifier`: ID or slug, 1–200 characters. No body.
## 6. Request Example
```http
DELETE /api/v1/products/65f000000000000000000020
```
## 7. Response Type
JSON.
## 8. Success Response
`200 OK`
```json
{"success":true,"message":"Product listing deleted successfully.","deletedListing":{"id":"65f000000000000000000020","slug":"example-catering"}}
```
## 9. Error Responses
- `400` — invalid identifier.
- `401` — authentication required.
- `403` — caller is not owner/admin.
- `404` — listing not found.
- `500` — delete failed.
## 10. Working Process
The route verifies the session, finds the listing by ID or slug, checks owner/admin permission, deletes the database record, and attempts to delete its stored image.

