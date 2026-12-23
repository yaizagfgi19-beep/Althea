# Althea Psicología

Web pública de una consulta ficticia de psicología y recepción privada para gestionar solicitudes de primera cita.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `artifacts/althea` — web pública, formulario, recepción y pantallas de acceso.
- `artifacts/api-server` — catálogo de citas y solicitudes protegidas.
- `lib/api-spec/openapi.yaml` — contrato de API; regenerar antes de usar cambios.
- `lib/db/src/schema` — modelo persistente de solicitudes.
- `node artifacts/api-server/tests/appointment-flow.mjs` — prueba solicitada, solo desarrollo. Usa una sesión real y temporal de Clerk para la cuenta de recepción configurada, la revoca al acabar y deja una solicitud ficticia.

## Architecture decisions

_Populate as you build — non-obvious choices a reader couldn't infer from the code (3-5 bullets)._

## Product

Tipos de citas y tarifas ilustrativas, solicitudes con consentimiento y seguimiento de estados por recepción. La administradora se configura mediante `ALTHEA_RECEPTION_EMAIL` y autoriza empleados desde «Gestión de empleados»; el servidor exige siempre un correo verificado en Clerk. Crear otra cuenta no otorga acceso. La demo usa los secretos `ALTHEA_DEMO_USER` y `ALTHEA_DEMO_PASSWORD` (nunca en código); sin ellos queda desactivada. Desarrollo y producción usan identidades de Clerk separadas.

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

_Populate as you build — sharp edges, "always run X before Y" rules._

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
