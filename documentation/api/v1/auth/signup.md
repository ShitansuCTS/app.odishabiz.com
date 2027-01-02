# Signup

## 1. API Name
Signup
## 2. Endpoint URL and HTTP Method
`POST /api/v1/auth/signup`
## 3. Purpose
Creates a regular user account.
## 4. Authentication
No authentication is required. Signup always assigns role `user`; a submitted role is ignored.
## 5. Request
Header: `Content-Type: application/json`. Body fields: `name`, `email`, `password` (strings). Name must be 2–100 characters. Password must have at least 8 characters, uppercase and lowercase letters, a number, and one of `@$!%*?&`.
## 6. Request Example
```json
{"name":"A User","email":"person@example.com","password":"ExamplePass1!"}
```
## 7. Response Type
JSON. This route does not set a login cookie.
## 8. Success Response
`201 Created`
```json
{"success":true,"message":"Signup successful.","user":{"id":"65f000000000000000000001","name":"A User","email":"person@example.com","role":"user"}}
```
## 9. Error Responses
- `400` — required field missing, invalid name/email, or weak password.
- `409` — email already exists, including a duplicate-key race.
- `500` — unexpected failure. Invalid JSON currently reaches the generic `500` handler.
## 10. Working Process
The handler connects to MongoDB, validates and normalizes name/email, checks for an existing email, hashes the password with bcrypt, creates a `user` record, and returns only ID, name, email, and role.

