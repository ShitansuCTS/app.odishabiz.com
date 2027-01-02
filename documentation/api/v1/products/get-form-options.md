# Get Product Form Options

## 1. API Name
Product listing form options
## 2. Endpoint URL and HTTP Method
`GET /api/v1/products/form-options`
## 3. Purpose
Provides active categories and states for the listing form, or districts for one selected state.
## 4. Authentication
Public. No authentication required.
## 5. Request
Optional query parameter `state`. If present, the response contains matching districts. If omitted, the response contains active categories and all states.
## 6. Request Example
```http
GET /api/v1/products/form-options?state=Odisha
```
## 7. Response Type
JSON.
## 8. Success Response
`200 OK` with state:
```json
{"success":true,"districts":[{"name":"Cuttack"},{"name":"Khordha"}]}
```
Without `state`, the response is `{ "success": true, "categories": [...], "states": [{"name":"..."}] }`. Category objects select `name`, `slug`, and `imageUrl`.
## 9. Error Responses
- `500` — `{ "success": false, "message": "Unable to load listing options." }`.
## 10. Working Process
When `state` is provided, the route looks up the state in the bundled India location data and maps districts to `{name}` objects. Otherwise it loads active categories from MongoDB and returns those with the bundled state list. An unknown state returns an empty `districts` array.

