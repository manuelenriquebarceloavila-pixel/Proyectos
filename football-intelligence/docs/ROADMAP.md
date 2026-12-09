# Roadmap

## Base técnica
- [x] Crear espacio de proyecto aislado dentro del repositorio Proyectos.
- [x] Crear rama de trabajo independiente.
- [x] Crear monorepo inicial y documentación arquitectónica.
- [x] Crear API Express, interfaz Next.js, PostgreSQL y CI.
- [x] Crear adaptadores de fixtures para tres proveedores.
- [x] Crear endpoint normalizado de consulta de fixtures.
- [x] Crear baselines Poisson, Elo y cálculo EV con pruebas.
- [x] Añadir migración inicial del dominio futbolístico.

## Uso personal de apuestas
- [x] Definir instancia privada de un solo usuario.
- [x] Añadir control de acceso por clave privada para rutas personales.
- [x] Añadir esquema de bankroll, límites de riesgo e historial de apuestas.
- [x] Añadir API de configuración, registro y liquidación de apuestas.
- [x] Documentar protección de datos y metodología EV.
- [ ] Completar pruebas de integración con PostgreSQL y migraciones.
- [ ] Conectar interfaz personal con API protegida.
- [ ] Añadir cálculo de rendimiento, yield, ROI y drawdown con liquidaciones reales.

## Inteligencia deportiva
- [ ] Persistir fixtures y resolver IDs externos sin duplicados.
- [ ] Añadir rate limits, reintentos, backoff y sincronización incremental.
- [ ] Construir históricos por equipo/competición (5, 10 y 20 partidos).
- [ ] Estimar goles esperados desde datos históricos verificables.
- [ ] Incorporar xG, alineaciones, lesiones y sanciones solo con cobertura documentada.
- [ ] Añadir cuotas reales con fuente, casa y timestamp.
- [ ] Implementar comparación de cuotas, eliminación de margen y EV.
- [ ] Construir mercados 1X2, totales, BTTS, hándicaps y props cuando haya datos suficientes.
- [ ] Modelar dependencia entre selecciones antes de sugerir combinadas.
- [ ] Backtesting temporal, Brier, log loss, calibración y comparación contra mercado.
- [ ] Implementar alertas y eventos en vivo según cuotas gratuitas disponibles.

## Operación
- [ ] Añadir backups, restauración probada, logs y monitorización.
- [ ] Verificar CI completo y despliegue privado sin servicios de pago.
- [ ] No activar ningún servicio de pago sin aprobación explícita.

Cada módulo requiere pruebas y cobertura de datos verificada. Los pronósticos son estimaciones, nunca garantías.
