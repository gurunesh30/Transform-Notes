from fastapi import FastAPI, UploadFile, File, HTTPException, Form, Query
from fastapi.middleware.cors import CORSMiddleware
from google import genai
from PIL import Image
import io
import os
import re
import traceback
from dotenv import load_dotenv

# Add the project root to path so we can import from src.database
import sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', '..'))

from src.database.database import db

# Load environment variables with explicit path
env_path = os.path.join(os.path.dirname(__file__), '.env')
load_dotenv(dotenv_path=env_path)

app = FastAPI()

# Enable CORS for the React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize GenAI Client
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
if not GEMINI_API_KEY or GEMINI_API_KEY == "your_api_key_here":
    print("CRITICAL ERROR: GEMINI_API_KEY is not set correctly in src/backend/.env")
    GEMINI_API_KEY = ""

client = genai.Client(api_key=GEMINI_API_KEY)


# --- Startup / Shutdown Events ---
@app.on_event("startup")
async def startup():
    try:
        db.connect()
        print("Neo4j database connected successfully!")
    except Exception as e:
        print(f"WARNING: Could not connect to Neo4j: {e}")
        print("Note saving/searching will not work, but transformation will still function.")


@app.on_event("shutdown")
async def shutdown():
    db.close()


# --- Transform Endpoint ---
@app.post("/transform")
async def transform_note(
    file: UploadFile = File(...),
    title: str = Form("")
):
    if not GEMINI_API_KEY:
        raise HTTPException(status_code=500, detail="Gemini API Key not configured on server.")
        
    try:
        # 1. Read the uploaded file
        contents = await file.read()
        
        # 2. Process the image using Pillow
        image = Image.open(io.BytesIO(contents))
        
        # 3. Use Gemini to digitize the note
        response = client.models.generate_content(
            model="gemini-2.5-flash-lite",
            contents=[
                "Transcribe this handwritten note into clear, formatted markdown text. "
                "Maintain the structure, bullet points, and headers of the original note. "
                "IMPORTANT: If there are diagrams, flowcharts, or spatial sketches, "
                "DO NOT just describe them. Instead, represent them exactly as valid Mermaid.js code "
                "inside ```mermaid code blocks. "
                "Return ONLY the raw markdown content. Do NOT wrap in outer code fences.",
                image
            ]
        )

        # Post-process: strip code fences if Gemini still wraps them
        result_text = response.text.strip()
        result_text = re.sub(r'^```(?:markdown|md)?\s*\n', '', result_text)
        result_text = re.sub(r'\n```\s*$', '', result_text)

        # 4. Save to Neo4j if a title is provided
        saved = False
        if title and title.strip():
            try:
                db.save_note(
                    title=title.strip(),
                    content=result_text,
                    filename=file.filename or "untitled.md"
                )
                saved = True
                print(f"Note saved to Neo4j under title: '{title.strip()}'")
            except Exception as db_err:
                print(f"WARNING: Could not save to Neo4j: {db_err}")
                traceback.print_exc()

        return {
            "text": result_text,
            "filename": file.filename,
            "saved": saved,
            "status": "success"
        }
        
    except Exception as e:
        print("ERROR during transformation:")
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))


# --- Search Endpoint ---
@app.get("/search")
async def search_notes(q: str = Query(..., description="Search query for note title")):
    try:
        results = db.search_notes_by_title(q)
        return {
            "results": results,
            "count": len(results),
            "query": q
        }
    except Exception as e:
        print(f"ERROR during search: {e}")
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))


# --- List All Titles Endpoint ---
@app.get("/titles")
async def list_titles():
    try:
        titles = db.get_all_titles()
        return {"titles": titles}
    except Exception as e:
        print(f"ERROR fetching titles: {e}")
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/")
async def root():
    return {"message": "Transform Notes API is running!"}
