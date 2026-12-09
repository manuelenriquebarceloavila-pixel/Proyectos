# PostgreSQL y migraciones

## Esquema
La migración inicial crea catálogos de proveedores, competiciones, equipos, jugadores, estadios, temporadas, partidos, eventos, estadísticas, cuotas, predicciones y registros de sincronización.

## Aplicar migración
Desde `football-intelligence/`:
1. Configurar `DATABASE_URL`.
2. Instalar dependencias con `npm install`.
3. Ejecutar `npm run db:migrate --workspace @football-intelligence/api`.

El runner aplica el SQL inicial en una transacción. La migración usa `IF NOT EXISTS` y puede repetirse en el entorno inicial. Antes de producción se añadirá un registro de versiones de migración y un mecanismo de bloqueo para despliegues concurrentes.

## Conexiones
La API usa un pool con límite configurable por `DB_POOL_MAX`. En producción, usar credenciales gestionadas por el proveedor, rotación de secretos, TLS según la configuración de PostgreSQL y backups automáticos verificados.

No usar las credenciales de ejemplo de Docker en un entorno público.
