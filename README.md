# Althea Psicología

Althea Psicología es un proyecto ficticio de una consulta de psicología diseñado para presentar sus servicios y gestionar solicitudes de primera cita de forma sencilla y ordenada.

**Web publicada:** [https://althea-psicologia.replit.app](https://althea-psicologia.replit.app)

## Funciones principales

- **Web pública:** presentación de la consulta, su enfoque y el espacio, junto con el catálogo de sesiones y precios ilustrativos.
- **Selección de sesión:** cada modalidad de cita permite pasar directamente al formulario con esa sesión ya preseleccionada.
- **Formulario breve:** recoge únicamente el nombre, un medio de contacto (correo electrónico o teléfono), el tipo de sesión y el consentimiento para responder a la solicitud.
- **Panel privado de recepción:** área restringida al equipo autorizado para consultar las solicitudes recibidas, buscarlas o filtrarlas y actualizar su estado entre **Pendiente**, **Contactado** y **Confirmado**.

## Aclaración sobre el alcance

Este proyecto utiliza **únicamente datos ficticios** con fines de demostración. De forma intencionada:

- **No incluye pagos** ni reservas confirmadas automáticamente.
- **No envía mensajes automáticos** (ni correos ni SMS).
- **No recoge ni almacena datos clínicos** ni información médica sensible.

## Cómo iniciar el proyecto localmente

1. Instala las dependencias del proyecto:

```bash
pnpm install
```

2. Inicia el entorno de desarrollo:

```bash
pnpm dev
```

## Verificación

Para comprobar que el proyecto está en buen estado antes de publicar cambios, se utilizan estas dos órdenes:

- **Comprobación de tipos:**

```bash
pnpm run typecheck
```

Verifica todos los archivos TypeScript del proyecto para detectar errores de tipos, contratos o importaciones sin generar archivos de salida.

- **Compilación completa:**

```bash
pnpm run build
```

Ejecuta primero la comprobación de tipos y después compila todos los paquetes para confirmar que la aplicación se construye correctamente para producción.
