import { useState } from 'react'
import './App.css'
import LandingPage from './LandingPage.jsx'
import ResultsPage from './ResultsPage.jsx'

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

  return (
    <LandingPage
      request={request}
      onRequestChange={setRequest}
      onSubmit={handleSubmit}
    />
  )
}

export default App