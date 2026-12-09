# API HTTP

Base local: `http://localhost:4000`

## Health
`GET /health` — liveness check for the API process.

## Fixtures
`GET /api/fixtures?dateFrom=YYYY-MM-DD&dateTo=YYYY-MM-DD`

- `dateFrom` requerido.
- `dateTo` opcional; si se omite, usa `dateFrom`.
- Rango ISO inclusivo.
- Respuesta: `fixtures`, `providersQueried`, `providersFailed`, `partial`.
- HTTP 503 si no hay proveedores configurados.
- HTTP 502 si todos los proveedores configurados fallan.
- HTTP 200 con `partial: true` si al menos un proveedor responde.

Los errores por proveedor no exponen mensajes internos al cliente. Los payloads originales se conservan en la respuesta normalizada para facilitar el proceso de persistencia y depuración; en producción se debe limitar su exposición mediante una capa de DTO pública.
