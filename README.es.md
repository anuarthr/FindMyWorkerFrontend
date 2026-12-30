# FindMyWorker: aplicación web

[Read in English](README.md) · [Demo](https://find-my-worker-frontend.vercel.app) · [Repositorio del backend](https://github.com/anuarthr/FindMyWorkerBackend/blob/master/README.es.md)

FindMyWorker conecta a personas de Santa Marta, Colombia, con plomeros, electricistas, pintores y otros oficios. El cliente describe el problema, encuentra a alguien, acuerda el trabajo por chat, aprueba las horas y deja una reseña. Es un proyecto de portafolio: las personas de la demo son inventadas y el pago es simulado.

Este repositorio es la web, en español e inglés. La API y la IA están en el [backend](https://github.com/anuarthr/FindMyWorkerBackend/blob/master/README.es.md), con lo que se midió de cada función.

<p align="center">
  <img src="https://raw.githubusercontent.com/anuarthr/FindMyWorkerBackend/master/docs/images/agent.es.png" width="620" alt="El asistente para contratar propone tres plomeros y enseña, de cada uno, lo que dicen las reseñas sobre su puntualidad">
</p>

## Qué se puede hacer

| Quién | Qué |
|---|---|
| Cliente | Buscar con sus palabras, en una lista o en un mapa. Contar qué pasa y que la IA rellene la búsqueda. Pedirle al asistente hasta tres personas, con la reseña en la que se basa. Contratar, chatear, aprobar horas y reseñar |
| Trabajador | Perfil con su zona en un mapa, portafolio con fotos, órdenes, horas y chat |
| Cliente y trabajador | Leer en una lista qué se acordó en el chat de una orden, con los mensajes que lo prueban. Preguntar en la ayuda, que contesta con textos de sus fuentes |
| Administrador | Paneles de la búsqueda y de la IA: quién contestó cada petición, cuánto tardó, cuántos tokens gastó y qué falló |

## Decisiones

- **El servidor gratuito se duerme**, y despertarlo puede pasar del minuto. Las peticiones esperan a que conteste en vez de fallar ([`backendWake.js`](src/api/backendWake.js)).
- **La IA propone y la persona decide.** El asistente no contrata: deja un borrador que se revisa y se envía a mano. Si contesta sin un modelo, la página lo dice.
- **Se avisa antes de mandar un texto a un modelo**, y el chat de una orden solo se lee cuando alguien lo pide.
- **En la ayuda, primero salen los textos de las fuentes** y después la respuesta redactada, si el servidor la tiene encendida. Si el modelo falla, los textos siguen ahí.
- **La conversación con el asistente la guarda el servidor**, y el navegador solo su número. Las cuentas de la demo las comparten todos los visitantes: pedir «la última» enseñaría la de otra persona.
- **El marcador de un trabajador señala su zona**, no su dirección.

## Ejecutarlo

Con Node 22.15 o posterior (el CI usa la 24) y el [backend](https://github.com/anuarthr/FindMyWorkerBackend/blob/master/README.es.md#cómo-correrlo) en `http://localhost:8000`:

```bash
git clone https://github.com/anuarthr/FindMyWorkerFrontend.git
cd FindMyWorkerFrontend
npm ci
npm run dev        # http://localhost:5173
```

Para usar otro backend, copia [`.env.example`](.env.example) como `.env` y cambia `VITE_API_BASE_URL`. Ojo: `npm run build` toma la dirección de [`.env.production`](.env.production), que es el backend desplegado, y `npm run preview` sirve ese build.

```bash
npm run lint
npm test           # el corredor de pruebas de Node, sin navegador ni red
npm run build
```

El CI pasa las tres en cada pull request ([`frontend-checks.yml`](.github/workflows/frontend-checks.yml)).

## Dónde está cada cosa

| Carpeta | Qué hay |
|---|---|
| `src/pages` | Una página por ruta. Las rutas y quién puede abrirlas, en [`App.jsx`](src/App.jsx) |
| `src/components` | Las piezas de cada parte de la web; las comunes, en `ui` |
| `src/hooks` | El estado de cada pantalla |
| `src/api`, `src/services` | Las llamadas al backend. El contrato: [`FRONTEND_API_SPEC.md`](https://github.com/anuarthr/FindMyWorkerBackend/blob/master/docs/FRONTEND_API_SPEC.md) |
| `src/i18n/locales` | Los textos, en `es.json` y `en.json` |
| `src/**/*.test.mjs` | Las pruebas, al lado de lo que prueban |

Hecha con React 19, Vite, Tailwind CSS 4, React Router, i18next, Leaflet y Recharts. Se despliega en Vercel.

## Autor

Anuarth Rincón, [@anuarthr](https://github.com/anuarthr)
