# Addictive Flavours Deployment

This project is set up to deploy as:

- Frontend on Vercel
- Backend API on Render

## 1. Deploy the backend on Render

- Create a new Web Service from this repository.
- Set the Root Directory to `backend`.
- Build Command: `npm install`
- Start Command: `npm run server`
- Render will provide a live backend URL, for example:
  `https://addictive-flavours-api.onrender.com`

## 2. Deploy the frontend on Vercel

- Import the same repository into Vercel.
- Set the Root Directory to `frontend`.
- Add an environment variable:
  - Key: `VITE_API_BASE_URL`
  - Value: `https://your-render-url/api`
- Build Command: `npm run build`

## 3. Update CORS if needed

If you later want to lock the API down, update the Express CORS config in
`backend/server.js` to allow only your Vercel frontend domain.

## Local development

- Frontend uses `VITE_API_BASE_URL` when provided.
- Otherwise it defaults to `http://localhost:4000/api`.
