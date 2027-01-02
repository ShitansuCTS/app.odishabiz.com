# List Categories

## 1. API Name
List categories
## 2. Endpoint URL and HTTP Method
`GET /api/v1/category`
## 3. Purpose
Returns categories ordered by configured order and then creation time, with the number of listings in each category.
## 4. Authentication
Public. No authentication required.
## 5. Request
Optional query parameter `activeOnly=true` restricts results to active categories. Other values do not enable this filter. No body.
## 6. Request Example
```http
GET /api/v1/category?activeOnly=true
```
## 7. Response Type
JSON; categories are provided at both `data.categories` and the top-level `categories` field.
## 8. Success Response
`200 OK`
```json
{"success":true,"message":"Categories fetched.","data":{"categories":[{"_id":"65f000000000000000000010","name":"Food Services","slug":"food-services","metaTitle":"","metaDescription":"","imageUrl":"https://cdn.example/category.png","isActive":true,"order":0,"totalListings":12}]},"categories":[{"_id":"65f000000000000000000010","name":"Food Services","slug":"food-services","metaTitle":"","metaDescription":"","imageUrl":"https://cdn.example/category.png","isActive":true,"order":0,"totalListings":12}]}
```
## 9. Error Responses
- `500` — category query failed: `{ "success": false, "message": "Unable to complete the category request." }`.
## 10. Working Process
The controller reads `activeOnly`, loads matching categories sorted by `order` and `createdAt`, counts product listings grouped by category, adds `totalListings` (zero when none), and returns the result without caching.

