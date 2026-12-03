export const USE_MOCK_DATA = import.meta.env.VITE_USE_MOCK_DATA !== 'false'

export const mockOwner = {
  id: 'owner-demo',
  name: 'Rakesh Sharma',
  email: 'owner@munim.local',
}

export const mockContacts = [
  { _id: 'contact-1', name: 'Naman Gupta', phone: '9876543210', aliases: ['Naman'], balancePaise: 12500, createdAt: '2026-12-01T09:20:00.000Z' },
  { _id: 'contact-2', name: 'Raman Kumar', phone: '9898989898', aliases: ['Ramu'], balancePaise: -7500, createdAt: '2026-11-29T12:10:00.000Z' },
  { _id: 'contact-3', name: 'Priya Stores', phone: '9811112233', aliases: [], balancePaise: 42000, createdAt: '2026-11-25T08:45:00.000Z' },
  { _id: 'contact-4', name: 'Deepak Dairy', phone: '', aliases: ['Deepak'], balancePaise: -18000, createdAt: '2026-11-20T15:30:00.000Z' },
  { _id: 'contact-5', name: 'Sunita Traders', phone: '9765432100', aliases: ['Sunita'], balancePaise: 360000, createdAt: '2026-11-18T11:00:00.000Z' },
]

const pendingExpiry = () => new Date(Date.now() + 10 * 60 * 1000).toISOString()

export const mockPending = [
  { _id: 'pending-1', proposal: { type: 'NAME_CONFIRMATION', amountPaise: 15000 }, options: ['Raman', 'Naman'], status: 'PENDING', createdAt: '2026-12-03T08:10:00.000Z', expiresAt: pendingExpiry() },
  { _id: 'pending-2', proposal: { type: 'AMOUNT_CONFIRMATION', amountPaise: 25000 }, options: ['haan', 'nahi'], status: 'PENDING', createdAt: '2026-12-03T07:45:00.000Z', expiresAt: pendingExpiry() },
]

export const mockVoiceNotes = [
  { _id: 'voice-1', kind: 'VOICE', status: 'APPLIED', transcript: 'Naman ke naam pe sau rupaye udhaar chadha de', sttConfidence: 0.96, parserAmountPaise: 10000, confidence: 0.96, llmJson: { intent: 'ADD_CREDIT', name: 'Naman', amountRupees: 100, note: 'doodh' }, latencyMs: { stt: 820, llm: 410 }, createdAt: '2026-12-03T10:42:00.000Z' },
  { _id: 'voice-2', kind: 'TEXT', status: 'AWAITING_CONFIRMATION', transcript: 'Raman ne dedh sau lauta diye', sttConfidence: 1, parserAmountPaise: 15000, confidence: 0.54, llmJson: { intent: 'NAME_CONFIRMATION', name: null, amountRupees: 150 }, latencyMs: { stt: 0, llm: 620 }, createdAt: '2026-12-03T09:18:00.000Z' },
  { _id: 'voice-3', kind: 'VOICE', status: 'APPLIED', transcript: 'Priya Store se do hazaar lena hai', sttConfidence: 0.91, parserAmountPaise: 200000, confidence: 0.88, llmJson: { intent: 'ADD_CREDIT', name: 'Priya', amountRupees: 2000, note: '' }, latencyMs: { stt: 1260, llm: 530 }, createdAt: '2026-12-02T17:03:00.000Z' },
]

export const mockEntries = {
  'contact-1': [
    { _id: 'entry-1', type: 'ADD_CREDIT', amountPaise: 10000, direction: 1, note: 'doodh', source: 'voice', date: '2026-12-03T10:42:00.000Z' },
    { _id: 'entry-2', type: 'PAYMENT_RECEIVED', amountPaise: 2500, direction: -1, note: 'cash payment', source: 'whatsapp', date: '2026-12-02T14:20:00.000Z' },
    { _id: 'entry-3', type: 'ADD_CREDIT', amountPaise: 5000, direction: 1, note: 'kirana', source: 'manual', date: '2026-12-01T11:10:00.000Z' },
  ],
  'contact-2': [
    { _id: 'entry-4', type: 'PAYMENT_RECEIVED', amountPaise: 7500, direction: -1, note: 'cash', source: 'text', date: '2026-12-02T09:30:00.000Z' },
  ],
}

export const mockWhatsAppStatus = {
  state: 'DISCONNECTED',
  qr: null,
  linkedNumber: '',
  updatedAt: new Date().toISOString(),
}

export const mockSettings = {
  confThreshold: 0.75,
  bigAmountPaise: 500000,
}

