# AI Interview Coach

A full-stack AI-powered interview preparation platform with real-time face detection proctoring, code execution, and AI feedback.

## Features

- **Authentication**: Login, Register, Guest Mode (Supabase-backed)
- **Interview Setup**: Role, round type, timer, difficulty, category selection
- **Verification**: Camera + microphone check with real-time face detection
- **Live Proctoring**: MediaPipe Blaze Face detection with bounding box overlay
- **Anti-cheating**: Tab switch detection, ESC key monitoring, fullscreen enforcement, multi-face termination
- **Code Editor**: Multi-language code execution (Python local, others via Piston API)
- **AI Feedback**: Comprehensive performance analysis via Groq/Llama 3.3
- **AI Chat**: Post-interview coaching chatbot

## Tech Stack

| Layer | Technologies |
|-------|-------------|
| Frontend | React, TypeScript, Tailwind CSS, Vite, MediaPipe |
| Backend | FastAPI, Python, Supabase, Groq AI, Piston API |

## Project Structure

```
├── backend/              # FastAPI REST API
│   ├── main.py           # API endpoints
│   ├── requirements.txt  # Python dependencies
│   └── utils/            # Utilities (Supabase, Groq AI, Piston code execution)
├── frontend/             # React + TypeScript + Tailwind
│   └── src/
│       ├── pages/        # Page components (Auth, Dashboard, Verification, Interview, Feedback, Chat, Analytics)
│       ├── context/      # React context providers (Auth, Interview state)
│       └── services/     # API client + MediaPipe face detection
├── .env                  # Environment variables (DO NOT commit)
└── supabase_schema.sql   # Database schema
```

## Quick Start

### Prerequisites

- Python 3.10+
- Node.js 18+
- A Supabase project
- Groq API key

### Backend

```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

The frontend runs on `http://localhost:5173` and proxies API calls to the backend on port 8000.

## Environment Variables

Create a `.env` file at the project root:

```env
SUPABASE_URL=your_supabase_url
SUPABASE_KEY=your_supabase_anon_key
GEMINI_API_KEY=your_gemini_api_key
GROQ_API_KEY=your_groq_api_key
```

> **Never commit your `.env` file to version control.**

## Database Setup

Run the SQL in `supabase_schema.sql` in your Supabase SQL Editor to create the required tables:

- `pusers` - Custom user table (email/password auth)
- `interview_history` - Interview session records with transcripts and AI feedback

## Face Detection

Uses **MediaPipe Blaze Face Short Range** model for real-time browser-based face detection via WebAssembly/GPU. Detection runs at ~3 FPS with bounding boxes drawn on the video canvas. If more than 1 face is detected during the interview, the session terminates immediately with a violation flag.

## License

This project is for educational purposes.
