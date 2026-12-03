# StudyPath API: accounts

This is the contract the frontend expects from the backend for sign-in and
user lists. All calls go through `src/services/authService.ts`.

To connect a backend, set `VITE_API_BASE_URL` (for example
`https://api.studypath.uz`) in `.env` for local work and in the Vercel project
settings for production, then redeploy. Nothing else in the frontend has to
change. While the variable is empty, the site uses a built-in demo adapter that
keeps accounts in memory.

## General rules

- Base URL: the value of `VITE_API_BASE_URL`, without a trailing slash.
  All paths below are relative to it.
- Bodies are JSON (`Content-Type: application/json`). Responses are JSON too,
  except where `204 No Content` is noted.
- Every request is sent with `credentials: "include"`, so the browser sends
  cookies for the API domain.
- Authenticated requests carry `Authorization: Bearer <accessToken>`.
- Emails are compared case-insensitively. Store them in lower case.

### CORS

The site runs on `https://studypath-uz.vercel.app` (and `http://localhost:5173`
during development, `http://localhost:4173` for the preview build). Because
cookies are sent, the API must answer with:

```
Access-Control-Allow-Origin: <the exact site origin, not *>
Access-Control-Allow-Credentials: true
Access-Control-Allow-Headers: Content-Type, Authorization
Access-Control-Allow-Methods: GET, POST, PUT, PATCH, OPTIONS
```

### Tokens

| Token         | Where it lives                                    | Lifetime (suggested) |
| ------------- | ------------------------------------------------- | -------------------- |
| Access token  | Response body only. The frontend keeps it in memory, never in localStorage. | 15 minutes |
| Refresh token | `httpOnly`, `Secure`, `SameSite=None` cookie set by the API, scoped to `Path=/auth`. | 30 days with "remember me", otherwise a session cookie (no `Max-Age`) |

`SameSite=None; Secure` is needed because the API and the site live on
different domains. If both are served from one site (for example
`studypath.uz` and `api.studypath.uz`), `SameSite=Lax` is enough.

How the frontend uses them:

1. On page load it calls `POST /auth/refresh`. A `200` restores the session
   (then it calls `GET /auth/me`); a `401` means "guest".
2. When any request returns `401`, it calls `POST /auth/refresh` once and
   repeats the request with the new token. If the refresh also fails, the user
   is signed out on the client.
3. Passwords are only ever sent in request bodies and are never logged by the
   frontend. The backend must not log them either.

### Errors

Every error response uses this shape, with a matching HTTP status:

```json
{ "error": { "code": "INVALID_CREDENTIALS", "message": "Wrong email or password" } }
```

The frontend shows its own translated text for each `code`; `message` is only
for debugging.

| HTTP | `code`                | When                                                  |
| ---- | --------------------- | ----------------------------------------------------- |
| 400  | `VALIDATION_ERROR`    | Body is missing fields or a field is invalid          |
| 400  | `INVALID_TOKEN`       | Reset token unknown, used or expired                  |
| 401  | `INVALID_CREDENTIALS` | Login with a wrong email or password                  |
| 401  | `UNAUTHORIZED`        | No or expired access token, or no valid refresh cookie |
| 403  | `WRONG_PASSWORD`      | Current password is wrong when changing the password  |
| 409  | `EMAIL_TAKEN`         | Register with an email that already has an account    |
| 429  | `RATE_LIMITED`        | Too many attempts (rate-limit login, register, forgot) |

A request that cannot reach the server at all is shown as a network error.

## Objects

### User

```json
{
  "id": "6f1c2a9e",
  "name": "Dilnoza Karimova",
  "email": "dilnoza@example.com",
  "createdAt": "2026-09-01T10:15:00Z"
}
```

`createdAt` is optional (ISO 8601). Never include the password hash.

### Id list

Saved universities and the comparison list are lists of university ids as
used on the site (for example `mit`, `tuit`, `dtm-318`):

```json
{ "ids": ["mit", "tuit", "dtm-318"] }
```

The comparison list holds at most 3 ids; the favorites list has no fixed
limit (a cap of 500 is reasonable). Unknown ids should be kept, not rejected,
because the university list grows over time.

## Endpoints

### POST /auth/register

```json
{ "name": "Dilnoza Karimova", "email": "dilnoza@example.com", "password": "secret123" }
```

`201` → `{ "user": User }`. Errors: `VALIDATION_ERROR`, `EMAIL_TAKEN`.

Rules the frontend already checks (repeat them on the server): name 2–80
characters; valid email; password at least 8 characters with at least one
letter and one digit. Hash passwords with Argon2id or bcrypt.

After a successful sign-up the frontend immediately calls `POST /auth/login`
with the same email and password, so register does not need to set cookies.

### POST /auth/login

```json
{ "email": "dilnoza@example.com", "password": "secret123", "remember": true }
```

`200` → `{ "user": User, "accessToken": "eyJ..." }` and sets the refresh
cookie. With `remember: false` make the cookie a session cookie.
Errors: `INVALID_CREDENTIALS`, `RATE_LIMITED`.

### POST /auth/logout

No body. Revokes the refresh token and clears the cookie
(`Set-Cookie` with `Max-Age=0`). `204`. Must succeed even if the session has
already expired.

### POST /auth/refresh

No body; uses the refresh cookie. `200` → `{ "accessToken": "eyJ..." }`.
Rotating the refresh cookie on each call is recommended.
Errors: `401 UNAUTHORIZED` when the cookie is missing, expired or revoked.

### GET /auth/me

Authenticated. `200` → `{ "user": User }`.

### POST /auth/forgot-password

```json
{ "email": "dilnoza@example.com" }
```

`204` whether or not the email has an account (so the form cannot be used to
find out who is registered). If it does, email a link to:

```
https://studypath-uz.vercel.app/reset-password?token=<one-time token>
```

The token should expire after about 1 hour and work only once.
Errors: `VALIDATION_ERROR`, `RATE_LIMITED`.

### POST /auth/reset-password

```json
{ "token": "<token from the link>", "password": "newSecret456" }
```

`204`. Revoke the user's existing refresh tokens. Errors: `INVALID_TOKEN`,
`VALIDATION_ERROR`.

### GET /users/me/favorites · PUT /users/me/favorites

Authenticated.

- `GET` → `200 { "ids": [...] }`
- `PUT` with `{ "ids": [...] }` replaces the whole list → `200 { "ids": [...] }`

### GET /users/me/compare · PUT /users/me/compare

Same as favorites, with at most 3 ids (extra ids may be dropped or rejected
with `VALIDATION_ERROR`).

How the frontend syncs: guests keep both lists in localStorage. Right after
sign-in it reads the account lists, merges them with the guest lists (account
items first, no duplicates) and saves the result with `PUT`. After that every
change is sent with `PUT` (debounced by 400 ms).

## Two extra endpoints used by the profile page

These are not in the first draft of the contract but the profile page needs
them.

### PATCH /users/me

Authenticated. `{ "name": "New name" }` → `200 { "user": User }`.
Errors: `VALIDATION_ERROR`.

### PUT /users/me/password

Authenticated.

```json
{ "currentPassword": "secret123", "newPassword": "newSecret456" }
```

`204`. Errors: `WRONG_PASSWORD` (current password is wrong),
`VALIDATION_ERROR`. Revoking other sessions' refresh tokens is recommended.

## Checklist for the backend

- [ ] All endpoints above, with the error codes listed
- [ ] CORS with credentials for the site origins
- [ ] Refresh token in an `httpOnly; Secure` cookie, access token in the body
- [ ] Password hashing (Argon2id or bcrypt), no passwords in logs
- [ ] Rate limits on login, register and forgot-password
- [ ] Reset emails with one-time tokens that expire
- [ ] `VITE_API_BASE_URL` set in Vercel → redeploy
