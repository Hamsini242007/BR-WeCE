function App() {
  const request =
    'I need a modern website for my bakery, quickly. It should have a gallery and a contact form.';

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
  ];

  return (
    <main className="min-h-screen bg-slate-50 px-6 py-10">
      <div className="mx-auto max-w-6xl">
        <header className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900">BriefReady</h1>
          <p className="mt-1 text-slate-600">
            Know what's confirmed. Ask for the rest.
          </p>
        </header>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Request */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900">
              Your request
            </h2>

            <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-5 leading-8 text-slate-700">
              <span> I need a </span>
              <span className="rounded bg-red-100 px-1 text-red-700">
                modern
              </span>
              <span> website for my bakery, </span>
              <span className="rounded bg-red-100 px-1 text-red-700">
                quickly
              </span>
              <span>
                . It should have a{' '}
              </span>
              <span className="rounded bg-green-100 px-1 text-green-700">
                gallery
              </span>
              <span> and a </span>
              <span className="rounded bg-green-100 px-1 text-green-700">
                contact form
              </span>
              <span>.</span>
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

          {/* Checklist */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900">
              Checklist
            </h2>

            <div className="mt-5 space-y-3">
              {checklist.map((item) => (
                <div
                  key={item.name}
                  className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3"
                >
                  <span className="text-slate-700">{item.name}</span>

                  <span
                    className={
                      item.status === 'Confirmed'
                        ? 'text-sm font-medium text-green-600'
                        : 'text-sm font-medium text-orange-600'
                    }
                  >
                    {item.status}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Brief */}
        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">
            Draft brief
          </h2>

          <textarea
            rows="7"
            defaultValue={`Project type: Website
Business type: Bakery
Features: Gallery, Contact form

Unconfirmed:
- Number of pages
- Design style
- Brand assets
- Content supplier
- Deadline
- Budget`}
            className="mt-4 w-full rounded-xl border border-slate-300 p-4 text-slate-800 outline-none focus:border-slate-500 focus:ring-2 focus:ring-slate-200"
          />

          <div className="mt-4 flex gap-3">
            <button
              type="button"
              className="rounded-xl bg-slate-900 px-5 py-2.5 font-semibold text-white hover:bg-slate-800"
            >
              Copy text
            </button>

            <button
              type="button"
              className="rounded-xl border border-slate-300 px-5 py-2.5 font-semibold text-slate-700 hover:bg-slate-50"
            >
              Download
            </button>
          </div>
        </section>

        {/* Questions */}
        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">
            Client questions
          </h2>

          <ol className="mt-4 list-decimal space-y-2 pl-5 text-slate-700">
            <li>What date do you need the website live by?</li>
            <li>Which pages should the website include?</li>
            <li>What design style do you prefer?</li>
            <li>What is your budget range?</li>
          </ol>
        </section>
      </div>
    </main>
  )
}

export default App