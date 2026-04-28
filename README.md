# Mini Content Tracker

A full-stack content tracking demo for searching Hacker News articles, saving them to SQLite, and uploading tagged image references to local storage. The project is organized as a small monorepo with a FastAPI backend and a React + Vite + TailwindCSS frontend.

## Prerequisites

- Python 3.9+
- Node 16+
- npm

## Setup

```bash
# Backend
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
python main.py

# Frontend (new terminal)
cd frontend
npm install
npm run dev
```

## Access URLs

- Backend API: http://localhost:8000
- API docs: http://localhost:8000/docs
- Frontend: http://localhost:5173

## Project Structure

```text
backend/
  main.py
  requirements.txt
  uploads/
frontend/
  src/
    components/
    App.jsx
    api.js
    utils.js
README.md
```

## Design Decisions

- Client-side filtering is used for the Stored Articles tab because the expected demo dataset is small and this gives instant filtering by title, author, and keyword without extra network latency. The backend still supports `GET /api/articles?search=<term>` for larger future views.
- `ArticleCard` and `ImageCard` share the same visual rhythm: bordered white cards, hover lift, compact metadata, badges, and consistent spacing. That keeps article and image collections feeling like one tracker rather than separate CRUD screens.
- Error handling is centralized around a small API helper and toast notifications. Backend validation returns clear HTTP errors, while the frontend validates empty searches, missing titles, non-image uploads, and upload failures before or after requests.
- File storage uses the local filesystem under `backend/uploads`, with SQLite storing the served `/uploads/{filename}` path. This is simple, persistent after restart, and easy to replace with object storage later.

## What I'd Do With Another Hour

- Add pagination for large result sets
- Implement delete functionality for articles/images
- Add tags autocomplete
- Enhanced error handling and retry logic
- Add tests with pytest for backend and Vitest for frontend
- Image compression before upload
- Full-text search in SQLite
- Dark mode toggle
