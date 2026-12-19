import { useState, useEffect, useRef } from 'react'
import {
  downloadBriefAsPdf,
  downloadBriefAsWord,
} from './utils/exportBrief'

import { getHighlightedRequest } from './utils/requestHighlighter.js'

function FlowingLinesBackground() {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const gl = canvas.getContext('webgl')
    if (!gl) return

    gl.getExtension('OES_standard_derivatives')
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const vsSource = `
      attribute vec2 position;
      void main() {
        gl_Position = vec4(position, 0.0, 1.0);
      }
    `

    const fsSource = `
      #ifdef GL_OES_standard_derivatives
      #extension GL_OES_standard_derivatives : enable
      #endif
      precision mediump float;
      uniform float u_time;
      uniform vec2 u_res;

      void main() {
        vec2 uv = gl_FragCoord.xy / u_res.xy;
        float ratio = u_res.x / max(u_res.y, 1.0);
        vec2 p = (uv - 0.5) * vec2(ratio, 1.0) * 2.2;

        float t = u_time * 0.16;

        for (int i = 1; i < 4; i++) {
          float fi = float(i);
          p.x += 0.38 / fi * sin(fi * 2.1 * p.y + t + fi * 1.4);
          p.y += 0.38 / fi * cos(fi * 2.1 * p.x + t * 0.9 + fi * 2.1);
        }

        float swirl = sin(p.x * 1.8 + cos(p.y * 1.8 + t)) + cos(p.y * 1.5 - sin(p.x * 1.5 - t));

        float freq = 4.5;
        float pattern = abs(fract(swirl * freq) - 0.5);

        #ifdef GL_OES_standard_derivatives
          float fw = fwidth(swirl * freq);
          float line = smoothstep(0.03, 0.03 + fw * 1.4, pattern);
        #else
          float line = smoothstep(0.02, 0.05, pattern);
        #endif

        vec3 bg = vec3(1.0, 1.0, 1.0);
        vec3 ink = vec3(0.08, 0.08, 0.08);
        vec3 col = mix(ink, bg, mix(0.75, 1.0, line));

        gl_FragColor = vec4(col, 1.0);
      }
    `

    function compile(type, source) {
      const shader = gl.createShader(type)
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      return shader
    }

    const program = gl.createProgram()
    gl.attachShader(program, compile(gl.VERTEX_SHADER, vsSource))
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fsSource))
    gl.linkProgram(program)
    gl.useProgram(program)

    const buffer = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    )

    const posLoc = gl.getAttribLocation(program, 'position')
    gl.enableVertexAttribArray(posLoc)
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0)

    const timeLoc = gl.getUniformLocation(program, 'u_time')
    const resLoc = gl.getUniformLocation(program, 'u_res')

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.floor(window.innerWidth * dpr)
      canvas.height = Math.floor(window.innerHeight * dpr)
      gl.viewport(0, 0, canvas.width, canvas.height)
    }

    resize()
    window.addEventListener('resize', resize)

    let rafId
    const start = performance.now()

    function render(now) {
      const elapsed = still ? 2.5 : (now - start) / 1000
      gl.uniform1f(timeLoc, elapsed)
      gl.uniform2f(resLoc, canvas.width, canvas.height)
      gl.drawArrays(gl.TRIANGLES, 0, 6)
      if (!still) {
        rafId = requestAnimationFrame(render)
      }
    }

    rafId = requestAnimationFrame(render)

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('resize', resize)
    }
  }, [])

  return <canvas ref={canvasRef} className="contour-bg" aria-hidden="true" />
}

const briefSentenceTemplates = {
  business_name: (value) =>
    `The business is called ${value}.`,

  business_offers: (value) =>
    `The business offers ${value}.`,

  target_audience: (value) =>
    `The primary target audience is ${value}.`,

  location_market: (value) =>
    `The website will target the ${value} market.`,

  primary_goal: (value) =>
    `The primary goal of the website is ${value}.`,

  secondary_goals: (value) =>
    `The website also aims to ${value}.`,

  success_measurement: (value) =>
    `Success will be measured by ${value}.`,

  main_call_to_action: (value) =>
    `The main call to action will be ${value}.`,

  number_of_pages: (value) =>
    `The website will contain ${value}.`,

  page_list: (value) =>
    `The planned pages are ${value}.`,

  key_features: (value) =>
    `The website should include ${value}.`,

  contact_form: (value) =>
    `Visitors should be able to use a ${value}.`,

  online_selling_payments: (value) =>
    `Online selling and payment requirements are ${value}.`,

  content_management: (value) =>
    `The website should use ${value} for content management.`,

  integrations: (value) =>
    `The website should integrate with ${value}.`,

  multiple_languages: (value) =>
    `The website should support ${value}.`,

  look_and_feel: (value) =>
    `The website should have a ${value} visual style.`,

  colour_palette: (value) =>
    `The preferred colour palette is ${value}.`,

  fonts: (value) =>
    `The preferred fonts are ${value}.`,

  logo_brand_assets: (value) =>
    `The client will provide ${value}.`,

  reference_websites: (value) =>
    `The design should take inspiration from ${value}.`,

  competitors_inspiration: (value) =>
    `Competitor or inspiration references include ${value}.`,

  mobile_tablet_support: (value) =>
    `The website should support ${value}.`,

  text_supplier: (value) =>
    `Website text will be supplied by ${value}.`,

  images_video_supplier: (value) =>
    `Images and videos will be supplied by ${value}.`,

  copywriting: (value) =>
    `Copywriting requirements are ${value}.`,

  content_ready_date: (value) =>
    `The content is expected to be ready by ${value}.`,

  legal_pages: (value) =>
    `The required legal pages are ${value}.`,

  platform_tech_stack: (value) =>
    `The website will use ${value}.`,

  domain_name: (value) =>
    `The domain name will be ${value}.`,

  hosting: (value) =>
    `The website will be hosted on ${value}.`,

  seo: (value) =>
    `SEO requirements include ${value}.`,

  analytics: (value) =>
    `Analytics requirements include ${value}.`,

  accessibility_browser_support: (value) =>
    `Accessibility and browser support requirements are ${value}.`,

  security_performance: (value) =>
    `Security and performance requirements include ${value}.`,

  budget: (value) =>
    `The project budget is ${value}.`,

  deadline: (value) =>
    `The project should be completed by ${value}.`,

  milestones: (value) =>
    `The project milestones are ${value}.`,

  rush_priority: (value) =>
    `The project has the following priority requirements: ${value}.`,

  main_contact: (value) =>
    `The main project contact will be ${value}.`,

  communication_channel: (value) =>
    `Project communication will take place through ${value}.`,

  revision_rounds: (value) =>
    `The project includes ${value}.`,

  payment_terms: (value) =>
    `The payment terms are ${value}.`,

  approval_process: (value) =>
    `The approval process is ${value}.`,

  definition_of_done: (value) =>
    `The project will be considered complete when ${value}.`,

  post_launch_support: (value) =>
    `Post-launch support will include ${value}.`,

  ownership_handover: (value) =>
    `Ownership and handover requirements are ${value}.`,
}


function buildBrief(results) {
  const confirmed = results.filter(
    (item) => item.status === 'Confirmed'
  )

  const open = results.filter(
    (item) => item.status !== 'Confirmed'
  )

  const grouped = new Map()

  for (const item of confirmed) {
    if (!grouped.has(item.category)) {
      grouped.set(item.category, [])
    }

    grouped.get(item.category).push(item)
  }

  const lines = [
    'BRIEFREADY — PROJECT BRIEF',
    '',
  ]

  // CONFIRMED REQUIREMENTS
  if (grouped.size === 0) {
    lines.push(
      'No project requirements have been confirmed yet.',
      ''
    )
  } else {
    for (const [category, items] of grouped) {
      lines.push(`${category}:`)

      for (const item of items) {
        const template =
          briefSentenceTemplates[item.slotId]

        if (template) {
          lines.push(template(item.value))
        } else {
          // Safe fallback for any future slot
          lines.push(`${item.label}: ${item.value}`)
        }
      }

      lines.push('')
    }
  }

  // TO BE CONFIRMED
  lines.push('TO BE CONFIRMED')
  lines.push('')

  if (open.length === 0) {
    lines.push(
      'All project requirements have been confirmed.'
    )
  } else {
    lines.push(
      'The following project details still need to be confirmed:',
      ''
    )

    for (const item of open) {
      lines.push(
        `- ${item.label}`
      )
    }
  }

  return lines.join('\n')
}

function buildAiPrompt(results) {
  const confirmed = results.filter(
    (item) => item.status === 'Confirmed'
  )

  if (confirmed.length === 0) {
    return 'No confirmed requirements are available to generate an AI development prompt.'
  }

  const grouped = new Map()

  for (const item of confirmed) {
    if (!grouped.has(item.category)) {
      grouped.set(item.category, [])
    }

    grouped.get(item.category).push(item)
  }

  const requirements = [...grouped.entries()]
    .map(([category, items]) => {
      const lines = [`${category}:`]

      for (const item of items) {
        lines.push(`- ${item.label}: ${item.value}`)
      }

      return lines.join('\n')
    })
    .join('\n\n')

  return `You are a web development assistant.

Build a website based ONLY on the following confirmed project requirements.

${requirements}

Instructions:
- Use only the confirmed requirements listed above.
- Do not invent or assume missing requirements.
- Do not add features that are not specified.
- If an implementation detail is not provided, choose a reasonable technical implementation without presenting it as a client requirement.
- Produce a clear, structured development plan and implementation prompt for building the website.`
}

export default function ResultsPage({ request, onBack }) {
  const [analysis, setAnalysis] = useState(null)
  const [brief, setBrief] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [removedSlotIds, setRemovedSlotIds] = useState([])
  const [downloadOpen, setDownloadOpen] = useState(false)
  const [aiPrompt, setAiPrompt] = useState('')

  useEffect(() => {
    let cancelled = false

    async function analyzeRequest() {
      setLoading(true)
      setError('')
      setAnalysis(null)

      try {
        const response = await fetch('/api/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ requestText: request }),
        })

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.error || 'Analysis request failed.')
        }

        if (!Array.isArray(data.results)) {
          throw new Error('The analysis response has an invalid results list.')
        }

        if (!cancelled) {
          setAnalysis(data)
          setBrief(buildBrief(data.results))
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Could not analyse this request.')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    analyzeRequest()

    return () => {
      cancelled = true
    }
  }, [request])

  const copyText = async (text) => {
    try {
      await navigator.clipboard.writeText(text)
      alert('Copied to clipboard.')
    } catch {
      alert('Copy failed. Please copy the text manually.')
    }
  }

  const results = analysis?.results || []

  const visibleResults = results.filter(
    (item) => !removedSlotIds.includes(item.slotId)
  )

  const questionItems = visibleResults
  .filter((item) => item.status !== 'Confirmed' && item.question)
  .map((item) => ({
    question: item.question,
    priority:
      item.priority === 'High'
        ? 'High'
        : item.priority === 'Medium'
          ? 'Medium'
          : null,
  }))

  const prioritizedQuestions = [
    ...questionItems.filter((item) => item.priority === 'High'),
    ...questionItems.filter((item) => item.priority === 'Medium'),
    ...questionItems.filter((item) => item.priority === null),
  ]

  const questions = prioritizedQuestions.map((item) => item.question)

  const highlightedRequest = analysis
    ? getHighlightedRequest(request, results)
    : []

  return (
    <main className="relative min-h-screen px-6 py-10">
      <FlowingLinesBackground />

      <header className="fixed inset-x-0 top-0 z-30 w-full border-b border-slate-200/50 bg-white/15 px-6 py-4 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
          <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-4">
            <h1 className="font-['Literata'] text-3xl font-normal tracking-tight text-slate-900">
              Brief<em className="italic">Ready</em>
            </h1>
            <p className="text-sm text-slate-600">
              <em>Know what's confirmed. Ask for the rest.</em>
            </p>
          </div>

          <button
            type="button"
            onClick={onBack}
            className="rounded-xl border border-slate-300/80 bg-white/70 px-4 py-1.5 text-sm font-medium text-slate-800 backdrop-blur-sm transition hover:bg-white"
          >
            ← Back
          </button>
        </div>
      </header>

      <div className="relative z-10 mx-auto max-w-6xl px-6 pb-10 pt-24">
        {loading && (
          <section className="rounded-2xl border border-slate-200 bg-white/85 p-6 shadow-sm">
            Analysing your request...
          </section>
        )}

        {error && (
          <section className="rounded-2xl border border-red-200 bg-white/90 p-6 text-red-700 shadow-sm">
            <h2 className="font-semibold">Analysis could not be completed</h2>
            <p className="mt-2">{error}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 rounded-xl bg-slate-900 px-4 py-2 text-white"
            >
              Try again
            </button>
          </section>
        )}

        {analysis && (
          <>
            {analysis.warning && (
              <div className="mb-6 rounded-xl border border-orange-200 bg-orange-50 p-4 text-sm text-orange-800">
                {analysis.warning}
              </div>
            )}

            <div className="grid gap-6 lg:grid-cols-2">
              <div className="space-y-6">
                <section className="rounded-2xl border border-slate-200 bg-white/85 p-6 shadow-sm backdrop-blur-md">
                  <h2 className="text-lg font-semibold text-slate-900">
                    Your request
                  </h2>

                  <div className="mt-3 whitespace-pre-wrap leading-8 text-slate-700">
                    {highlightedRequest.map((part) => {
                      const styles = {
                        Confirmed: 'bg-green-200 text-green-950',
                        Unclear: 'bg-orange-200 text-orange-950',
                        Vague: 'bg-red-200 text-red-950',
                      }

                      return part.status ? (
                        <mark
                          key={part.key}
                          className={`${styles[part.status]} rounded-sm`}
                          title={part.status}
                        >
                          {part.text}
                        </mark>
                      ) : (
                        <span key={part.key}>{part.text}</span>
                      )
                    })}
                  </div>

                  <div className="mt-4 flex flex-wrap gap-3 text-sm">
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

                <section className="rounded-2xl border border-slate-200 bg-white/85 p-6 shadow-sm backdrop-blur-md">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <h2 className="text-lg font-semibold text-slate-900">
                      Draft brief
                    </h2>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => copyText(brief)}
                        className="rounded-xl bg-slate-900 px-4 py-2 text-white hover:bg-slate-800"
                      >
                        Copy
                      </button>

                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => setDownloadOpen((open) => !open)}
                          aria-expanded={downloadOpen}
                          aria-haspopup="menu"
                          className="flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-slate-800 transition hover:bg-slate-50"
                        >
                          Download
                          <span
                            aria-hidden="true"
                            className={`text-xs transition-transform ${
                              downloadOpen ? 'rotate-180' : ''
                            }`}
                          >
                            ▾
                          </span>
                        </button>

                        {downloadOpen && (
                          <div
                            role="menu"
                            className="absolute right-0 z-20 mt-2 min-w-[150px] overflow-hidden rounded-xl border border-slate-200 bg-white p-1 shadow-lg"
                          >
                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => {
                                downloadBriefAsPdf(brief)
                                setDownloadOpen(false)
                              }}
                              className="block w-full rounded-lg px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-100"
                            >
                              PDF
                            </button>

                            <button
                              type="button"
                              role="menuitem"
                              onClick={async () => {
                                await downloadBriefAsWord(brief)
                                setDownloadOpen(false)
                              }}
                              className="block w-full rounded-lg px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-100"
                            >
                              Word (.docx)
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <textarea
                    rows={12}
                    value={brief}
                    onChange={(event) => setBrief(event.target.value)}
                    className="mt-3 w-full rounded-xl border border-slate-300 p-4 text-slate-800 outline-none focus:border-slate-500 focus:ring-2 focus:ring-slate-200"
                  />
                  <p className="mt-2 text-xs text-slate-500">
                    Generated from Confirmed items only. You can edit this draft.
                  </p>
                </section>

                <section className="rounded-2xl border border-slate-200 bg-white/85 p-6 shadow-sm backdrop-blur-md">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <h2 className="text-lg font-semibold text-slate-900">
                      Client questions
                    </h2>
                    <button
                      type="button"
                      onClick={() => copyText(questions.join('\n'))}
                      className="rounded-xl bg-slate-900 px-4 py-2 text-white hover:bg-slate-800"
                    >
                      Copy All
                    </button>
                  </div>

                  {prioritizedQuestions.length > 0 ? (
                    <div className="mt-3 space-y-4">
                      {['High', 'Medium'].map((priority) => {
                        const items = prioritizedQuestions.filter(
                          (item) => item.priority === priority
                        )

                        if (items.length === 0) return null

                        return (
                          <div key={priority}>
                            <div className="mb-2 flex items-center justify-between">
                              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                                {priority} priority
                              </h3>
                              <button
                                type="button"
                                onClick={() => copyText(items.map((item) => item.question).join('\n'))}
                                className="rounded-lg border border-slate-300 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                              >
                                Copy
                              </button>
                            </div>

                            <ol className="list-decimal space-y-2 pl-5 text-slate-700">
                              {items.map((item, index) => (
                                <li key={`${priority}-${index}-${item.question}`}>
                                  {item.question}
                                </li>
                              ))}
                            </ol>
                          </div>
                        )
                      })}

                      {prioritizedQuestions.some((item) => item.priority === null) && (
                        <div>
                          <div className="mb-2 flex items-center justify-between">
                            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                              Other questions
                            </h3>
                            <button
                              type="button"
                              onClick={() =>
                                copyText(
                                  prioritizedQuestions
                                    .filter((item) => item.priority === null)
                                    .map((item) => item.question)
                                    .join('\n')
                                )
                              }
                              className="rounded-lg border border-slate-300 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                            >
                              Copy
                            </button>
                          </div>

                          <ol className="list-decimal space-y-2 pl-5 text-slate-700">
                            {prioritizedQuestions
                              .filter((item) => item.priority === null)
                              .map((item, index) => (
                                <li key={`other-${index}-${item.question}`}>
                                  {item.question}
                                </li>
                              ))}
                          </ol>
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="mt-3 text-slate-600">
                      No outstanding questions.
                    </p>
                  )}
                </section>
                <div className="ai-prompt-section">
                  <button
                    type="button"
                    className="ai-prompt-button"
                    onClick={() => setAiPrompt(buildAiPrompt(visibleResults))}
                  >
                    <em>Generate AI Prompt to Build</em>
                  </button>

                  {aiPrompt && (
                    <div className="ai-prompt-box">
                      <div className="ai-prompt-header">
                        <strong>AI Development Prompt</strong>

                        <button
                          type="button"
                          onClick={() => copyText(aiPrompt)}
                        >
                          Copy
                        </button>
                      </div>

                      <pre className="ai-prompt-text">{aiPrompt}</pre>
                    </div>
                  )}
                </div>
              </div>

              <section className="rounded-2xl border border-slate-200 bg-white/85 p-6 shadow-sm backdrop-blur-md">
                <h2 className="text-lg font-semibold text-slate-900">
                  Checklist
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  {visibleResults.filter((item) => item.status === 'Confirmed').length}
                  {' '}confirmed · {' '}
                  {visibleResults.filter((item) => item.status !== 'Confirmed').length}
                  {' '}to be confirmed
                </p>

                <div className="mt-4 space-y-5">
                  {Object.entries(
                    visibleResults.reduce((groups, item) => {
                      if (!groups[item.category]) groups[item.category] = []
                      groups[item.category].push(item)
                      return groups
                    }, {})
                  ).map(([category, items]) => (
                    <div key={category}>
                      <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500">
                        {category}
                      </h3>

                      <div className="space-y-2">
                        {items.map((item) => {
                          const confirmed = item.status === 'Confirmed'

                          return (
                            <div
                              key={item.slotId}
                              className="rounded-xl border border-slate-200 px-4 py-3"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="font-medium text-slate-800">
                                  {item.label}
                                </span>
                                <div className="flex items-center gap-2">
                                  <span
                                    className={
                                      confirmed
                                        ? 'text-sm font-medium text-green-700'
                                        : item.status === 'Unclear'
                                          ? 'text-sm font-medium text-orange-700'
                                          : 'text-sm font-medium text-slate-500'
                                    }
                                  >
                                    {confirmed ? 'Confirmed' : 'To be confirmed'}
                                    {item.status === 'Unclear' ? ' (Unclear)' : ''}
                                  </span>

                                  {!confirmed && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const nextVisibleResults = visibleResults.filter(
                                          (result) => result.slotId !== item.slotId
                                        )

                                        setRemovedSlotIds((current) => [...current, item.slotId])
                                        setBrief(buildBrief(nextVisibleResults))
                                      }}
                                      aria-label="Remove"
                                      title="Remove"
                                      className="rounded-md p-1 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                                    >
                                      <svg
                                        viewBox="0 0 16 16"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="1.5"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        className="h-4 w-4"
                                        aria-hidden="true"
                                      >
                                        <path d="M2.5 4h11" />
                                        <path d="M6 4V2.8A.8.8 0 0 1 6.8 2h2.4a.8.8 0 0 1 .8.8V4" />
                                        <path d="M4 4l.7 9a1 1 0 0 0 1 .9h4.6a1 1 0 0 0 1-.9L12 4" />
                                        <path d="M6.7 7v4M9.3 7v4" />
                                      </svg>
                                    </button>
                                  )}
                                </div>


                              </div>

                              {confirmed && (
                                <p className="mt-1 text-sm text-slate-600">
                                  {item.value}
                                </p>
                              )}

                              {item.evidence?.length > 0 && (
                                <details className="mt-2 text-xs text-slate-500">
                                  <summary className="cursor-pointer">
                                    View supporting quote
                                  </summary>
                                  {item.evidence.map((evidence, index) => (
                                    <blockquote
                                      key={`${item.slotId}-${index}`}
                                      className="mt-2 border-l-2 border-slate-300 pl-3"
                                    >
                                      “{evidence.quote}”
                                    </blockquote>
                                  ))}
                                </details>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          </>
        )}
      </div>
    </main>
  )
}
