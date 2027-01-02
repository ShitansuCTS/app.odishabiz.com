# Sync Google Ratings

## 1. API Name
Sync Google ratings
## 2. Endpoint URL and HTTP Method
`POST /api/v1/products/google-ratings/sync`
## 3. Purpose
Refreshes Google rating and review totals for a limited batch of stale listings with a Google Place ID.
## 4. Authentication
Requires a valid `token` cookie and the `admin` role.
## 5. Request
No body or parameters. Requires Google API configuration on the server.
## 6. Request Example
```http
POST /api/v1/products/google-ratings/sync
```
## 7. Response Type
JSON.
## 8. Success Response
`200 OK`
```json
{"success":true,"updatedNow":3,"total":10,"updated":7,"pending":3}
```
## 9. Error Responses
- `401` — authentication required.
- `403` — administrator access required.
- `503` — Google rating sync is not configured.
- `500` — sync operation failed.
## 10. Working Process
The route checks admin access and configuration, counts listings with place IDs and those updated within 30 days, selects up to 20 stale records, requests rating and review total from Google Places for each, stores successful results and update timestamps, and returns the run counts. Individual lookup failures are skipped.

