import api from './api.js'
import { mockContacts, mockEntries, mockPending, mockSettings, mockVoiceNotes, mockWhatsAppStatus, USE_MOCK_DATA } from './mockData.js'

const wait = () => new Promise((resolve) => setTimeout(resolve, 350))

export async function fetchContacts(search = '') {
  if (USE_MOCK_DATA) {
    await wait()
    const term = search.trim().toLowerCase()
    const items = term
      ? mockContacts.filter((contact) => [contact.name, contact.phone, ...(contact.aliases || [])].join(' ').toLowerCase().includes(term))
      : mockContacts
    return { items, page: 1, limit: 100, total: items.length, totalPages: 1 }
  }
  const { data } = await api.get('/contacts', { params: { page: 1, limit: 100, search: search || undefined } })
  return data
}

export async function createContact(contact) {
  if (USE_MOCK_DATA) {
    await wait()
    const created = { _id: `contact-${Date.now()}`, aliases: [], balancePaise: 0, createdAt: new Date().toISOString(), ...contact }
    mockContacts.unshift(created)
    return created
  }
  const { data } = await api.post('/contacts', contact)
  return data
}

export async function fetchPending() {
  if (USE_MOCK_DATA) {
    await wait()
    return { items: mockPending, total: mockPending.length }
  }
  const { data } = await api.get('/pending')
  return data
}

export async function fetchContactEntries(contactId) {
  if (USE_MOCK_DATA) {
    await wait()
    const contact = mockContacts.find((item) => item._id === contactId)
    const items = mockEntries[contactId] || []
    return { items, balancePaise: contact?.balancePaise || 0, total: items.length }
  }
  const { data } = await api.get(`/contacts/${contactId}/entries`)
  return data
}

export async function createEntry(contactId, entry) {
  if (USE_MOCK_DATA) {
    await wait()
    const amountPaise = Math.round(Number(entry.amountRupees) * 100)
    const direction = entry.type === 'ADD_CREDIT' || entry.type === 'PAYMENT_MADE' ? 1 : -1
    const created = { _id: `entry-${Date.now()}`, type: entry.type, amountPaise, direction, note: entry.note || '', source: 'manual', date: new Date().toISOString() }
    mockEntries[contactId] = [created, ...(mockEntries[contactId] || [])]
    const contact = mockContacts.find((item) => item._id === contactId)
    if (contact) contact.balancePaise = (contact.balancePaise || 0) + direction * amountPaise
    return created
  }
  const { data } = await api.post(`/contacts/${contactId}/entries`, {
    type: entry.type,
    amountPaise: Math.round(Number(entry.amountRupees) * 100),
    note: entry.note || '',
  })
  return data
}

export async function undoEntry(entryId) {
  if (USE_MOCK_DATA) {
    await wait()
    Object.values(mockEntries).forEach((entries) => {
      const index = entries.findIndex((entry) => entry._id === entryId)
      if (index >= 0) entries[index] = { ...entries[index], type: 'REVERSAL', reversed: true }
    })
    return { _id: `reversal-${Date.now()}` }
  }
  const { data } = await api.post(`/entries/${entryId}/undo`)
  return data
}

export async function fetchVoiceNotes(params = {}) {
  if (USE_MOCK_DATA) {
    await wait()
    return { items: mockVoiceNotes, total: mockVoiceNotes.length }
  }
  const { data } = await api.get('/voice', { params })
  return data
}

export async function confirmPending(pendingId, confirmation = {}) {
  if (USE_MOCK_DATA) {
    await wait()
    const index = mockPending.findIndex((item) => item._id === pendingId)
    if (index >= 0) mockPending.splice(index, 1)
    return { confirmed: true }
  }
  const { data } = await api.post(`/pending/${pendingId}/confirm`, confirmation)
  return data
}

export async function cancelPending(pendingId) {
  if (USE_MOCK_DATA) {
    await wait()
    const index = mockPending.findIndex((item) => item._id === pendingId)
    if (index >= 0) mockPending.splice(index, 1)
    return { cancelled: true }
  }
  const { data } = await api.post(`/pending/${pendingId}/cancel`)
  return data
}

export async function fetchWhatsAppStatus() {
  if (USE_MOCK_DATA) {
    await wait(200)
    return { ...mockWhatsAppStatus, updatedAt: new Date().toISOString() }
  }
  const { data } = await api.get('/wa/status')
  return data
}

export async function connectWhatsApp() {
  if (USE_MOCK_DATA) return fetchWhatsAppStatus()
  const { data } = await api.post('/wa/connect')
  return data
}

export async function logoutWhatsApp() {
  if (USE_MOCK_DATA) return { state: 'DISCONNECTED', qr: null }
  const { data } = await api.post('/wa/logout')
  return data
}

export async function fetchHealth() {
  if (USE_MOCK_DATA) return { database: 'ready', whatsapp: 'ready', ollama: 'ready', stt: 'ready' }
  const { data } = await api.get('/health')
  return data
}

export async function updateWhitelist(numbers) {
  if (USE_MOCK_DATA) return { whitelist: numbers }
  const { data } = await api.put('/wa/whitelist', { numbers })
  return data
}

export async function fetchReports() {
  if (USE_MOCK_DATA) return { aging: [], monthly: [] }
  const { data } = await api.get('/reports')
  return data
}

export async function downloadReportCsv() {
  if (USE_MOCK_DATA) return null
  const response = await api.get('/reports/export.csv', { responseType: 'blob' })
  const url = URL.createObjectURL(response.data)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = 'munim-ledger.csv'
  anchor.click()
  URL.revokeObjectURL(url)
}

export async function fetchVoiceAudio(noteId) {
  if (USE_MOCK_DATA) return null
  const response = await api.get(`/voice/${noteId}/audio`, { responseType: 'blob' })
  return URL.createObjectURL(response.data)
}

export async function fetchSettings() {
  if (USE_MOCK_DATA) {
    await wait()
    return { ...mockSettings }
  }
  const { data } = await api.get('/settings')
  return data
}

export async function updateSettings(settings) {
  if (USE_MOCK_DATA) {
    await wait()
    Object.assign(mockSettings, settings)
    return { ...mockSettings }
  }
  const { data } = await api.patch('/settings', settings)
  return data
}
