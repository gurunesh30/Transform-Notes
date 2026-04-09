# 📝 Transform Notes

> **Analog to Digital Intelligence** — Convert handwritten notes into structured, searchable markdown using AI vision and graph databases.

Transform Notes is a full-stack application that bridges the gap between physical notes and digital documentation. Upload a photo of your handwriting, and the app will transcribe it into clean markdown, extract diagrams as interactive Mermaid.js charts, and store everything in a Neo4j graph database for instant retrieval.

---

## ✨ Features

- **AI-Powered OCR** — Uses Google Gemini's vision model to transcribe handwritten text with structure preservation (headers, bullets, equations).
- **Diagram Extraction** — Hand-drawn flowcharts and sketches are converted into Mermaid.js code and rendered as interactive SVG diagrams.
- **Graph Database Storage** — All notes are saved to Neo4j with title-based relationships, enabling fast search and retrieval.
- **Search & Download** — Search saved notes by title, preview them with full markdown rendering, and download as `.md` files.
- **Skeuomorphic UI** — A warm, paper-inspired design with tactile buttons, inset panels, and smooth micro-animations.

---

## 🏗️ Tech Stack

| Layer      | Technology                        |
|------------|-----------------------------------|
| Frontend   | React + TypeScript (Vite)         |
| Styling    | Vanilla CSS (Skeuomorphic Design) |
| Markdown   | react-markdown + remark-gfm      |
| Diagrams   | Mermaid.js                        |
| Backend    | FastAPI (Python)                  |
| AI Engine  | Google GenAI SDK (Gemini 2.5)     |
| Database   | Neo4j Graph Database              |
| Image Proc | Pillow (PIL)                      |

---

## 📂 Project Structure

```
Transform-Notes/
├── public/                     # Static assets
├── src/
│   ├── App.tsx                 # Main React component (UI + logic)
│   ├── index.css               # Full CSS design system
│   ├── main.tsx                # Vite entry point
│   ├── backend/
│   │   ├── main.py             # FastAPI server (transform, search, titles)
│   │   └── .env                # API keys & DB credentials (not committed)
│   └── database/
│       └── database.py         # Neo4j driver, queries, and schema
├── .gitignore
├── package.json
├── tsconfig.json
└── vite.config.ts
```

---

## 🛠️ Setup & Installation

### Prerequisites

- **Node.js** v18+
- **Python** 3.10+
- **Neo4j** Desktop or Aura (running on `bolt://127.0.0.1:7687`)

### 1. Clone the Repository

```bash
git clone https://github.com/your-username/Transform-Notes.git
cd Transform-Notes
```

### 2. Frontend Setup

```bash
npm install
```

### 3. Backend Setup

```bash
cd src/backend
pip install fastapi uvicorn google-genai Pillow python-dotenv neo4j pydantic-settings
```

### 4. Environment Variables

Create `src/backend/.env`:

```env
GEMINI_API_KEY=your_google_ai_api_key
NEO4J_URI=neo4j://127.0.0.1:7687
NEO4J_USERNAME=neo4j
NEO4J_PASSWORD=your_password
NEO4J_DATABASE=notes
```

> ⚠️ **Never commit your `.env` file.** It is excluded via `.gitignore`.

### 5. Run the Application

**Terminal 1 — Backend:**
```bash
cd src/backend
uvicorn main:app --reload
```

**Terminal 2 — Frontend:**
```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

---

## 🚀 Usage Walkthrough

### Digitizing a Note

1. Open the app at `localhost:5173`.
2. Enter a **title** (e.g., "Physics Chapter 3").
3. Upload or drag & drop a photo of your handwritten note.
4. Click **Digitize Note**.
5. The output panel displays your transcribed markdown with rendered diagrams.
6. Click **Download .md** to save the file locally.
7. The note is **automatically saved** to Neo4j under the provided title.

### Searching Saved Notes

1. Switch to the **Search Notes** tab.
2. Type a title keyword (e.g., "Physics").
3. All matching notes appear as cards with previews.
4. Click a card to view the full note with rendered diagrams.
5. Click **Download** on any card to get the `.md` file.

---

## 🔌 API Endpoints

| Method | Endpoint       | Description                                    |
|--------|----------------|------------------------------------------------|
| POST   | `/transform`   | Uploads an image + title, returns markdown     |
| GET    | `/search?q=..` | Searches notes by title (case-insensitive)     |
| GET    | `/titles`      | Lists all saved titles with note counts        |
| GET    | `/`            | Health check                                   |

---

## 📊 Database Schema (Neo4j)

```
(:Title {name: "Physics Chapter 3"})
  -[:HAS_NOTE]->
(:Note {content: "...", filename: "...", created_at: "..."})
```

- **Title nodes** are merged (reused if the same title is provided again).
- **Note nodes** are always created as new entries.
- The `HAS_NOTE` relationship enables one title to have many notes.

---

## 📄 License

This project is for educational and personal use.