# Ficha de modelo: Poisson independiente (baseline)

## Propósito
Baseline probabilístico para derivar distribuciones de goles y mercados básicos a partir de expectativas de gol ya estimadas.

## Entradas
- Expectativa de goles local (`lambda_home`).
- Expectativa de goles visitante (`lambda_away`).

Estas expectativas todavía no se estiman automáticamente a partir de históricos en esta fase.

## Salidas
Probabilidades 1X2, over 0.5/1.5/2.5/3.5, ambos anotan y marcador modal.

## Supuestos y limitaciones
- Los goles de ambos equipos se modelan como variables Poisson independientes.
- No modela directamente dependencia entre marcadores, sobredispersión, estado del partido ni cambios tácticos.
- La independencia puede ser inadecuada en ciertos mercados y partidos.
- El truncamiento de la matriz de marcadores se normaliza sobre el rango calculado.
- No debe usarse como consejo de apuestas ni presentarse como certeza.

## Validación necesaria antes de producción
Backtesting temporal, Brier score, log loss, curvas de calibración, comparación con baselines y análisis por liga/temporada. Versionar datos, parámetros y código.
