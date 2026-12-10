# API HTTP

Base local: `http://localhost:4000`. Todas las rutas de datos requieren `x-app-access-key` con el secreto configurado en `APP_ACCESS_KEY`. `/health` y `/ready` son comprobaciones de servicio.

## Salud
- `GET /health`: liveness.
- `GET /ready`: readiness y comprobación de PostgreSQL.

## Sincronización
- `POST /api/private/sync`: sincroniza proveedores configurados y persiste fixtures.
- Body: `{"dateFrom":"YYYY-MM-DD","dateTo":"YYYY-MM-DD"}`.
- Rango máximo: 31 días. El endpoint privado limita las sincronizaciones a cinco solicitudes por minuto. TheSportsDB se procesa en ventanas de siete días.
- Devuelve número de fixtures recibidos, insertados, actualizados, omitidos y proveedores fallidos.

## Fixtures
- `GET /api/fixtures?dateFrom=YYYY-MM-DD&dateTo=YYYY-MM-DD`: consulta y persiste fixtures; requiere clave privada.
- Respuesta parcial cuando falla solo una parte de los proveedores.
- No expone payloads originales al cliente.

## Análisis
- `GET /api/analysis/fixtures?date=YYYY-MM-DD`: fixtures guardados de una fecha.
- `GET /api/analysis/teams?q=nombre`: búsqueda de equipos.
- `GET /api/analysis/teams/:id/form?window=5|10|20`: forma y partidos recientes.
- `GET /api/analysis/players/top-scorers?from=YYYY-MM-DD&to=YYYY-MM-DD&limit=20`: goleadores de los proveedores que reportan eventos de gol.
- `GET /api/analysis/fixtures/:id/prediction?window=5|10|20`: probabilidades Poisson experimentales, cuando hay al menos cinco partidos previos por equipo. Se excluyen partidos posteriores al kickoff del fixture analizado.

## Backtesting
- `GET /api/backtest?from=YYYY-MM-DD&to=YYYY-MM-DD&window=5|10|20&limit=500`.
- Walk-forward por timestamp: los resultados con el mismo kickoff no se usan entre sí.
- Devuelve Brier score normalizado, log loss, accuracy y frecuencias de calibración por bins.
- No mide rentabilidad ni simula cuotas; sirve para evaluar calidad probabilística.

## Workspace privado
- `GET/PUT /api/private/settings`: moneda, bankroll y límites.
- `GET /api/private/bets`: historial.
- `POST /api/private/bets`: registrar apuesta; valida límite por apuesta y exposición diaria.
- `PATCH /api/private/bets/:id/settle`: liquidar como won/lost/void.
- `GET /api/private/performance`: rendimiento agregado.
- El bankroll se actualiza al liquidar: ganancia neta al ganar, stake descontado al perder y sin cambio al anular. El registro bloquea stakes si no hay bankroll configurado y aplica límites por apuesta y exposición diaria.
- `POST /api/private/evaluate`: EV, probabilidad implícita, overround y Kelly fraccional ilustrativo.

Las probabilidades del baseline no están calibradas. El EV positivo no es evidencia suficiente de ventaja real. No existe recomendación automática de apuesta.
