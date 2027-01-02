# Forgot Password

## 1. API Name
Forgot password
## 2. Endpoint URL and HTTP Method
`POST /api/v1/auth/forgot-password`
## 3. Purpose
Requests a password-reset email for an account matching the supplied email address.
## 4. Authentication
No authentication is required.
## 5. Request
Header: `Content-Type: application/json`. Body: `email` string, at most 254 characters and in email format.
## 6. Request Example
```json
{"email":"person@example.com"}
```
## 7. Response Type
JSON. Email delivery uses the configured Resend integration.
## 8. Success Response
`200 OK` (same response whether or not an account matches)
```json
{"success":true,"message":"If an account matches that email, we will send a password reset link."}
```
## 9. Error Responses
- `400` — invalid JSON or email.
- `503` — mail/base URL configuration unavailable.
- `500` — request processing failed.
## 10. Working Process
The route normalizes and validates the email, checks mail configuration, and looks up the account. For a match, it creates a random token, stores only its SHA-256 hash with a 15-minute expiry, and emails the raw token in a reset URL. If delivery fails, the stored token is removed. The response does not reveal whether an account exists.

