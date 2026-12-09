# Ficha de modelo: Poisson independiente (baseline)

## Propósito
Estimar mercados básicos a partir de expectativas de gol construidas con resultados históricos observados.

## Entradas
- Ventana reciente seleccionable: 5, 10 o 20 partidos finalizados por equipo.
- Promedio de goles anotados y recibidos.
- Promedio ofensivo en condición local para el anfitrión y visitante para el rival cuando hay muestra; si no existe, usa el promedio general.

Las expectativas se forman como promedio simple entre ataque reciente y goles concedidos por el rival. Se limitan a un rango técnico de 0.15 a 4 goles. Se exige un mínimo de cinco partidos por equipo.

## Salidas
Probabilidades 1X2, over 0.5/1.5/2.5/3.5, ambos anotan y marcador modal. El panel muestra goles esperados, muestra histórica y forma.

## Supuestos y limitaciones
- Los goles de ambos equipos se modelan como variables Poisson independientes.
- Los goles observados no son xG.
- No ajusta por fuerza de rivales, promedio de la liga, calidad de plantilla, alineaciones, lesiones, sanciones, clima ni calendario.
- No modela dependencia entre marcadores, sobredispersión ni cambios tácticos.
- Las probabilidades todavía no están calibradas; el backtest es una herramienta de evaluación, no una prueba de rentabilidad.

## Validación necesaria
Backtesting walk-forward, Brier score, log loss, curvas de calibración, comparación con baselines y mercado por liga/temporada. Versionar datos, parámetros y código. No habilitar picks automáticos hasta lograr una muestra y calibración suficientes.
