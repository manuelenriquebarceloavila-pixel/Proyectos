# Football Intelligence

Plataforma de análisis y estadísticas de fútbol con arquitectura TypeScript, frontend Next.js, API Express y PostgreSQL.

## Estado
Fundación técnica inicial. Los datos reales, modelos predictivos y funcionalidades en vivo se incorporarán por módulos y solo se activarán cuando existan fuentes verificadas y credenciales configuradas.

## Estructura
- `apps/web`: aplicación Next.js.
- `apps/api`: API REST Express.
- `docs`: arquitectura, decisiones y operación.
- `infra`: configuración de contenedores.

## Requisitos
Node.js 22+, npm 10+ y Docker Compose.

## Desarrollo
1. Copiar `.env.example` a `.env` y configurar credenciales.
2. Ejecutar `docker compose up --build`.
3. Web: http://localhost:3000
4. API: http://localhost:4000/health

## Calidad
- API: `npm run test --workspace @football-intelligence/api`
- API typecheck: `npm run typecheck --workspace @football-intelligence/api`
- Web typecheck: `npm run typecheck --workspace @football-intelligence/web`

## Seguridad
No subir claves de proveedores ni contraseñas. Los valores de `.env.example` son placeholders.

## Aviso
Las probabilidades y predicciones deportivas son estimaciones estadísticas, no garantías de resultados.
