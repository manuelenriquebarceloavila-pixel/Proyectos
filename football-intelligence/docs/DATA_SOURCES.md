# Fuentes de datos y cobertura

## Adaptadores disponibles
Los adaptadores iniciales consultan fixtures por fecha y normalizan una parte del esquema común:
- API-Football: endpoint de fixtures; autenticación mediante `API_FOOTBALL_KEY`.
- Football-Data.org: endpoint v4 de matches; autenticación mediante `FOOTBALL_DATA_TOKEN`.
- TheSportsDB: endpoint eventsday por fecha; autenticación mediante `THESPORTSDB_API_KEY`.

## Configuración
Copiar las variables desde `.env.example`. No guardar claves en GitHub. Un proveedor sin clave no se registra en `configuredProviders()`.

## Cobertura y límites
Los campos disponibles varían por proveedor, competición, temporada y plan contratado. Un valor ausente se conserva como `null`; no se inventan xG, lesiones, árbitros, alineaciones, cuotas ni eventos.

El endpoint de TheSportsDB se consulta por día y el adaptador limita el rango a siete días por llamada. Para sincronizaciones amplias, ejecutar lotes pequeños y aplicar rate limiting.

## Fechas
Las consultas reciben fechas ISO `YYYY-MM-DD`. Los timestamps del dominio se almacenan en UTC. La presentación debe convertirlos a la zona horaria solicitada por el usuario.

## Próximo trabajo
- Persistir el payload original y el mapeo de IDs externos.
- Resolver duplicados de equipos y competiciones entre proveedores.
- Implementar rate limits, reintentos con backoff y sincronización incremental.
- Añadir fixtures de contrato con respuestas anonimizadas de cada proveedor.
