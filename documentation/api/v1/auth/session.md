# Get Current Session

## 1. API Name
Get current session
## 2. Endpoint URL and HTTP Method
`GET /api/v1/auth/session`
## 3. Purpose
Checks whether the current `token` cookie is valid and returns its user ID and role.
## 4. Authentication
Requires a valid `token` cookie. Supported roles are `admin` and `user`.
## 5. Request
No body. Send the `token` cookie (normally automatic for same-origin requests).
## 6. Request Example
```http
GET /api/v1/auth/session
Cookie: token=<signed-jwt>
```
## 7. Response Type
JSON.
## 8. Success Response
`200 OK`
```json
{"success":true,"authenticated":true,"user":{"id":"65f000000000000000000001","role":"user"}}
```
## 9. Error Responses
- `401` — missing, expired, invalid, or unsupported token. A present invalid cookie is deleted.
## 10. Working Process
The route reads the cookie, verifies the JWT signature and expiry, checks its ID and role claims, and returns the verified session claims.

