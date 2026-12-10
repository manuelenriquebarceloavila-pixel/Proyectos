# Ficha de modelo: Elo histórico

## Propósito
Mantener una calificación relativa de fuerza para los equipos y ofrecer un indicador independiente para contrastar con la línea base de goles.

## Cálculo
- Rating inicial: 1500.
- Ventaja local configurada: 60 puntos.
- Factor K: 20.
- Expected score local: `1 / (1 + 10 ^ ((R_away - (R_home + 60)) / 400))`.
- La actualización usa resultado real, factor K y multiplicador logarítmico por margen de goles.

El endpoint de análisis reconstruye ratings con partidos finalizados anteriores al kickoff. Los ratings Elo se muestran como contexto y no modifican actualmente las probabilidades Poisson 1X2.

## Limitaciones
- No modela fuerza de calendario, diferencias entre ligas, ascensos, cambios de plantilla ni incertidumbre del rating.
- El ajuste local de 60 puntos y K=20 son parámetros iniciales, no calibrados.
- No produce por sí solo probabilidades 1X2 calibradas.
- Depende de que los resultados históricos estén completos y correctamente ordenados.

## Validación
Comparar contra rating fijo y mercado en ventanas temporales fuera de muestra. Ajustar parámetros solo con validación temporal y por competición.
