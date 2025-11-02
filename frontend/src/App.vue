<template>
  <div class="app">
    <header>
      <h1>📝 Мои заметки</h1>
    </header>

    <main>
      <!-- Форма создания/редактирования -->
      <div class="note-form">
        <h2>{{ editingNote ? 'Редактировать заметку' : 'Новая заметка' }}</h2>
        <input
          v-model="currentNote.title"
          type="text"
          placeholder="Заголовок..."
          class="input-title"
        />
        <textarea
          v-model="currentNote.content"
          placeholder="Содержание заметки..."
          class="textarea-content"
        ></textarea>
        <div class="form-buttons">
          <button @click="saveNote" class="btn btn-primary">
            {{ editingNote ? 'Сохранить' : 'Создать' }}
          </button>
          <button v-if="editingNote" @click="cancelEdit" class="btn btn-secondary">
            Отмена
          </button>
        </div>
      </div>

      <!-- Список заметок -->
      <div class="notes-container">
        <h2>Ваши заметки ({{ notes.length }})</h2>
        <div v-if="loading" class="loading">Загрузка...</div>
        <div v-else-if="notes.length === 0" class="empty">
          Пока нет заметок. Создайте первую!
        </div>
        <div v-else class="notes-grid">
          <div
            v-for="note in notes"
            :key="note.id"
            class="note-card"
          >
            <div class="note-header">
              <h3>{{ note.title }}</h3>
              <div class="note-actions">
                <button @click="editNote(note)" class="btn-icon">✏️</button>
                <button @click="deleteNote(note.id)" class="btn-icon">🗑️</button>
              </div>
            </div>
            <p class="note-content">{{ note.content }}</p>
            <div class="note-footer">
              <span class="note-date">{{ formatDate(note.created_at) }}</span>
            </div>
          </div>
        </div>
      </div>
    </main>
  </div>
</template>

<script>
import { ref, onMounted } from 'vue'
import api from './api'

export default {
  name: 'App',
  setup() {
    const notes = ref([])
    const loading = ref(true)
    const editingNote = ref(null)
    const currentNote = ref({
      title: '',
      content: ''
    })

    // Загрузка заметок
    const loadNotes = async () => {
      try {
        loading.value = true
        const response = await api.getNotes()
        notes.value = response.data
      } catch (error) {
        console.error('Ошибка загрузки заметок:', error)
        alert('Не удалось загрузить заметки')
      } finally {
        loading.value = false
      }
    }

    // Создание заметки
    const saveNote = async () => {
      if (!currentNote.value.title.trim() || !currentNote.value.content.trim()) {
        alert('Заполните заголовок и содержание')
        return
      }

      try {
        if (editingNote.value) {
          // Обновление
          await api.updateNote(editingNote.value.id, currentNote.value)
        } else {
          // Создание
          await api.createNote(currentNote.value)
        }
        
        resetForm()
        await loadNotes()
      } catch (error) {
        console.error('Ошибка сохранения:', error)
        alert('Не удалось сохранить заметку')
      }
    }

    // Редактирование заметки
    const editNote = (note) => {
      editingNote.value = note
      currentNote.value = {
        title: note.title,
        content: note.content
      }
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }

    // Отмена редактирования
    const cancelEdit = () => {
      resetForm()
    }

    // Удаление заметки
    const deleteNote = async (id) => {
      if (!confirm('Удалить эту заметку?')) return

      try {
        await api.deleteNote(id)
        await loadNotes()
      } catch (error) {
        console.error('Ошибка удаления:', error)
        alert('Не удалось удалить заметку')
      }
    }

    // Сброс формы
    const resetForm = () => {
      currentNote.value = { title: '', content: '' }
      editingNote.value = null
    }

    // Форматирование даты
    const formatDate = (dateString) => {
      if (!dateString) return ''
      const date = new Date(dateString)
      return date.toLocaleDateString('ru-RU', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      })
    }

    // Загрузка при монтировании
    onMounted(() => {
      loadNotes()
    })

    return {
      notes,
      loading,
      editingNote,
      currentNote,
      saveNote,
      editNote,
      cancelEdit,
      deleteNote,
      formatDate
    }
  }
}
</script>

