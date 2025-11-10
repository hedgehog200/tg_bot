import axios from 'axios'

const api = axios.create({
  baseURL: 'http://localhost:8000',
  headers: {
    'Content-Type': 'application/json'
  }
})

export default {
  // Получить все заметки
  getNotes() {
    return api.get('/api/notes')
  },

  // Получить заметку по ID
  getNote(id) {
    return api.get(`/api/notes/${id}`)
  },

  // Создать заметку
  createNote(note) {
    return api.post('/api/notes', note)
  },

  // Обновить заметку
  updateNote(id, note) {
    return api.put(`/api/notes/${id}`, note)
  },

  // Удалить заметку
  deleteNote(id) {
    return api.delete(`/api/notes/${id}`)
  }
}

