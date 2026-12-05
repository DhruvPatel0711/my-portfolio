import { Component } from 'react';

// Keeps one failing piece (a WebGL canvas, say) from blanking the whole page.
// `fallback` is what shows in its place; omit it to render nothing.
export default class ErrorBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error) { console.error('Section failed to render:', error); }
  render() { return this.state.failed ? (this.props.fallback ?? null) : this.props.children; }
}
