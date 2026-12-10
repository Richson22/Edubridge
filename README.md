# Richson EduBridge

React and Vite frontend for the EduBridge student-services platform.

## Run locally

```sh
npm install
npm run dev
```

Frontend API requests use same-origin `/api` paths so session cookies work consistently on desktop and mobile browsers. During local development and preview, Vite proxies `/api` to `VITE_API_URL`; set it in `.env.development` and `.env.production` to the backend URL. Vercel proxies `/api` to the production API using `vercel.json`.

The backend setup, MongoDB configuration, and authentication endpoints are documented in the sibling `Edubridgebackend` project. Make sure the deployed backend's `CLIENT_ORIGINS` includes the Vercel site and local origins used during development.
