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

function App() {
  const [brief, setBrief] = useState(`Project type: Website
Business type: Bakery
Features: Gallery, Contact form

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
    <main className="relative min-h-screen px-6 py-10">
      <FlowingLinesBackground />
      {/* Edge-to-edge fixed top header with zero gaps */}
      <header className="fixed inset-x-0 top-0 z-30 w-full border-b border-slate-200/50 bg-white/15 px-6 py-4 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-1 sm:flex-row sm:items-baseline">
          <h1 className="font-['Literata'] text-3xl font-normal tracking-tight text-slate-900">
            Brief<em className="italic">Ready</em>
          </h1>

          <p className="text-sm text-slate-600">
            <em>Know what's confirmed. Ask for the rest.</em>
          </p>
        </div>
      </header>

      {/* Main Content Grid (pt-24 clears the fixed header cleanly) */}
      <div className="relative z-10 mx-auto max-w-6xl px-6 pb-10 pt-10">
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Left column */}
          <div className="space-y-6">
            {/* Request */}
            <section className="rounded-2xl border border-slate-200 bg-white/85 p-6 shadow-sm backdrop-blur-md">
              <h2 className="text-lg font-semibold text-slate-900">
                Your request
              </h2>

              <div className="mt-2 rounded-xl border border-slate-200 bg-slate-50 p-5 leading-8 text-slate-700">
                <span>I need a </span>

                <span className="rounded bg-red-100 px-1 text-red-700">
                  modern
                </span>

                <span> website for my bakery, </span>

                <span className="rounded bg-red-100 px-1 text-red-700">
                  quickly
                </span>

                <span>. It should have a </span>

                <span className="rounded bg-green-100 px-1 text-green-700">
                  gallery
                </span>

                <span> and a </span>

                <span className="rounded bg-green-100 px-1 text-green-700">
                  contact form
                </span>

                <span>.</span>
              </div>

              <div className="mt-2 flex flex-wrap gap-3 text-sm">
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
            <section className="mt-2 rounded-2xl border border-slate-200 bg-white/85 p-6 shadow-sm backdrop-blur-md">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <h2 className="text-lg font-semibold text-slate-900">
                  Draft brief
                </h2>
                <button
                  type="button"
                  onClick={() => copyText(questions.join('\n'))}
                  className="rounded-xl bg-slate-900 px-4 py-0.5 italic font-normal text-white hover:bg-slate-800"
                  >
                  Copy
                </button>
              </div>

              <textarea
                rows="9"
                value={brief}
                onChange={(event) => setBrief(event.target.value)}
                className="mt-2 w-full rounded-xl border border-slate-300 p-4 text-slate-800 outline-none focus:border-slate-500 focus:ring-2 focus:ring-slate-200"
              />
            </section>

            {/* Client questions */}
            <section className="mt-2 rounded-2xl border border-slate-200 bg-white/85 p-6 shadow-sm backdrop-blur-md">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <h2 className="text-lg font-semibold text-slate-900">
                  Client questions
                </h2>

                <button
                  type="button"
                  onClick={() => copyText(questions.join('\n'))}
                  className="rounded-xl bg-slate-900 px-4 py-0.5 italic font-normal text-white hover:bg-slate-800"
                >
                  Copy
                </button>
              </div>

              <ol className="mt-2 list-decimal space-y-2 pl-5 text-slate-700">
                {questions.map((question) => (
                  <li key={question}>{question}</li>
                ))}
              </ol>
            </section>
          </div>

          {/* Checklist */}
          <section className="rounded-2xl border border-slate-200 bg-white/85 p-6 shadow-sm backdrop-blur-md">
            <h2 className="text-lg font-semibold text-slate-900">
              Checklist
            </h2>

            <div className="mt-2 space-y-2">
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
      </div>
    </main>
  )
}

export default App