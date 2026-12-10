# Football Intelligence

Workspace privado de análisis de fútbol y seguimiento personal de apuestas. Diseñado inicialmente para un solo usuario, con moneda COP por defecto.

## Módulos disponibles
- Next.js 15 + React 19 + TypeScript.
- API Express con rutas de datos privadas protegidas por `APP_ACCESS_KEY`.
- PostgreSQL con migraciones versionadas.
- Adaptadores para OpenLigaDB (sin clave), API-Football, Football-Data.org y TheSportsDB.
- Persistencia normalizada de partidos y mapeo de IDs externos por proveedor.
- Históricos de 5, 10 y 20 partidos, forma reciente y modelo Poisson experimental.
- Backtesting walk-forward con Brier score, log loss, accuracy y bins de calibración.
- Bankroll, límites de riesgo, registro/liquidación de apuestas y evaluación manual de cuotas.

## Estado de rigor
El modelo de goles actual es una línea base de promedios de goles observados; no es xG ni incorpora calidad de rivales, alineaciones, lesiones o suspensiones. No hay todavía feed automático de cuotas. El evaluador de valor esperado requiere probabilidades y cuotas ingresadas manualmente. Ninguna predicción es garantía de resultado.

## Vista previa desde tablet con GitHub Codespaces

El repositorio incluye una configuración de Codespaces para iniciar la aplicación en un entorno remoto, sin instalar Docker en el dispositivo.

1. En GitHub, abre la rama `feature/football-intelligence-foundation`.
2. Abre el menú **Code** y la pestaña **Codespaces**.
3. Crea un Codespace en esta rama y selecciona una máquina de 2 núcleos.
4. Espera a que termine la configuración. Docker Compose inicia PostgreSQL, aplica migraciones y levanta la API y la web.
5. En la pestaña **Ports**, abre el puerto 3000.
6. Para obtener la clave privada del workspace, ejecuta en la terminal:
   ```bash
   cd football-intelligence
   grep '^APP_ACCESS_KEY=' .env | cut -d= -f2-
   ```
   Copia el valor y pégalo en la pantalla de acceso. No compartas esa clave.
7. Detén el Codespace cuando termines para no consumir horas de cómputo innecesariamente.

La vista de Codespaces es un entorno de prueba privado y temporal; no sustituye un despliegue de producción con alojamiento y base de datos persistentes. Las cuentas personales de GitHub incluyen una cuota mensual gratuita, sujeta a límites de cómputo y almacenamiento.

## Requisitos
Node.js 22+, npm 10+ y Docker Compose.

## Arranque local
1. Copiar `.env.example` como `.env`.
2. Definir `APP_ACCESS_KEY` con una clave aleatoria larga (mínimo 32 caracteres).
3. OpenLigaDB funciona sin clave y cubre principalmente ligas alemanas. Añade claves gratuitas de otros proveedores en `.env` para ampliar cobertura.
4. Ejecutar `docker compose up --build`.
5. Abrir http://localhost:3000 e ingresar la clave privada.

Docker Compose inicia PostgreSQL, aplica migraciones automáticamente, inicia la API y la web.

## Sincronizar partidos
Entra al panel y abre **Partidos y análisis**. Elige el rango (máximo 31 días por sincronización) y pulsa **Sincronizar datos**. Los límites de cada proveedor pueden restringir la cobertura. Para históricos amplios, sincroniza ventanas sucesivas dentro de los límites de uso.

## Desarrollo sin Docker
Desde esta carpeta:
```bash
npm install
npm run typecheck
npm test
npm run build
```
Para migrar manualmente, configura `DATABASE_URL` y ejecuta:
```bash
npm run db:migrate --workspace @football-intelligence/api
```

## Seguridad y costo
No subir `.env`, claves ni contraseñas. No desplegar con credenciales de ejemplo. No hay servicios de pago activados en el código; los proveedores gratuitos pueden exigir una clave y aplicar cuotas. No se garantiza que el uso de terceros sea ilimitado o permanezca gratuito.

## Aviso
Las probabilidades son estimaciones experimentales, no garantías. No persigas pérdidas ni utilices dinero que no puedas permitirte perder.
