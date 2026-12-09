# Ficha de modelo: Elo baseline

## Propósito
Actualizar una calificación relativa de fuerza de dos equipos y estimar el resultado esperado según la diferencia de rating.

## Fórmula
`E_home = 1 / (1 + 10 ^ ((R_away - R_home) / 400))`

La actualización usa resultado real, factor K configurable y un multiplicador logarítmico por margen de goles.

## Limitaciones
- La implementación inicial no aplica todavía ajuste de localía.
- No contempla fuerza de calendario, ascensos, cambios de plantilla ni incertidumbre del rating.
- No produce directamente probabilidades 1X2 calibradas para un partido futuro.
- Se debe inicializar y actualizar con partidos históricos ordenados cronológicamente.

## Validación
Evaluar en ventanas temporales fuera de muestra y comparar contra rating fijo y probabilidades implícitas de mercado. Ajustar K y el margen solo con validación temporal.
