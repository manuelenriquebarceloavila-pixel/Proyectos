# PostgreSQL y migraciones

## Esquema
- `001_initial_schema.sql`: proveedores, competiciones, equipos, jugadores, estadios, temporadas, partidos, eventos, estadísticas, cuotas, predicciones y sincronizaciones.
- `002_personal_betting_workspace.sql`: settings privados, bankroll e historial personal.
- `003_fixture_identity_and_analysis.sql`: índices de identidad, ratings Elo y métricas de evaluación.

## Aplicar migraciones
Desde `football-intelligence/`:
```bash
npm install
npm run db:migrate --workspace @football-intelligence/api
```
El runner registra versiones aplicadas en `schema_migrations`, usa transacciones y un advisory lock para evitar ejecuciones concurrentes. Docker Compose ejecuta el servicio `migrate` antes de iniciar la API.

## Persistencia
Los equipos, competiciones y estadios se normalizan por nombre en minúsculas y se almacenan IDs externos por proveedor en `provider_entities`. Las coincidencias por nombre no son una identidad oficial: los homónimos y diferencias de alias pueden requerir reconciliación manual. Los fixtures se deduplican por equipos local/visitante y kickoff cuando ese dato está disponible.

## Conexiones
La API usa un pool configurable con `DB_POOL_MAX`. En despliegue, usar credenciales privadas, TLS, rotación de secretos y backups verificados. No usar credenciales Docker de ejemplo en un entorno público.
