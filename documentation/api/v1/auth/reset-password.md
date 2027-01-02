# Reset Password

## 1. API Name
Reset password
## 2. Endpoint URL and HTTP Method
`POST /api/v1/auth/reset-password`
## 3. Purpose
Uses a password-reset link token to set a new password.
## 4. Authentication
No login is required. A valid, unused, unexpired reset token is required.
## 5. Request
Header: `Content-Type: application/json`. Body: `token` (64-character hexadecimal token), `password`, and `confirmPassword`. Password must be 8–128 characters and include uppercase, lowercase, a number, and one of `@$!%*?&`.
## 6. Request Example
```json
{"token":"0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef","password":"NewPass1!","confirmPassword":"NewPass1!"}
```
## 7. Response Type
JSON.
## 8. Success Response
`200 OK`
```json
{"success":true,"message":"Password updated. You can now sign in with your new password."}
```
## 9. Error Responses
- `400` — invalid/missing token, missing password, mismatch, weak password, or expired/used link.
- `500` — password update failed.
## 10. Working Process
The route validates the body and password rules, hashes the supplied token and new password, then updates a user only when the token hash matches and expiry is in the future. Successful update removes reset-token fields, making the link single-use.

