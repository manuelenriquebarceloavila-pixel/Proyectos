# Espacio personal de apuestas

Este producto se configura como una instancia privada de un solo usuario. No incluye registro público ni perfiles multiusuario.

## Protección
- Todas las rutas bajo `/api/private` requieren `APP_ACCESS_KEY` mediante el encabezado `x-app-access-key`.
- No publicar el servicio con el acceso privado sin configurar una clave larga y aleatoria.
- No guardar claves de API deportiva en el frontend ni en el repositorio.
- El historial de apuestas y el bankroll son datos privados; usar HTTPS y base de datos privada en cualquier despliegue remoto.

## Bankroll y riesgo
- Moneda inicial: COP.
- Riesgo orientativo inicial: 1% del bankroll por apuesta.
- Exposición diaria máxima configurable, con valor inicial de 5%.
- Los límites son controles de disciplina, no recomendaciones de apuesta ni garantía de protección frente a pérdidas.
- No se calcula una apuesta si no hay probabilidad propia suficientemente validada.

## Registro
Cada apuesta guarda partido, mercado, selección, casa (opcional), cuota decimal, stake, probabilidad del modelo (opcional), estado y notas. Se permite liquidar como ganada, perdida o anulada.

## Valor esperado
EV por unidad apostada = p_modelo × cuota_decimal - 1. La probabilidad implícita bruta es 1/cuota; comparar con probabilidad sin margen requiere cuotas de todos los resultados del mercado. La etiqueta de EV positivo no implica ventaja real si el modelo no está calibrado.

## Política de integridad
Nunca generar cuotas, alineaciones, lesiones, xG o estadísticas inexistentes. Cada recomendación debe exponer fuentes, hora de actualización, muestra, incertidumbre y limitaciones. No promover persecución de pérdidas ni martingalas. Las apuestas son de riesgo y las estimaciones no garantizan resultados.
