import { useEffect, useState } from 'react'

function buildWaveform(audioBuffer, bars = 72) {
  const channel = audioBuffer.getChannelData(0)
  const samplesPerBar = Math.max(1, Math.floor(channel.length / bars))
  return Array.from({ length: bars }, (_, index) => {
    const start = index * samplesPerBar
    const end = Math.min(channel.length, start + samplesPerBar)
    let peak = 0
    for (let i = start; i < end; i += 1) peak = Math.max(peak, Math.abs(channel[i]))
    return Math.max(0.08, peak)
  })
}

export default function WaveformAudio({ src, noteId }) {
  const [waveform, setWaveform] = useState([])
  const [progress, setProgress] = useState(0)
  const [duration, setDuration] = useState(0)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    let context
    setWaveform([]); setError('')
    async function decode() {
      try {
        const response = await fetch(src)
        if (!response.ok) throw new Error('Audio could not be loaded.')
        const bytes = await response.arrayBuffer()
        context = new window.AudioContext()
        const decoded = await context.decodeAudioData(bytes)
        if (!cancelled) setWaveform(buildWaveform(decoded))
      } catch { if (!cancelled) setError('Waveform preview is unavailable. Audio playback is still available below.') }
      finally { await context?.close().catch(() => {}) }
    }
    decode()
    return () => { cancelled = true; context?.close().catch(() => {}) }
  }, [src])

  return <div className="mt-3 rounded-lg border border-line bg-surface-muted p-3" aria-label={`Audio playback for note ${noteId}`}>
    {waveform.length > 0 && <div className="mb-3 flex h-12 items-center gap-[2px] overflow-hidden" role="img" aria-label="Audio waveform"><div className="flex h-full w-full items-center justify-between gap-[2px]">{waveform.map((amplitude, index) => <span key={index} className={`min-w-[2px] flex-1 rounded-full ${index / waveform.length <= progress ? 'bg-primary' : 'bg-muted/40'}`} style={{ height: `${Math.max(12, Math.round(amplitude * 100))}%` }} />)}</div></div>}
    <audio className="w-full" controls preload="metadata" src={src} onLoadedMetadata={(event) => setDuration(event.currentTarget.duration || 0)} onTimeUpdate={(event) => setProgress(event.currentTarget.duration ? event.currentTarget.currentTime / event.currentTarget.duration : 0)} />
    <div className="mt-1 flex justify-between text-[10px] text-muted"><span>{duration ? `${Math.round(duration)} sec` : 'Audio clip'}</span>{error && <span>{error}</span>}</div>
  </div>
}
