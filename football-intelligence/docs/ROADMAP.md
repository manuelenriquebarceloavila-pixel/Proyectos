# Roadmap

## Base técnica y espacio privado
- [x] Monorepo Next.js, Express, TypeScript y PostgreSQL.
- [x] CI de typecheck, pruebas y build.
- [x] Cuatro adaptadores de fixtures, incluido OpenLigaDB sin clave.
- [x] Migraciones versionadas con transacción y advisory lock.
- [x] Acceso privado de un solo usuario mediante clave larga.
- [x] Docker Compose con PostgreSQL, migración automática, API y web.
- [x] CI valida compilación de contenedores, migraciones y smoke tests de API/web.

## Datos y análisis
- [x] Persistir fixtures y mapear IDs externos por proveedor.
- [x] Históricos por equipo con ventanas 5, 10 y 20 partidos.
- [x] Eventos de gol con trazabilidad del proveedor y tabla de goleadores cuando la fuente los entrega.
- [x] Forma reciente, goles a favor/en contra y localía.
- [x] Baseline Poisson para 1X2, totales, BTTS y marcador modal.
- [x] Elo histórico como indicador complementario de fuerza.
- [x] Backtesting walk-forward sin leakage entre partidos con mismo kickoff.
- [x] Brier score, log loss, accuracy y bins de calibración.
- [ ] Reconciliación de alias/homónimos y control de calidad de cobertura.
- [ ] Sincronización incremental con rate limits, retries y backoff.
- [ ] xG, alineaciones, lesiones y suspensiones con fuentes verificables.
- [ ] Feed de cuotas en vivo e histórico con timestamp y casa.
- [ ] Calibración y validación por liga/mercado/temporada antes de habilitar value bets.
- [x] Persistencia versionada de ejecuciones de entrenamiento y perfiles de calibración (migración 006).
- [ ] Evaluación automática de predicciones al finalizar partidos y registro inmutable de métricas.
- [ ] Entrenamiento walk-forward programado, comparación con versión activa y activación/rechazo automático.
- [ ] Mercados de hándicap y props con datos suficientes.
- [ ] Modelado de correlación para combinadas.

## Workspace de apuestas
- [x] Bankroll y moneda COP.
- [x] Límites por apuesta y exposición diaria (con bloqueo cuando no se configura bankroll).
- [x] Registro y liquidación de apuestas con actualización automática del bankroll por resultado.
- [x] Yield, ROI y métricas agregadas iniciales.
- [x] Evaluador manual de cuotas, overround, EV y Kelly fraccional ilustrativo.
- [ ] Curva de bankroll, drawdown, CLV y segmentación por liga/mercado.
- [ ] Importación de cuotas y apuestas desde CSV.

## Operación
- [ ] Backups y restauración probada.
- [ ] Observabilidad y alertas.
- [ ] Despliegue privado y validación de secretos/HTTPS.
- [ ] Evaluación de seguridad de dependencias y actualización de paquetes.

No se habilitarán recomendaciones automáticas mientras el modelo no esté validado fuera de muestra. Las predicciones son estimaciones, nunca garantías.
