from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime
import uvicorn

app = FastAPI(title="Notes API", version="1.0.0")

# Настройка CORS для работы с Vue.js
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000", "http://localhost:8080"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Модель заметки
class Note(BaseModel):
    id: Optional[int] = None
    title: str
    content: str
    created_at: Optional[str] = None

# Хранилище заметок (в реальном приложении использовать БД)
notes_db = []
next_id = 1

@app.get("/")
async def root():
    return {"message": "Notes API", "status": "running"}

@app.get("/api/notes", response_model=List[Note])
async def get_notes():
    """Получить все заметки"""
    return notes_db

@app.get("/api/notes/{note_id}", response_model=Note)
async def get_note(note_id: int):
    """Получить заметку по ID"""
    note = next((n for n in notes_db if n["id"] == note_id), None)
    if not note:
        raise HTTPException(status_code=404, detail="Note not found")
    return note

@app.post("/api/notes", response_model=Note)
async def create_note(note: Note):
    """Создать новую заметку"""
    global next_id
    new_note = {
        "id": next_id,
        "title": note.title,
        "content": note.content,
        "created_at": datetime.now().isoformat()
    }
    notes_db.append(new_note)
    next_id += 1
    return new_note

@app.put("/api/notes/{note_id}", response_model=Note)
async def update_note(note_id: int, note: Note):
    """Обновить заметку"""
    note_index = next((i for i, n in enumerate(notes_db) if n["id"] == note_id), None)
    if note_index is None:
        raise HTTPException(status_code=404, detail="Note not found")
    
    updated_note = {
        "id": note_id,
        "title": note.title,
        "content": note.content,
        "created_at": notes_db[note_index]["created_at"]
    }
    notes_db[note_index] = updated_note
    return updated_note

@app.delete("/api/notes/{note_id}")
async def delete_note(note_id: int):
    """Удалить заметку"""
    note_index = next((i for i, n in enumerate(notes_db) if n["id"] == note_id), None)
    if note_index is None:
        raise HTTPException(status_code=404, detail="Note not found")
    
    deleted_note = notes_db.pop(note_index)
    return {"message": "Note deleted", "note": deleted_note}

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)

