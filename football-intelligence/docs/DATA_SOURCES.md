# Fuentes de datos y cobertura

## Adaptadores
- API-Football: fixtures por fecha, clave `API_FOOTBALL_KEY`.
- Football-Data.org: partidos v4, token `FOOTBALL_DATA_TOKEN`.
- TheSportsDB: eventos diarios, clave `THESPORTSDB_API_KEY`.

## Sincronización y persistencia
`GET /api/fixtures?dateFrom=YYYY-MM-DD&dateTo=YYYY-MM-DD` consulta proveedores configurados, limita el rango a 31 días y persiste los resultados cuando PostgreSQL está disponible y las migraciones se aplicaron. TheSportsDB procesa internamente ventanas de hasta siete días. La persistencia registra IDs externos por proveedor y resuelve entidades comunes por nombre normalizado; la coincidencia de nombres no es una identidad oficial y requiere revisión cuando hay homónimos.

## Históricos y análisis
`GET /api/analysis/teams?q=...` busca equipos persistidos.
`GET /api/analysis/teams/:id/form?window=5|10|20` devuelve forma reciente de partidos finalizados.
`GET /api/analysis/fixtures/:id/prediction?window=5|10|20` calcula una línea base Poisson cuando existen al menos cinco partidos históricos por equipo.

El modelo actual usa goles observados y un ajuste simple de localía. No es xG, no controla la fuerza de los rivales, la calidad de las competiciones, las plantillas, lesiones, suspensiones ni alineaciones. Se marca como no calibrado y no se debe usar como señal autónoma para apostar.

## Límites
Los campos disponibles dependen del proveedor, competición, temporada y cuota gratuita. Los valores ausentes permanecen nulos. No se inventan xG, lesiones, alineaciones, cuotas ni estadísticas. Las claves nunca se guardan en el frontend ni en Git.

## Próximas mejoras
- Resolver entidades mediante IDs oficiales/alias revisados.
- Sincronización incremental con rate limits, reintentos y backoff.
- Importar temporadas históricas desde endpoints y licencias permitidas.
- Calibración temporal, Brier score, log loss y backtesting antes de exponer value bets.
