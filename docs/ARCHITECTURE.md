# Architecture notes

## Data model

**User** - `name`, `email` (unique, lowercase), `passwordHash` (`select: false`, so it is never loaded or returned unless explicitly requested at login).

**Incident** - `title`, `description`, `service`, `severity` (`low|medium|high|critical`), `status` (`open|investigating|resolved`), `createdBy` and `assignee` (references to User), `resolvedAt`, and an embedded `timeline` array.

Timeline entries are *embedded* rather than a separate collection: they are always read together with their incident, never queried alone, and stay small.

Indexes: `status`, `severity` and `createdAt` (descending) support the list filters and default sort.

## Status workflow

```
open <-> investigating
  \         /
   v       v
    resolved --> open (reopen)
```

Rules live in `Incident.TRANSITIONS`. The status endpoint checks them, sets `resolvedAt` when resolving (and clears it on reopen), and appends a `status_change` timeline entry automatically. The UI only shows the buttons for allowed moves, but the server is the source of truth.

## Security decisions

- Passwords hashed with bcrypt; login returns the same message for unknown email and wrong password.
- JWT in the `Authorization: Bearer` header; the middleware re-loads the user on every request, so deleted users lose access immediately.
- All input validated by Zod before reaching controllers; unknown fields are stripped.
- Search text is regex-escaped to prevent regex injection.
- Helmet security headers, CORS limited to the client origin, a request body size limit, and rate limiting on login/register.
- Error responses never include stack traces outside development.

## Error handling

Controllers throw `ApiError` (or let library errors bubble up). One handler in `middleware/error.js` converts them: Zod/Mongoose validation → 400 with field details, bad ObjectId → 400, duplicate key → 409, auth failures → 401, ownership failures → 403, unknown id → 404, anything else → 500 with a generic message.

## Frontend

- `AuthContext` restores the session from the saved token on load and logs out automatically if the API reports the token is invalid.
- `api.js` is the only place that calls `fetch`; pages never build URLs or headers.
- The incident list debounces search input and ignores out-of-date responses.
- In development Vite proxies `/api` to the Express server, so no CORS configuration is needed locally.
