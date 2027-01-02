# Get Category by Slug

## 1. API Name
Get category by slug
## 2. Endpoint URL and HTTP Method
`GET /api/v1/category/slug/{slug}`
## 3. Purpose
Returns a category matching its URL slug.
## 4. Authentication
Public. No authentication required.
## 5. Request
Path parameter `slug` is required and limited to 160 characters. No body.
## 6. Request Example
```http
GET /api/v1/category/slug/food-services
```
## 7. Response Type
JSON. The category is available at both `data.category` and top-level `category`.
## 8. Success Response
`200 OK`
```json
{"success":true,"data":{"category":{"_id":"65f000000000000000000010","name":"Food Services","slug":"food-services","isActive":true,"order":2,"imageUrl":"https://cdn.example/category.png"}},"category":{"_id":"65f000000000000000000010","name":"Food Services","slug":"food-services","isActive":true,"order":2,"imageUrl":"https://cdn.example/category.png"}}
```
## 9. Error Responses
- `400` — empty, invalid, or overlong slug.
- `404` — category not found.
- `500` — category query failed.
## 10. Working Process
The route passes the slug to the category controller, which validates it, lowercases it for lookup, queries the category record, and returns the category or a not-found response.

