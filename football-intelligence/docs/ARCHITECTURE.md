# Arquitectura

## Principios
- Monorepo con límites claros entre presentación, API, dominio e infraestructura.
- TypeScript estricto y contratos explícitos.
- Los proveedores externos se integran mediante adaptadores; ningún proveedor debe contaminar el dominio.
- Persistir datos normalizados y conservar proveedor, identificador externo y marca temporal.
- Nunca presentar un dato estimado como dato oficial.

## Componentes
- Web: Next.js App Router, React, Tailwind CSS y Chart.js.
- API: Express, TypeScript, validación de entradas y servicios de dominio.
- Persistencia: PostgreSQL.
- Caché y coordinación: Redis.
- Tiempo real: WebSocket, incorporado después de validar la estrategia de cuotas y polling de los proveedores.

## Datos
Entidades previstas: competitions, seasons, teams, venues, players, fixtures, fixture_events, team_match_statistics, player_match_statistics, odds_snapshots, model_predictions y provider_sync_runs.

Las entidades deportivas tendrán claves internas estables y referencias externas únicas por proveedor.

## Predicción
Elo, Poisson y modelos basados en xG se mantendrán como componentes versionados. Las probabilidades deberán calibrarse y evaluarse fuera de muestra. Las variables de lesiones y alineaciones solo se usarán cuando la fuente tenga cobertura y frescura suficientes.

## Apuestas
EV = p_modelo * cuota_decimal - 1, antes de costes. Las combinaciones requieren modelar correlación entre selecciones; no se multiplicarán probabilidades como si fueran independientes cuando exista dependencia. Mostrar cuotas con proveedor y hora de captura.

## Operación
Separar entornos, usar secretos del proveedor de despliegue, migraciones versionadas, backups probados, logs estructurados y alertas. No desplegar sin pruebas y typecheck.
