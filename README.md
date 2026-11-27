# 댓글레이더 (Comment Radar) - Full-stack deployment package

This version serves the front end and provides a backend proxy for YouTube Data API v3.
The API key is stored only as a server environment variable; it is not included in the browser.

## Deploy (Render Web Service)
1. Upload this project to a private GitHub repository.
2. Create a Render Web Service from that repository.
3. Runtime: Node. Build command: `npm install`. Start command: `npm start`.
4. In Render service Environment, add `YOUTUBE_API_KEY` with your YouTube Data API v3 key.
5. Deploy and open the generated Render URL.

## Local run
- Install Node.js 18 or newer.
- Run `npm install`.
- Copy `.env.example` to `.env` and enter your API key. (For local development, load dotenv or export env var in your shell.)
- Set `YOUTUBE_API_KEY` in your terminal environment, then run `npm start`.
- Visit `http://localhost:3000`.

## API
`POST /api/comments` JSON: `{ "videoId": "11-character-id", "limit": 100|500 }`.
`GET /health` returns service health. `GET /api/status` only reports whether the key is configured.


## Safeguards
- API key stays server-side.
- Request limit: 5 comment-collection requests per IP per 15 minutes (in-memory; restarts reset it).
- Collection cap is 500 comments per request.
- Only public top-level YouTube comments are fetched. No cross-post identity linking or private information is collected.
- Text and timestamp patterns are review signals, not proof of coordination or identity.

Before wider public sharing, add authentication, persistent/global rate limiting, monitoring, and a budget/quota alert. This prototype has no sign-in and shares one API quota across visitors.

## Render Blueprint (optional)
The included `render.yaml` can be used as a Blueprint configuration. Render will ask you to provide `YOUTUBE_API_KEY` as a secret during setup. The service deploys both static frontend and API from the same Node service; no separate Netlify static deployment is required.
