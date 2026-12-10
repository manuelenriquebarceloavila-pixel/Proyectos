# Fuentes de datos y cobertura

## OpenLigaDB (sin clave)
Se consulta por temporada y se filtra por fechas. No requiere autenticación ni API key y ofrece calendarios/resultados de ligas alemanas y otras competiciones disponibles. Configura las competiciones en `OPENLIGADB_LEAGUES` (por defecto `bl1,bl2,bl3,dfb`). La API publica un límite operativo de 60 solicitudes por minuto y solicita un uso moderado; el proyecto agrupa consultas por liga/temporada y evita polling automático continuo. Fuentes: [documentación API](https://api.openligadb.de/index.html) y [términos de uso](https://www.openligadb.de/en/terms-of-use).

## Adaptadores con claves gratuitas
- API-Football: fixtures por fecha, clave `API_FOOTBALL_KEY`.
- Football-Data.org: partidos v4, token `FOOTBALL_DATA_TOKEN`.
- TheSportsDB: eventos diarios, clave `THESPORTSDB_API_KEY`.

## Sincronización
`POST /api/private/sync` sincroniza los proveedores configurados y persiste resultados. Rango máximo 31 días; TheSportsDB se divide en ventanas de siete días. OpenLigaDB descarga las temporadas pertinentes y filtra el rango solicitado. Los límites de proveedores pueden cambiar.

## Cobertura y rigor
Los campos disponibles dependen de proveedor, competición, temporada y cuota. Los valores ausentes permanecen nulos. No se inventan xG, lesiones, alineaciones, cuotas ni estadísticas. OpenLigaDB cubre principalmente fútbol alemán; para otras ligas se pueden añadir proveedores con planes gratuitos y credenciales propias. Sus eventos de gol incluyen goleadores cuando están disponibles; la cobertura puede ser incompleta.

La identidad cruzada se resuelve inicialmente por nombre normalizado y se conservan IDs externos por proveedor. Alias y homónimos pueden requerir reconciliación. El modelo de predicción usa goles históricos observados, no xG, y sigue sin calibración demostrada.

## Estadísticas individuales y módulo Pateadores
API-Football aporta estadísticas por partido mediante el endpoint de jugadores del fixture. El módulo privado `/analysis/shooters` permite importar ventanas de hasta siete días de partidos finalizados y clasifica hasta tres candidatos por equipo usando remates a puerta, remates, goles por 90 minutos, apariciones y posición ofensiva. Requiere `API_FOOTBALL_KEY`; las competiciones y temporadas sin cobertura se muestran sin candidatos, nunca con estadísticas estimadas. El índice ofensivo es un ordenamiento experimental, no una probabilidad de gol o de remate.
