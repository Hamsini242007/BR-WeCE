import { useState, useEffect, useRef } from 'react'
import { MAX_REQUEST_CHARS } from '../shared/requestLimits.js'

function DappledBackground() {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const INK = '47, 50, 47'
    let seed = 23
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647

    const branches = Array.from({ length: 9 }, (_, i) => ({
      x: -0.05 + i * 0.14 + rand() * 0.08,
      y: -0.12 - rand() * 0.08,
      angle: Math.PI * (0.6 + rand() * 0.1),
      length: 0.55 + rand() * 0.45,
      sway: 0.018 + rand() * 0.02,
      period: 7 + rand() * 5,
      phase: rand() * Math.PI * 2,
      leaves: Array.from({ length: 18 + Math.floor(rand() * 10) }, () => ({
        at: 0.08 + rand() * 0.92,
        side: rand() < 0.5 ? -1 : 1,
        droop: 0.12 + rand() * 0.28,
        length: 0.14 + rand() * 0.12,
        width: 0.028 + rand() * 0.022,
        flutter: 1.2 + rand() * 1.8,
        give: 0.05 + rand() * 0.13,
        phase: rand() * Math.PI * 2,
      })),
    }))

    function leaf(width) {
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.quadraticCurveTo(0.45, -width, 1, 0)
      ctx.quadraticCurveTo(0.45, width, 0, 0)
      ctx.fill()
    }

    function size() {
      const r = canvas.getBoundingClientRect()
      canvas.width = 480
      canvas.height = Math.max(1, Math.round((480 * r.height) / Math.max(1, r.width)))
    }

    function draw(t) {
      const W = canvas.width
      const H = canvas.height
      ctx.clearRect(0, 0, W, H)

      const L = Math.max(W, H * 0.65)
      const left = (W - L) / 2

      const wall = ctx.createLinearGradient(0, 0, 0, Math.min(H, L * 1.2))
      wall.addColorStop(0, `rgba(${INK}, 0.16)`)
      wall.addColorStop(1, `rgba(${INK}, 0.05)`)
      ctx.fillStyle = wall
      ctx.fillRect(0, 0, W, H)

      ctx.fillStyle = `rgba(${INK}, 0.085)`
      ctx.strokeStyle = `rgba(${INK}, 0.05)`
      ctx.lineCap = 'round'

      for (const b of branches) {
        const gust = 0.55 + 0.45 * Math.sin(t / 9 + b.phase * 0.3) * Math.sin(t / 4.3 + 1 + b.phase * 0.2)
        const a = b.angle + (Math.sin((t * Math.PI * 2) / b.period + b.phase) * b.sway + Math.sin(t * 1.1 + b.phase) * b.sway * 0.35) * (0.6 + gust)
        const x0 = left + b.x * L
        const y0 = b.y * L
        const dx = Math.cos(a)
        const dy = Math.sin(a)

        ctx.lineWidth = L * 0.004
        ctx.beginPath()
        ctx.moveTo(x0, y0)
        ctx.lineTo(x0 + dx * b.length * L, y0 + dy * b.length * L)
        ctx.stroke()

        for (const l of b.leaves) {
          const along = l.at * b.length * L
          const sway = a + l.side * l.droop + (Math.sin(t * l.flutter + l.phase) * l.give + Math.sin(t * l.flutter * 2.3 + l.phase * 1.7) * l.give * 0.3) * (0.4 + l.at) * (0.5 + gust)
          ctx.save()
          ctx.translate(x0 + dx * along, y0 + dy * along)
          ctx.rotate(sway)
          ctx.scale(l.length * L, l.length * L)
          leaf(l.width / l.length)
          ctx.restore()
        }
      }

      const sun = ctx.createRadialGradient(W * 0.5, H * 0.42, 0, W * 0.5, H * 0.42, W * 0.36)
      sun.addColorStop(0, 'rgba(0, 0, 0, 0.55)')
      sun.addColorStop(1, 'rgba(0, 0, 0, 0)')
      ctx.globalCompositeOperation = 'destination-out'
      ctx.fillStyle = sun
      ctx.fillRect(0, 0, W, H)
      ctx.globalCompositeOperation = 'source-over'
    }

    let running = !still && !document.hidden
    let last = 0
    let rafId

    function frame(now) {
      if (!running) return
      if (now - last > 33) {
        last = now
        draw(now / 1000)
      }
      rafId = requestAnimationFrame(frame)
    }

    size()
    draw(0)
    if (running) rafId = requestAnimationFrame(frame)

    const onResize = () => {
      size()
      draw(performance.now() / 1000)
    }

    const onVisibility = () => {
      if (still) return
      running = !document.hidden
      if (running) rafId = requestAnimationFrame(frame)
      else cancelAnimationFrame(rafId)
    }

    window.addEventListener('resize', onResize)
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      running = false
      cancelAnimationFrame(rafId)
      window.removeEventListener('resize', onResize)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])

  return (
    <>
      <div className="berry-paper-base" aria-hidden="true" />
      <div className="dappled-light" aria-hidden="true" />
      <canvas ref={canvasRef} className="dappled-canopy" aria-hidden="true" />
      <div className="dappled-grain" aria-hidden="true" />
    </>
  )
}

export default function LandingPage({ onSubmit }) {
  const [request, setRequest] = useState('')

  const handleSubmit = () => {
    if (!request.trim()) {
      alert('Please paste a project request first.')
      return
    }
    onSubmit(request.trim())
  }

  return (
    <main className="relative min-h-screen px-6 text-[#2F322F]">
      <DappledBackground />

      <div className="relative z-10 mx-auto flex min-h-screen max-w-4xl flex-col justify-center">
        <div className="mb-10">
          <p className="mb-2 ml-2 text-sm font-medium uppercase tracking-[0.3em] text-[#2F322F]/60">
            Project clarity tool
          </p>

          <h1 className="text-6xl font-normal tracking-tight sm:text-8xl">
            Brief<em className="italic">Ready</em>
          </h1>

          <p className="mt-3 ml-3 max-w-xl text-lg leading-8 text-[#2F322F]/70">
            <em>Know what's confirmed. Ask for the rest.</em>
          </p>
        </div>

        <div className="max-w-3xl">
          <label
            htmlFor="request"
            className="mb-2 ml-2 block text-sm font-medium text-[#2F322F]/75"
          >
            Paste your client's project request here.
          </label>

          <div className="relative">
            <textarea
              id="request"
              rows="7"
              value={request}
              maxLength={MAX_REQUEST_CHARS}
              onChange={(event) => setRequest(event.target.value)}
              aria-describedby="request-character-count"
              className="w-full resize-none rounded-2xl border border-[#2F322F]/15 bg-[#F0F3EE]/60 p-5 pb-12 text-[#2F322F] outline-none backdrop-blur-sm placeholder:text-[#2F322F]/40 focus:border-[#2F322F]/40"
              placeholder="Example: I need a modern website for my bakery, quickly. It should have a gallery and a contact form."
            />
            <span
              id="request-character-count"
              aria-live="polite"
              className={`pointer-events-none absolute bottom-5 right-5 text-sm tabular-nums ${
                request.length >= MAX_REQUEST_CHARS
                  ? 'font-semibold text-red-600'
                  : 'text-[#2F322F]/55'
              }`}
            >
              {request.length}/{MAX_REQUEST_CHARS}
            </span>
          </div>

          <div className="mt-5 flex items-center justify-between">
            <span className="text-xs text-[#2F322F]/55">
              Paste → clarify → build
            </span>

            <button
              type="button"
              onClick={handleSubmit}
              className="rounded-xl bg-[#2F322F] px-6 py-3 font-normal italic text-[#F0F3EE] transition hover:bg-[#2F322F]/85"
            >
              Analyse request →
            </button>
          </div>
        </div>
      </div>
    </main>
  )
}
