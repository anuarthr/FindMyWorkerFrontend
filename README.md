# FindMyWorker: web app

[Leer en español](README.es.md) · [Live demo](https://find-my-worker-frontend.vercel.app) · [Backend repository](https://github.com/anuarthr/FindMyWorkerBackend)

FindMyWorker connects people in Santa Marta, Colombia, with plumbers, electricians, painters and other tradespeople. A client describes the problem, finds someone, agrees on the job by chat, approves the hours worked and leaves a review. It is a portfolio project: the people in the demo are invented and the payment is simulated.

This repository is the web app, in Spanish and English. The API and the AI live in the [backend](https://github.com/anuarthr/FindMyWorkerBackend), with what was measured of each feature.

<p align="center">
  <img src="https://raw.githubusercontent.com/anuarthr/FindMyWorkerBackend/master/docs/images/agent.en.png" width="620" alt="The hiring assistant proposes three plumbers and shows, for each one, what the reviews say about their punctuality">
</p>

## What people can do

| Who | What |
|---|---|
| Client | Search in their own words, on a list or a map. Tell what is wrong and let the AI fill in the search. Ask the assistant for up to three people, with the review behind each one. Hire, chat, approve hours and leave a review |
| Worker | A profile with their area on a map, a portfolio with photos, orders, hours and chat |
| Client and worker | Read as a list what was agreed in the chat of an order, with the messages that prove it. Ask the help, which answers with passages from its sources |
| Administrator | Panels for the search and the AI: who answered each request, how long it took, how many tokens it spent and what failed |

## Decisions

- **The free server goes to sleep**, and waking it can take over a minute. Requests wait for it to answer instead of failing ([`backendWake.js`](src/api/backendWake.js)).
- **The AI proposes and the person decides.** The assistant does not hire: it leaves a draft to review and send by hand. If no model answered, the page says so.
- **People are told before a text goes to a model**, and the chat of an order is only read when somebody asks for it.
- **In the help, the passages from the sources come first** and the written answer after them, if the server has it switched on. If the model fails, the passages are still there.
- **The server keeps the conversation with the assistant**, and the browser only its number. Every visitor shares the demo accounts: asking for "the latest one" would show somebody else's.
- **A worker's pin marks an area**, not an address.

## Run it

With Node 22.15 or later (CI uses 24) and the [backend](https://github.com/anuarthr/FindMyWorkerBackend#run-it) at `http://localhost:8000`:

```bash
git clone https://github.com/anuarthr/FindMyWorkerFrontend.git
cd FindMyWorkerFrontend
npm ci
npm run dev        # http://localhost:5173
```

To use another backend, copy [`.env.example`](.env.example) to `.env` and change `VITE_API_BASE_URL`. Note that `npm run build` takes the address from [`.env.production`](.env.production), which is the deployed backend, and `npm run preview` serves that build.

```bash
npm run lint
npm test           # Node's own test runner, without a browser or a network
npm run build
```

CI runs all three on every pull request ([`frontend-checks.yml`](.github/workflows/frontend-checks.yml)).

## Where things are

| Folder | What is there |
|---|---|
| `src/pages` | A page per route. The routes, and who can open them, are in [`App.jsx`](src/App.jsx) |
| `src/components` | The pieces of each part of the app; the shared ones, in `ui` |
| `src/hooks` | The state of each screen |
| `src/api`, `src/services` | The calls to the backend. The contract, in Spanish: [`FRONTEND_API_SPEC.md`](https://github.com/anuarthr/FindMyWorkerBackend/blob/master/docs/FRONTEND_API_SPEC.md) |
| `src/i18n/locales` | The texts, in `es.json` and `en.json` |
| `src/**/*.test.mjs` | The tests, next to what they test |

Built with React 19, Vite, Tailwind CSS 4, React Router, i18next, Leaflet and Recharts. It runs on Vercel.

## Author

Anuarth Rincon, [@anuarthr](https://github.com/anuarthr)
