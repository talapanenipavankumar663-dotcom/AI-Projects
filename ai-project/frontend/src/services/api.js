
import axios from 'axios'

const api = axios.create({
  baseURL:
    import.meta.env.VITE_API_BASE_URL ||
    (import.meta.env.PROD ? '/api/v1' : 'http://localhost:8000/api/v1'),
  timeout: 120000,
})

// Attach authentication token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('nexus_access_token')

  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }

  return config
})

// Health
export function getHealth() {
  return api.get('/health')
}

export function getDatabaseHealth() {
  return api.get('/health/database')
}

// Authentication
export function loginUser(email, password) {
  const formData = new URLSearchParams()
  formData.append('username', email)
  formData.append('password', password)

  return api.post('/auth/login', formData, {
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
  })
}

export function getCurrentUser() {
  return api.get('/auth/me')
}

export function uploadProfilePhoto(file) {
  const formData = new FormData()
  formData.append('file', file)

  return api.post('/auth/me/profile-photo', formData)
}

export function getProfilePhoto() {
  return api.get('/auth/me/profile-photo', {
    responseType: 'blob',
  })
}

export function registerUser(userData) {
  return api.post('/auth/register', userData)
}

export function logoutUser() {
  localStorage.removeItem('nexus_access_token')
}

// Documents
export function getDocuments() {
  return api.get('/documents/')
}

export function getDocumentFile(documentId) {
  return api.get(`/documents/${documentId}/view`, {
    responseType: 'blob',
  })
}

export function uploadDocument(file, onUploadProgress) {
  const formData = new FormData()
  formData.append('file', file)

  return api.post('/documents/upload', formData, { onUploadProgress })
}

export function processDocument(documentId) {
  return api.post(`/documents/${documentId}/process`)
}

export function deleteDocument(documentId) {
  return api.delete(`/documents/${documentId}`)
}

// Conversations
export function getConversations() {
  return api.get('/conversations/')
}

// Agent executions
export function getAgentExecutions() {
  return api.get('/agent-executions/')
}

export function getAgentExecution(executionId) {
  return api.get(`/agent-executions/${executionId}`)
}

// Evaluations
export function getEvaluationReport() {
  return api.get('/evaluation/report')
}

export function getEvaluationHistory() {
  return api.get('/evaluation/history')
}

export function evaluateRAGResponse(data) {
  return api.post('/evaluation/evaluate', data)
}

// AI Assistant - Conversations
export function createConversation(data = {}) {
  return api.post('/conversations/', data)
}

export function getConversation(conversationId) {
  return api.get(`/conversations/${conversationId}`)
}

export function sendChatMessage(conversationId, question) {
  return api.post(`/conversations/${conversationId}/chat`, {
    question,
    top_k: 5,
  })
}

export function deleteConversation(conversationId) {
  return api.delete(`/conversations/${conversationId}`)
}

// Team Members
export function getTeamMembers() {
  return api.get('/team/')
}

export function createTeamMember(memberData) {
  return api.post('/team/', memberData)
}

export function updateTeamMemberStatus(memberId, isActive) {
  return api.patch(`/team/${memberId}/status`, {
    is_active: isActive,
  })
}

export default api



// Company Settings

export function getCompanySettings() {
  return api.get('/company/settings')
}

export function updateCompanySettings(companyData) {
  return api.patch('/company/settings', companyData)
}
