# Espacio personal de apuestas

Instancia privada de un solo usuario. No incluye registro público ni perfiles multiusuario.

## Protección
- Todas las rutas de datos requieren `APP_ACCESS_KEY` mediante `x-app-access-key`.
- La clave se genera localmente con `npm run setup`; no se sube a Git.
- No guardar claves deportivas en el frontend ni en el repositorio.
- En despliegue remoto se requiere HTTPS y base de datos privada.

## Bankroll y riesgo
- Moneda inicial: COP.
- Riesgo máximo por apuesta configurable (1% por defecto).
- Exposición diaria y exposición abierta máximas configurables (5% por defecto).
- El registro se bloquea si no se ha configurado un bankroll positivo.
- El bankroll se actualiza al liquidar: beneficio neto cuando gana, stake descontado cuando pierde y sin cambio cuando se anula.
- Los límites son controles de disciplina, no recomendaciones ni garantías de protección.

## Registro y rendimiento
Cada apuesta guarda partido, mercado, selección, casa opcional, cuota decimal, stake, probabilidad estimada opcional, estado y notas. Las métricas agregadas excluyen apuestas anuladas del denominador de yield.

## Valor esperado
EV por unidad apostada = p_modelo × cuota_decimal - 1. El evaluador puede quitar el margen proporcional si se ingresan todas las cuotas 1X2 del mismo mercado. Kelly fraccional se muestra solo como referencia ilustrativa; no debe utilizarse como recomendación porque el modelo no está calibrado.

## Política de integridad
Nunca generar cuotas, alineaciones, lesiones, xG o estadísticas inexistentes. Cada resultado debe exponer fuente, hora, muestra, incertidumbre y limitaciones. No promover persecución de pérdidas ni martingalas. Las apuestas son de riesgo y las estimaciones no garantizan resultados.
