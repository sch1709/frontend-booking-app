import React from 'react';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    // Log error to monitoring service in production
    console.error('Error caught by boundary:', error);
    console.error('Error info:', errorInfo);
    console.error('Error stack:', error.stack);
    console.error('Component stack:', errorInfo.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex flex-col items-center justify-center bg-black px-4">
          <h1 className="text-4xl font-bold text-red-500 mb-4">Something went wrong</h1>
          <p className="text-white text-center mb-6 max-w-md">
            We apologize for the inconvenience. Please refresh the page or try again later.
          </p>
          {process.env.NODE_ENV === 'development' && this.state.error && (
            <div className="text-white text-left mb-6 max-w-2xl bg-gray-800 p-4 rounded">
              <h3 className="text-red-400 font-bold mb-2">Debug Info:</h3>
              <p className="text-sm mb-2"><strong>Error:</strong> {this.state.error.message}</p>
              <pre className="text-xs overflow-auto max-h-40 bg-gray-900 p-2 rounded">
                {this.state.error.stack}
              </pre>
            </div>
          )}
          <button
            onClick={() => window.location.reload()}
            className="px-6 py-3 bg-yellow-500 text-black rounded-lg font-semibold hover:bg-yellow-600 transition"
          >
            Reload Page
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
