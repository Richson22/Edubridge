# Richson EduBridge

React and Vite frontend for the EduBridge student-services platform.

## Run locally

```sh
npm install
npm run dev
```

The authentication screens connect to the Express API at port `4000` on the same host as the frontend. Set `VITE_API_URL` in a frontend `.env` file when the API runs at a different origin, for example `http://localhost:4000`.

The backend setup, MongoDB configuration, and authentication endpoints are documented in the sibling `Edubridgebackend` project.
