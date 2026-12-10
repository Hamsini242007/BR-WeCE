function App() {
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
            className="w-full rounded-xl border border-slate-300 bg-white p-4 text-slate-900 outline-none focus:border-slate-500 focus:ring-2 focus:ring-slate-200"
            placeholder="Example: I need a modern website for my bakery, quickly. It should have a gallery and a contact form."
          />

          <button
            type="button"
            className="mt-4 w-full rounded-xl bg-slate-900 px-6 py-3 font-semibold text-white hover:bg-slate-800"
          >
            Submit
          </button>
        </div>
      </div>
    </main>
  )
}

export default App