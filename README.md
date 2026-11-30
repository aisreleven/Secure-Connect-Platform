# Secure Connect and Communication Platform

Lab 4 implementation using Node.js, Express, JWT, bcrypt, dotenv, Socket.IO, and JSON file persistence.

## Setup

1. Copy `.env.example` to `.env`.
2. Set `JWT_SECRET` to a strong secret.
3. Run `npm install`.
4. Run `npm start`.
5. Open `http://localhost:3000`.

## API endpoints

- `POST /api/auth/signup`
- `POST /api/auth/login`
- `GET /api/protected`
- `GET /api/admin`
- `GET /api/notes`
- `POST /api/notes`
- `PUT /api/notes/:id`
- `DELETE /api/notes/:id`
- `GET /api/notes/admin/all`

Send protected API requests as `Authorization: Bearer <token>`.
