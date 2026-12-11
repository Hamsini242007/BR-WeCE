import { useState, useEffect, useRef } from 'react'
import './App.css'


const checklist = [
  { name: 'Project type', status: 'Confirmed' },
  { name: 'Business type', status: 'Confirmed' },
  { name: 'Gallery', status: 'Confirmed' },
  { name: 'Contact form', status: 'Confirmed' },
  { name: 'Number of pages', status: 'To be confirmed' },
  { name: 'Design style', status: 'To be confirmed' },
  { name: 'Brand assets', status: 'To be confirmed' },
  { name: 'Content supplier', status: 'To be confirmed' },
  { name: 'Deadline', status: 'To be confirmed' },
  { name: 'Budget', status: 'To be confirmed' },
]

const questions = [
  'Which pages should the website include?',
  'What design style do you prefer?',
  'Do you have a logo, brand colours, or other brand assets?',
  'Who will provide the website text and images?',
  'What date do you need the website live by?',
  'What is your budget range?',
]

function ResultsPage({ request, onBack }) {
  const [brief, setBrief] = useState(`Project request:
${request}

Unconfirmed:
- Number of pages
- Design style
- Brand assets
- Content supplier
- Deadline
- Budget`)

  const copyText = async (text) => {
    try {
      await navigator.clipboard.writeText(text)
      alert('Copied to clipboard.')
    } catch {
      alert('Copy failed. Please copy the text manually.')
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 px-6 py-10">
      <div className="mx-auto max-w-6xl">
        <header className="mb-8">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-slate-900">
                BriefReady
              </h1>

              <p className="mt-1 text-slate-600">
                Know what's confirmed. Ask for the rest.
              </p>
            </div>

            <button
              type="button"
              onClick={onBack}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 font-semibold text-slate-700 hover:bg-slate-100"
            >
              Back
            </button>
          </div>
        </header>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Left column */}
          <div className="space-y-6">
            {/* Request */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-slate-900">
                Your request
              </h2>

              <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-5 leading-8 text-slate-700 whitespace-pre-wrap">
                {request}
              </div>

              <div className="mt-5 flex flex-wrap gap-3 text-sm">
                <span className="rounded-full bg-green-100 px-3 py-1 text-green-700">
                  Confirmed
                </span>

                <span className="rounded-full bg-orange-100 px-3 py-1 text-orange-700">
                  Unclear
                </span>

                <span className="rounded-full bg-red-100 px-3 py-1 text-red-700">
                  Vague
                </span>
              </div>
            </section>

            {/* Draft brief */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-slate-900">
                Draft brief
              </h2>

              <textarea
                rows="9"
                value={brief}
                onChange={(event) => setBrief(event.target.value)}
                className="mt-4 w-full rounded-xl border border-slate-300 p-4 text-slate-800 outline-none focus:border-slate-500 focus:ring-2 focus:ring-slate-200"
              />

              <div className="mt-4">
                <button
                  type="button"
                  onClick={() => copyText(brief)}
                  className="rounded-xl bg-slate-900 px-5 py-2.5 font-semibold text-white hover:bg-slate-800"
                >
                  Copy brief
                </button>
              </div>
            </section>
          </div>

          {/* Checklist */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900">
              Checklist
            </h2>

            <div className="mt-5 space-y-3">
              {checklist.map((item) => {
                const confirmed = item.status === 'Confirmed'

                return (
                  <div
                    key={item.name}
                    className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3"
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={confirmed}
                        readOnly
                        className="h-4 w-4 accent-green-600"
                      />

                      <span className="text-slate-700">
                        {item.name}
                      </span>
                    </div>

                    {!confirmed && (
                      <span className="text-sm font-medium text-orange-600">
                        To be confirmed
                      </span>
                    )}
                  </div>
                )
              })}
            </div>
          </section>
        </div>

        {/* Client questions */}
        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-lg font-semibold text-slate-900">
              Client questions
            </h2>

            <button
              type="button"
              onClick={() => copyText(questions.join('\n'))}
              className="rounded-xl bg-slate-900 px-5 py-2.5 font-semibold text-white hover:bg-slate-800"
            >
              Copy questions
            </button>
          </div>

          <ol className="mt-4 list-decimal space-y-2 pl-5 text-slate-700">
            {questions.map((question) => (
              <li key={question}>{question}</li>
            ))}
          </ol>
        </section>
      </div>
    </main>
  )
}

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

      // Exact Berry top-to-bottom shade wash
      const wall = ctx.createLinearGradient(0, 0, 0, Math.min(H, L * 1.2))
      wall.addColorStop(0, `rgba(${INK}, 0.16)`)
      wall.addColorStop(1, `rgba(${INK}, 0.05)`)
      ctx.fillStyle = wall
      ctx.fillRect(0, 0, W, H)

      // Exact Berry leaf & branch opacity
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

      // Exact sunlit clearing in the center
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


function LandingPage({ onSubmit }) {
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

      {/* Exact Berry dappled light & swaying canopy */}
      <DappledBackground />

      {/* Content */}
      <div className="relative z-10 mx-auto flex min-h-screen max-w-4xl flex-col justify-center">

        <div className="mb-10">
          <p className="mb ml-2 text-sm font-medium uppercase tracking-[0.3em] text-[#2F322F]/60">
            Project clarity tool
          </p>

          <h1 className="text-6xl font-normal tracking-tight sm:text-8xl">
            Brief<em className="italic">Ready</em>
          </h1>


          <p className="mt ml-3 max-w-xl text-lg leading-8 text-[#2F322F]/70">
            <em>Know what's confirmed. Ask for the rest.</em>
          </p>
        </div>


        <div className="max-w-3xl">
          <label
            htmlFor="request"
            className="mb-1 ml-2 block text-sm font-medium text-[#2F322F]/75"
          >
            Paste your client's project request here.
          </label>

          <textarea
            id="request"
            rows="7"
            value={request}
            onChange={(event) => setRequest(event.target.value)}
            className="w-full resize-none rounded-2xl border border-[#2F322F]/15 bg-[#F0F3EE]/60 p-5 text-[#2F322F] outline-none backdrop-blur-sm placeholder:text-[#2F322F]/40 focus:border-[#2F322F]/40"
            placeholder="Example: I need a modern website for my bakery, quickly. It should have a gallery and a contact form."
          />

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

function App() {
  const [request, setRequest] = useState('')
  const [showResults, setShowResults] = useState(false)

  const handleSubmit = (submittedRequest) => {
    setRequest(submittedRequest)
    setShowResults(true)
  }

  if (showResults) {
    return (
      <ResultsPage
        request={request}
        onBack={() => setShowResults(false)}
      />
    )
  }

  return <LandingPage onSubmit={handleSubmit} />
}

export default App