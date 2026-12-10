# Aprendizaje y actualización del modelo

## Objetivo
Convertir el baseline Poisson/Elo en un sistema medible, versionado y recalibrable. Los datos históricos y las predicciones originales se conservan; un entrenamiento nuevo nunca sobrescribe el resultado de una versión anterior.

## Reglas no negociables
1. **Corte temporal:** una predicción solo puede utilizar partidos finalizados antes de la hora de inicio del encuentro. Los partidos con el mismo kickoff se evalúan como un grupo y no se filtran resultados entre sí.
2. **Predicciones inmutables:** guardar probabilidades, versión, parámetros y timestamp antes del kickoff. Cuando el partido termine, adjuntar el resultado y las métricas; no regenerar la predicción histórica.
3. **Separación temporal:** entrenar con el tramo antiguo y validar en un tramo posterior. No usar particiones aleatorias que mezclen pasado y futuro.
4. **Comparación de campeón:** activar una versión nueva solo si mejora las métricas fuera de muestra frente a la versión activa y conserva calibración razonable. Si no mejora, se registra como rechazada.
5. **Muestras suficientes:** no crear perfiles específicos de liga con muestras pequeñas. En ese caso se utiliza el perfil global o el baseline.
6. **Trazabilidad:** registrar algoritmo, versión, rango temporal, tamaño de muestra, métricas, parámetros, fecha y estado de cada entrenamiento.

## Ciclo operativo previsto
- Importación incremental de fixtures y resultados de las competiciones habilitadas.
- Evaluación de predicciones guardadas una vez el proveedor confirme el resultado final.
- Reentrenamiento/calibración programado y también bajo demanda del administrador.
- Validación walk-forward y comparación contra el modelo activo.
- Activación controlada o rechazo automático; conservar todas las versiones anteriores.
- Panel de rendimiento con Brier Score, Log Loss, accuracy, calibración, tamaño de muestra y fecha de última actualización.

## Datos y cobertura
El histórico se ampliará desde 2020 cuando el proveedor tenga temporadas disponibles. La cobertura depende de cada API, sus límites y los permisos/planes de acceso. No se rellenarán estadísticas faltantes con valores inventados. La ausencia de xG, alineaciones, lesiones o cuotas se mostrará como dato no disponible.

## Estado de implementación
La migración 006 incorpora almacenamiento persistente para ejecuciones de entrenamiento, perfiles de calibración y evaluación vinculada a las predicciones originales. Esto es la base de auditoría; el worker de sincronización, el evaluador de predicciones finalizadas y el entrenador/selector automático de versiones son etapas posteriores y no deben considerarse activos hasta que estén implementados y probados.

## Seguridad metodológica
El modelo genera estimaciones probabilísticas, no certezas ni garantías de rentabilidad. Las métricas históricas no garantizan rendimiento futuro.
