import { Component } from 'react'
import './ErrorBoundary.css'

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('Uncaught application error:', error, info)
  }

  render() {
    const { error } = this.state
    if (!error) return this.props.children

    const message = error?.message || String(error)

    return (
      <div className="eb-screen" role="alert">
        <div className="eb-card">
          <div className="eb-icon" aria-hidden="true">!</div>
          <h1 className="eb-title">Something went wrong</h1>
          <p className="eb-text">
            The page could not be displayed because of an application error. You can reload the page to try again.
          </p>
          <pre className="eb-details">{message}</pre>
          <button type="button" className="eb-button" onClick={() => window.location.reload()}>
            Reload page
          </button>
        </div>
      </div>
    )
  }
}
