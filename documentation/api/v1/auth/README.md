# Authentication APIs

Implemented under `/api/v1/auth`. Login stores a signed JWT in an HTTP-only `token` cookie. Signup creates a regular `user` account; it does not accept a client-selected role.

## Endpoints
- [Login](./login.md) — verify credentials and set the session cookie.
- [Signup](./signup.md) — create a regular user account.
- [Logout](./logout.md) — clear the session cookie.
- [Get session](./session.md) — validate the current cookie and return session identity.
- [Forgot password](./forgot-password.md) — send a short-lived reset link when an account matches.
- [Reset password](./reset-password.md) — validate a reset token and replace the password.

