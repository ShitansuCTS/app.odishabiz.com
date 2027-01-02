# Logout

## 1. API Name
Logout
## 2. Endpoint URL and HTTP Method
`POST /api/v1/auth/logout`
## 3. Purpose
Clears the browser session cookie.
## 4. Authentication
No valid session is required; the cookie is cleared even when already signed out.
## 5. Request
No body or special headers. Include same-origin cookies when available.
## 6. Request Example
```http
POST /api/v1/auth/logout
```
## 7. Response Type
JSON and a `Set-Cookie` header that expires the `token` cookie.
## 8. Success Response
`200 OK`
```json
{"success":true,"message":"You have been signed out."}
```
## 9. Error Responses
The handler defines no application-level error response; it returns success after clearing the cookie.
## 10. Working Process
The route creates a success response and sets the `token` cookie to an empty value with zero max age and the configured cookie options.

