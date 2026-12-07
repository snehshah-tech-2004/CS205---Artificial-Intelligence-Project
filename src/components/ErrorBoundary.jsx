import { Component } from 'react'

// Safety net: if something throws while rendering, show a friendly screen
// instead of a blank page. Entries are saved in the browser, so nothing is lost.
class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { failed: false }
  }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error) {
    console.error('App crashed:', error)
  }

  render() {
    if (!this.state.failed) return this.props.children

    return (
      <div className="flex min-h-screen items-center justify-center p-6">
        <div className="max-w-md rounded-3xl border border-black/5 bg-white p-8 text-center shadow-2xl dark:border-white/10 dark:bg-gray-800">
          <p aria-hidden="true" className="text-5xl">🌧️</p>
          <h1 className="mt-4 text-xl font-extrabold text-gray-900 dark:text-white">Something went wrong</h1>
          <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">
            The app hit an unexpected problem. Your entries are saved on this device and are safe. Reloading usually fixes it.
          </p>
          <button type="button" onClick={() => window.location.reload()} className="btn-primary mt-6">
            Reload the app
          </button>
        </div>
      </div>
    )
  }
}

export default ErrorBoundary