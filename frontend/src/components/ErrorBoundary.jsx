import React, { Component } from 'react';
import ServerErrorPage from '../pages/ErrorPages/ServerErrorPage';

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    // You can log the error to an error reporting service here (e.g., Sentry)
    console.error("ErrorBoundary caught an error", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      // You can render any custom fallback UI
      return <ServerErrorPage />;
    }

    return this.props.children; 
  }
}

export default ErrorBoundary;
