import { useState } from 'react'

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
    <main className="min-h-screen flex items-center justify-center px-6">
      <div className="w-full max-w-3xl text-center">
        <h1 className="text-5xl font-bold tracking-tight">BriefReady</h1>

        <p className="mt-3 text-lg text-slate-600">
          Know what's confirmed. Ask for the rest.
        </p>

        <div className="mt-10 text-left">
          <label
            htmlFor="request"
            className="block mb-3 text-sm font-semibold text-slate-700"
          >
            Paste your client's project request here.
          </label>

          <textarea
            id="request"
            rows="7"
            value={request}
            onChange={(event) => setRequest(event.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white p-4 text-slate-900 outline-none focus:border-slate-500 focus:ring-2 focus:ring-slate-200"
            placeholder="Example: I need a modern website for my bakery, quickly. It should have a gallery and a contact form."
          />

          <button
            type="button"
            onClick={handleSubmit}
            className="mt-4 w-full rounded-xl bg-slate-900 px-6 py-3 font-semibold text-white hover:bg-slate-800"
          >
            Submit
          </button>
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