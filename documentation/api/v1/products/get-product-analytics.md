# Get Product Listing Analytics

## 1. API Name
Product listing analytics
## 2. Endpoint URL and HTTP Method
`GET /api/v1/products/analytics`
## 3. Purpose
Returns listing counts grouped by category, state, district, and status.
## 4. Authentication
Requires a valid `token` cookie. Admins see all listings; regular users see only their own.
## 5. Request
No parameters or body.
## 6. Request Example
```http
GET /api/v1/products/analytics
```
## 7. Response Type
JSON. The current handler wraps its analytics object under `data.data`.
## 8. Success Response
`200 OK`
```json
{"success":true,"data":{"data":{"totalListings":2,"byCategory":[{"category":{"_id":"65f000000000000000000010","name":"Food Services","slug":"food-services"},"count":2}],"byState":[{"_id":"odisha","count":2}],"byDistrict":[{"_id":"cuttack","count":2}],"byStatus":[{"_id":"pending","count":2}],"role":"user"}}}
```
## 9. Error Responses
- `401` — authentication required.
- `500` — analytics could not be fetched.
## 10. Working Process
The route verifies the session, scopes the aggregation to the user unless role is admin, counts total listings and groups by category/state/district/status, loads category names and slugs, then returns the aggregate data.

