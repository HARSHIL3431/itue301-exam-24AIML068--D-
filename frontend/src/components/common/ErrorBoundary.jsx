import { Component } from 'react';
import { Link } from 'react-router-dom';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || 'Failed to load page module.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="card empty-state" style={{ maxWidth: '520px', margin: '2rem auto' }}>
          <h2>Unable to Load View</h2>
          <p className="page-subtitle" style={{ margin: '0.75rem 0 1.25rem' }}>
            {this.state.message}
          </p>
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center' }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => this.setState({ hasError: false, message: '' })}
            >
              Retry
            </button>
            <Link to="/" className="btn btn-outline">
              Go Home
            </Link>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
