import api from './api.js'
import { mockContacts, mockEntries, mockOwner, mockPending, mockSettings, mockVoiceNotes, mockWhatsAppStatus, USE_MOCK_DATA } from './mockData.js'

const wait = () => new Promise((resolve) => setTimeout(resolve, 350))

export async function fetchContacts(search = '', { page = 1, limit = 100 } = {}) {
  if (USE_MOCK_DATA) {
    await wait()
    const term = search.trim().toLowerCase()
    const items = term
      ? mockContacts.filter((contact) => [contact.name, contact.phone, ...(contact.aliases || [])].join(' ').toLowerCase().includes(term))
      : mockContacts
    const start = (page - 1) * limit
    return { items: items.slice(start, start + limit), page, limit, total: items.length, totalPages: Math.ceil(items.length / limit) }
  }
  const { data } = await api.get('/contacts', { params: { page, limit, search: search || undefined } })
  return data
}

export async function fetchContact(contactId) {
  if (USE_MOCK_DATA) {
    await wait()
    const contact = mockContacts.find((item) => item._id === contactId)
    if (!contact) throw new Error('Contact not found')
    return contact
  }
  const { data } = await api.get(`/contacts/${contactId}`)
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

export async function updateContact(contactId, changes) {
  if (USE_MOCK_DATA) {
    await wait()
    const contact = mockContacts.find((item) => item._id === contactId)
    if (!contact) throw new Error('Contact not found')
    Object.assign(contact, changes)
    return contact
  }
  const { data } = await api.patch(`/contacts/${contactId}`, changes)
  return data
}

export async function mergeContacts(primaryId, duplicateId) {
  if (USE_MOCK_DATA) {
    await wait()
    const primary = mockContacts.find((item) => item._id === primaryId)
    const duplicate = mockContacts.find((item) => item._id === duplicateId)
    if (!primary || !duplicate) throw new Error('Contact not found')
    primary.aliases = [...new Set([...(primary.aliases || []), duplicate.name, ...(duplicate.aliases || [])])]
    primary.balancePaise += duplicate.balancePaise || 0
    mockContacts.splice(mockContacts.indexOf(duplicate), 1)
    return { contact: primary, mergedContactId: duplicateId }
  }
  const { data } = await api.post(`/contacts/${primaryId}/merge`, { duplicateId })
  return data
}

export async function previewReminder(contactId) {
  if (USE_MOCK_DATA) {
    await wait()
    const contact = mockContacts.find((item) => item._id === contactId)
    if (!contact?.phone) throw new Error('Add a phone number before sending a reminder.')
    if ((contact.balancePaise || 0) <= 0) throw new Error('This contact has no outstanding Lena balance.')
    return { contact: { id: contact._id, name: contact.name, phone: contact.phone }, balancePaise: contact.balancePaise, message: `Namaste ${contact.name}, aapke khaate mein ₹${(contact.balancePaise / 100).toLocaleString('en-IN')} baaki hai. Payment ho chuka ho to is message ko ignore karein. Dhanyavaad.`, canSend: true, nextAvailableAt: null }
  }
  const { data } = await api.post('/reminders/preview', { contactId })
  return data
}

export async function sendReminder(contactId) {
  if (USE_MOCK_DATA) { await wait(); return { status: 'SENT', sentAt: new Date().toISOString() } }
  const { data } = await api.post('/reminders/send', { contactId })
  return data
}

export async function fetchPending({ page = 1, limit = 20 } = {}) {
  if (USE_MOCK_DATA) {
    await wait()
    const start = (page - 1) * limit
    return { items: mockPending.slice(start, start + limit), page, limit, total: mockPending.length, totalPages: Math.ceil(mockPending.length / limit) }
  }
  const { data } = await api.get('/pending', { params: { page, limit } })
  return data
}

export async function fetchContactEntries(contactId, { page = 1, limit = 20 } = {}) {
  if (USE_MOCK_DATA) {
    await wait()
    const contact = mockContacts.find((item) => item._id === contactId)
    const items = mockEntries[contactId] || []
    const start = (page - 1) * limit
    return { items: items.slice(start, start + limit), balancePaise: contact?.balancePaise || 0, total: items.length, page, limit, totalPages: Math.ceil(items.length / limit) }
  }
  const { data } = await api.get(`/contacts/${contactId}/entries`, { params: { page, limit } })
  return data
}

export async function createEntry(contactId, entry) {
  const hasAmountPaise = entry.amountPaise != null && entry.amountPaise !== '' && Number.isFinite(Number(entry.amountPaise))
  const amountPaise = hasAmountPaise
    ? Number(entry.amountPaise)
    : Math.round(Number(entry.amountRupees) * 100)
  if (USE_MOCK_DATA) {
    await wait()
    const direction = entry.type === 'ADD_CREDIT' || entry.type === 'PAYMENT_MADE' ? 1 : -1
    const created = { _id: `entry-${Date.now()}`, type: entry.type, amountPaise, direction, note: entry.note || '', source: 'manual', date: new Date().toISOString() }
    mockEntries[contactId] = [created, ...(mockEntries[contactId] || [])]
    const contact = mockContacts.find((item) => item._id === contactId)
    if (contact) contact.balancePaise = (contact.balancePaise || 0) + direction * amountPaise
    return created
  }
  const { data } = await api.post(`/contacts/${contactId}/entries`, {
    type: entry.type,
    amountPaise,
    note: entry.note || '',
  })
  return data
}

export async function undoEntry(entryId) {
  if (USE_MOCK_DATA) {
    await wait()
    for (const [contactId, entries] of Object.entries(mockEntries)) {
      const index = entries.findIndex((entry) => entry._id === entryId)
      if (index < 0) continue
      const original = entries[index]
      if (original.reversed || original.type === 'REVERSAL') {
        throw new Error('Entry has already been reversed')
      }
      entries[index] = { ...original, reversed: true }
      const reversal = {
        _id: `reversal-${Date.now()}`,
        type: 'REVERSAL',
        amountPaise: original.amountPaise,
        direction: -original.direction,
        note: original.note ? `Reversal: ${original.note}` : 'Reversal',
        source: 'manual',
        reversesEntryId: original._id,
        date: new Date().toISOString(),
      }
      entries.unshift(reversal)
      const contact = mockContacts.find((item) => item._id === contactId)
      if (contact) contact.balancePaise = (contact.balancePaise || 0) + reversal.direction * reversal.amountPaise
      return reversal
    }
    throw new Error('Entry not found')
  }
  const { data } = await api.post(`/entries/${entryId}/undo`)
  return data
}

export async function fetchVoiceNotes(params = {}) {
  if (USE_MOCK_DATA) {
    await wait()
    const filtered = params.status ? mockVoiceNotes.filter((item) => item.status === params.status) : mockVoiceNotes
    const page = Number(params.page || 1); const limit = Number(params.limit || 20); const start = (page - 1) * limit
    return { items: filtered.slice(start, start + limit), page, limit, total: filtered.length, totalPages: Math.ceil(filtered.length / limit) }
  }
  const { data } = await api.get('/voice', { params })
  return data
}

export async function rerunVoiceNote(noteId, transcript) {
  if (USE_MOCK_DATA) { await wait(); return { transcript, llmJson: { intent: 'UNKNOWN' }, decision: { final: 0.5, needsConfirm: true }, latencyMs: { llm: 0 } } }
  const { data } = await api.post(`/voice/${noteId}/rerun`, { transcript })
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

export async function fetchHealth(ollamaModel) {
  if (USE_MOCK_DATA) return { database: 'ready', whatsapp: 'ready', ollama: 'ready', ollamaModel: 'local', ollamaModels: [], stt: 'ready', sttModel: 'local' }
  const { data } = await api.get('/health', { params: ollamaModel ? { ollamaModel } : undefined })
  return data
}

export async function updateWhitelist(members) {
  if (USE_MOCK_DATA) return { whitelist: members.map((member) => typeof member === 'string' ? { number: member, role: 'staff', requiresApproval: false } : member) }
  const body = members.every((member) => typeof member === 'string') ? { numbers: members } : { members }
  const { data } = await api.put('/wa/whitelist', body)
  return data
}

export async function fetchReports() {
  if (USE_MOCK_DATA) return { aging: [], monthly: [] }
  const { data } = await api.get('/reports')
  return data
}

export async function fetchDashboardSummary() {
  if (USE_MOCK_DATA) {
    await wait()
    return {
      totals: { lenaPaise: mockContacts.reduce((sum, item) => sum + Math.max(item.balancePaise || 0, 0), 0), denaPaise: mockContacts.reduce((sum, item) => sum + Math.abs(Math.min(item.balancePaise || 0, 0)), 0), netPaise: 0 },
      contactCount: mockContacts.length,
      pendingCount: mockPending.length,
      pendingItems: mockPending.slice(0, 6),
      todayTransactions: 0,
      topDues: [...mockContacts].filter((item) => item.balancePaise > 0).sort((a, b) => b.balancePaise - a.balancePaise).slice(0, 5),
      recentContacts: mockContacts.slice(0, 5),
      recentEntries: [],
      recentVoiceNotes: mockVoiceNotes.slice(0, 5),
      monthly: [],
    }
  }
  const { data } = await api.get('/reports/summary')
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

export async function fetchProfile() {
  if (USE_MOCK_DATA) return { ...mockOwner, businessName: 'Munim Demo Store', businessType: 'Retail' }
  const { data } = await api.get('/auth/me')
  return data
}

export async function updateProfile(profile) {
  if (USE_MOCK_DATA) {
    Object.assign(mockOwner, profile)
    return { ...mockOwner }
  }
  const { data } = await api.patch('/auth/me', profile)
  return data
}

export async function changeOwnerPassword(passwords) {
  if (USE_MOCK_DATA) return { accessToken: 'munim-mock-access-token', owner: { ...mockOwner } }
  const { data } = await api.patch('/auth/me/password', passwords)
  return data
}

export async function fetchFeedback({ page = 1, limit = 20, status } = {}) {
  if (USE_MOCK_DATA) return { items: [], page, limit, total: 0, totalPages: 0 }
  const { data } = await api.get('/feedback', { params: { page, limit, ...(status ? { status } : {}) } })
  return data
}

export async function updateFeedbackStatus(id, status) {
  if (USE_MOCK_DATA) return { _id: id, status }
  const { data } = await api.patch(`/feedback/${id}`, { status })
  return data
}
