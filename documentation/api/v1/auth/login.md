# Login

## 1. API Name
Login
## 2. Endpoint URL and HTTP Method
`POST /api/v1/auth/login`
## 3. Purpose
Checks the email and password, then starts a signed-in session.
## 4. Authentication
No existing session is required. The account must have the `admin` or `user` role.
## 5. Request
Header: `Content-Type: application/json`. Body: `email` (string), `password` (string), optional `remember` (boolean; only literal `true` enables the longer session).
## 6. Request Example
```json
{"email":"person@example.com","password":"ExamplePass1!","remember":true}
```
## 7. Response Type
JSON. Success also sets an HTTP-only `token` cookie, valid for one day or 30 days when `remember` is `true`.
## 8. Success Response
`200 OK`
```json
{"success":true,"message":"Login successful.","user":{"id":"65f000000000000000000001","name":"A User","email":"person@example.com","role":"user"}}
```
## 9. Error Responses
- `400` — malformed JSON, missing credentials, or invalid email.
- `401` — credentials are incorrect or role is unsupported.
- `500` — JWT configuration is missing or sign-in failed.
Errors use `{ "success": false, "message": "..." }`.
## 10. Working Process
The handler normalizes the email, validates input, finds the user, compares the password with its bcrypt hash, signs a JWT containing user ID and role, and returns safe user fields while setting the cookie.

