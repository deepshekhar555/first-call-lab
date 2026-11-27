import { useEffect, useRef, useState } from 'react'
import flagsmith from '@flagsmith/flagsmith'
import './App.css'

type Experience = 'quickstart' | 'guided'
type RequestState = 'idle' | 'loading' | 'success' | 'error'

const FLAG_NAME = 'first-call-lab-experience'
const EVENT_NAME = 'first_request_succeeded'
const IDENTITY_KEY = 'first-call-lab-identity'
const CONVERSION_KEY = 'first-call-lab-converted'

function getIdentity() {
  const saved = window.localStorage.getItem(IDENTITY_KEY)
  if (saved) return saved

  const identity = window.crypto.randomUUID()
  window.localStorage.setItem(IDENTITY_KEY, identity)
  return identity
}

function getDemoExperience(identity: string): Experience {
  let hash = 0
  for (const character of identity) {
    hash = (hash * 31 + character.charCodeAt(0)) | 0
  }
  return Math.abs(hash) % 2 === 0 ? 'quickstart' : 'guided'
}

function App() {
  const environmentId = import.meta.env.VITE_FLAGSMITH_ENVIRONMENT_ID
  const conversionKey = `${CONVERSION_KEY}-${environmentId ?? 'local'}`
  const [experience, setExperience] = useState<Experience>(() =>
    getDemoExperience(getIdentity()),
  )
  const [flagsmithReady, setFlagsmithReady] = useState(false)
  const [flagsmithError, setFlagsmithError] = useState(false)
  const [preview, setPreview] = useState<Experience | null>(null)
  const [requestState, setRequestState] = useState<RequestState>('idle')
  const [response, setResponse] = useState('')
  const [elapsedMs, setElapsedMs] = useState<number | null>(null)
  const [localSuccesses, setLocalSuccesses] = useState(() =>
    Number(window.localStorage.getItem('first-call-lab-successes') ?? '0'),
  )
  const startedAt = useRef(0)
  const trackedSuccess = useRef(window.localStorage.getItem(conversionKey) === 'true')
  const exposureAttempted = useRef(false)
  const activeExperience = preview ?? experience
  const isPreview = preview !== null

  useEffect(() => {
    startedAt.current = performance.now()
  }, [])

  useEffect(() => {
    if (!environmentId) return

    let active = true
    const identity = getIdentity()

    void flagsmith
      .init({
        environmentID: environmentId,
        identity,
        enableEvents: true,
        cacheFlags: true,
        onChange: (_previousFlags, _params, loadingState) => {
          if (!active) return
          if (loadingState.error) {
            console.error('Flagsmith could not load the experiment assignment.', loadingState.error)
            setFlagsmithError(true)
            return
          }
          if (exposureAttempted.current) return

          const assignment = flagsmith.getExperimentFlag(FLAG_NAME)
          if (!assignment) {
            if (loadingState.isLoading && !loadingState.isFetching) {
              setFlagsmithError(true)
            }
            return
          }

          exposureAttempted.current = true
          const value = assignment.value
          if (value === 'quickstart' || value === 'guided') {
            setExperience(value)
          }
          if (assignment.experiment?.inExperiment && (value === 'quickstart' || value === 'guided')) {
            setFlagsmithReady(true)
            setFlagsmithError(false)
          } else {
            setFlagsmithError(true)
          }
        },
      })
      .catch((error: unknown) => {
        console.error('Flagsmith could not load the experiment assignment.', error)
        if (active) setFlagsmithError(true)
      })

    return () => {
      active = false
    }
  }, [environmentId])

  async function runRequest() {
    if (requestState === 'loading') return
    setRequestState('loading')
    setResponse('')
    try {
      const result = await fetch(`${import.meta.env.BASE_URL}api/v1/hello.json`)
      if (!result.ok) {
        throw new Error(`The demo API returned HTTP ${result.status}.`)
      }

      const body: unknown = await result.json()
      setResponse(JSON.stringify(body, null, 2))
      setRequestState('success')
    } catch (error) {
      console.error('The first-call demo API request failed.', error)
      setResponse(error instanceof Error ? error.message : 'The demo API request failed.')
      setRequestState('error')
      return
    }

    if (trackedSuccess.current || isPreview) return
    trackedSuccess.current = true
    window.localStorage.setItem(conversionKey, 'true')
    const duration = Math.round(performance.now() - startedAt.current)
    setElapsedMs(duration)

    if (flagsmithReady) {
      flagsmith.trackEvent(EVENT_NAME)
      void flagsmith.flushEvents().catch((error: unknown) => {
        console.error('Flagsmith could not send the experiment event.', error)
      })
    } else if (!environmentId) {
      const next = Number(window.localStorage.getItem('first-call-lab-successes') ?? '0') + 1
      window.localStorage.setItem('first-call-lab-successes', String(next))
      setLocalSuccesses(next)
    }
  }

  function togglePreview() {
    setPreview((current) => {
      if (current) return null
      return experience === 'guided' ? 'quickstart' : 'guided'
    })
    setRequestState('idle')
    setResponse('')
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#" aria-label="First Call Lab home">
          <span className="brand-mark" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
          <span>firstcall<span className="brand-light">.lab</span></span>
        </a>
        <nav className="top-nav" aria-label="Main navigation">
          <a className="nav-active" href="#experiment">Experiment</a>
          <a href="#how-it-works">How it works</a>
        </nav>
        <div className="topbar-status">
          <span className={`status-dot ${environmentId ? 'status-live' : ''}`} />
          {flagsmithReady ? 'Flagsmith connected' : flagsmithError ? 'Flagsmith setup needed' : environmentId ? 'Connecting' : 'Local demo'}
        </div>
      </header>

      <main>
        <section className="hero">
          <div className="hero-copy">
            <div className="eyebrow"><span className="eyebrow-square">01</span> TRACK 01 <span className="eyebrow-slash">/</span> TEST SOMETHING REAL</div>
            <h1>Your first API call,<br /><span>without the guesswork.</span></h1>
            <p className="hero-description">
              A tiny experiment with a real developer question: does a guided
              builder beat a ready-to-run quickstart?
            </p>
            <div className="hero-chips">
              <span><i className="chip-check">✓</i> One clear hypothesis</span>
              <span><i className="chip-check">✓</i> Success event tracked</span>
              <span><i className="chip-check">✓</i> Winner rolls out with the same flag</span>
            </div>
          </div>
          <aside className="hypothesis-card">
            <div className="card-kicker"><span className="sparkle">✳</span> THE HYPOTHESIS</div>
            <p>Developers using a <strong>guided builder</strong> will make their first successful API call faster than developers using a <strong>quickstart snippet.</strong></p>
            <div className="hypothesis-footer">
              <span>PRIMARY METRIC</span>
              <code>first_request_succeeded</code>
            </div>
          </aside>
        </section>

        <section className="experiment" id="experiment">
          <div className="experiment-heading">
            <div>
              <div className="section-kicker">EXPERIMENT 001 <span>·</span> FIRST REQUEST ONBOARDING</div>
              <h2>Which gets you to “200 OK” sooner?</h2>
            </div>
            <div className="split-badge"><span className="split-icon">◒</span> 50 / 50 SPLIT</div>
          </div>

          <div className="experiment-grid">
            <section className="workbench">
              <div className="workbench-top">
                <div className="assigned">
                  <span className="assigned-label">{isPreview ? 'PREVIEW ONLY' : 'YOUR ASSIGNED EXPERIENCE'}</span>
                  <span className={`variant-pill ${activeExperience === 'guided' ? 'variant-b' : ''}`}>
                    <span>{activeExperience === 'guided' ? 'B' : 'A'}</span>
                    {activeExperience === 'guided' ? 'Guided builder' : 'Quickstart'}
                  </span>
                </div>
                <div className="workbench-tools">
                  {!environmentId && (
                    <button className="preview-button" type="button" onClick={togglePreview}>
                      {isPreview ? 'Back to my version' : 'Preview other version'} <span aria-hidden="true">↗</span>
                    </button>
                  )}
                  <span className="lock-label"><span aria-hidden="true">⌑</span> {environmentId ? 'FLAGSMITH FLAG' : 'DEMO MODE'}</span>
                </div>
              </div>

              <div className="request-panel">
                {activeExperience === 'quickstart' ? (
                  <Quickstart />
                ) : (
                  <GuidedBuilder onRun={runRequest} requestState={requestState} />
                )}
              </div>
              {activeExperience === 'quickstart' && (
                <div className="quickstart-action">
                  <button className="run-button" onClick={runRequest} disabled={requestState === 'loading'}>
                    <span aria-hidden="true">{requestState === 'loading' ? '◌' : '▶'}</span>
                    {requestState === 'loading' ? 'Sending request…' : 'Run this request'}
                    <span className="button-shortcut">⌘ ↵</span>
                  </button>
                  <span className="action-note">No account or API key needed</span>
                </div>
              )}
              {requestState !== 'idle' && (
                <div className={`response-panel ${requestState === 'success' ? 'response-success' : ''}`} aria-live="polite">
                  <div className="response-topline">
                    <span className="response-title"><span className="response-dot" /> RESPONSE</span>
                    {requestState === 'success' && <span className="response-status">200 OK</span>}
                    {requestState === 'error' && <span className="response-status response-status-error">REQUEST FAILED</span>}
                    {requestState === 'loading' && <span className="response-status">Waiting for response…</span>}
                  </div>
                  {response && <pre>{response}</pre>}
                </div>
              )}
              {isPreview && <p className="preview-note">Preview mode: this request won’t count toward the experiment.</p>}
            </section>

            <aside className="experiment-sidebar">
              <div className="side-card assignment-card">
                <div className="side-card-heading"><span className="side-icon">⌘</span><span>EXPERIMENT DESIGN</span></div>
                <div className="split-rows">
                  <div className="split-row">
                    <div className="split-row-label"><span className="variant-dot dot-a" /> <span>A</span> Quickstart</div>
                    <span>50%</span>
                  </div>
                  <div className="split-track"><span className="track-a" /></div>
                  <div className="split-row">
                    <div className="split-row-label"><span className="variant-dot dot-b" /> <span>B</span> Guided builder</div>
                    <span>50%</span>
                  </div>
                  <div className="split-track"><span className="track-b" /></div>
                </div>
                <div className="assignment-foot"><span>ASSIGNMENT</span><code>{flagsmithReady ? 'Flagsmith · live' : flagsmithError ? 'Check flag setup' : environmentId ? 'Loading flag…' : 'Stable local split'}</code></div>
              </div>
              <div className="side-card metric-card">
                <div className="side-card-heading"><span className="metric-icon">↗</span><span>WHAT COUNTS AS A WIN?</span></div>
                <div className="metric-name">First successful request</div>
                <code className="metric-event">{EVENT_NAME}</code>
                <p>Fires once, on a visitor’s first <code>200 OK</code>. No clicks counted as success.</p>
              </div>
              <div className="side-card result-card">
                <div className="result-symbol">◷</div>
                <div>
                  <div className="result-title">Results belong to the data.</div>
                  <p>{flagsmithReady ? 'Open your Flagsmith experiment to see the win probability as traffic comes in.' : 'Connect a running Flagsmith experiment to collect exposure and success events.'}</p>
                </div>
                <span className="result-arrow">↗</span>
              </div>
            </aside>
          </div>
        </section>

        <section className="signal-strip" id="how-it-works">
          <div className="signal-intro">
            <div className="signal-kicker">YOUR SIGNAL</div>
            <h3>{elapsedMs === null ? 'One visit. One useful answer.' : `First success in ${(elapsedMs / 1000).toFixed(1)}s.`}</h3>
            <p>{isPreview ? 'Preview requests are excluded from the experiment.' : elapsedMs !== null ? 'Thanks — your first successful request has been recorded.' : 'Make a request to fire the experiment’s primary metric.'}</p>
          </div>
          <div className="signal-stat">
            <span className="stat-label">YOUR EXPERIENCE</span>
            <span className="stat-value">{experience === 'guided' ? 'B / Guided' : 'A / Quickstart'}</span>
          </div>
          <div className="signal-stat">
            <span className="stat-label">{environmentId ? 'EVENT DELIVERY' : 'LOCAL DEMO SUCCESSES'}</span>
            <span className="stat-value">{flagsmithReady ? 'Flagsmith' : environmentId ? (flagsmithError ? 'Not connected' : 'Connecting…') : localSuccesses}</span>
          </div>
        </section>
      </main>

      <footer className="footer">
        <span><span className="footer-mark">⌘</span> A small experiment, powered by Flagsmith.</span>
        <span>FIRST CALL LAB <span className="footer-separator">/</span> TRACK 01</span>
      </footer>
    </div>
  )
}

function Quickstart() {
  return (
    <div className="quickstart-view">
      <div className="request-url">
        <span className="method">GET</span>
        <span className="url"><span className="url-path">/api/v1/hello</span></span>
        <span className="url-copy">COPY</span>
      </div>
      <div className="code-heading"><span>QUICKSTART</span><span>JAVASCRIPT</span></div>
      <pre className="code-block"><span className="code-muted">01</span> <span className="code-purple">const</span> response = <span className="code-purple">await</span> <span className="code-yellow">fetch</span>(<span className="code-green">'./api/v1/hello.json'</span>);{'\n'}<span className="code-muted">02</span> <span className="code-purple">const</span> data = <span className="code-purple">await</span> response.<span className="code-yellow">json</span>();{'\n'}<span className="code-muted">03</span> console.<span className="code-yellow">log</span>(data);</pre>
    </div>
  )
}

function GuidedBuilder({ onRun, requestState }: { onRun: () => void; requestState: RequestState }) {
  return (
    <div className="guided-view">
      <div className="guided-heading">
        <div><span className="guided-kicker">LET’S MAKE YOUR FIRST REQUEST</span><h3>We’ll get you there in one step.</h3></div>
        <span className="guided-step">1 <span>/ 1</span></span>
      </div>
      <div className="guided-fields">
        <label><span>METHOD</span><select defaultValue="GET" aria-label="Request method"><option>GET</option></select></label>
        <label className="endpoint-field"><span>ENDPOINT</span><div className="endpoint-value"><span>api.firstcall.dev</span><b>/v1/hello</b></div></label>
      </div>
      <div className="guided-hint"><span className="hint-icon">✳</span> This sample endpoint is ready to try. No setup required.</div>
      <button className="run-button guided-run" onClick={onRun} disabled={requestState === 'loading'}>
        <span aria-hidden="true">{requestState === 'loading' ? '◌' : '▶'}</span>
        {requestState === 'loading' ? 'Sending request…' : 'Send my first request'}
        <span className="button-shortcut">STEP 1 OF 1</span>
      </button>
    </div>
  )
}

export default App
