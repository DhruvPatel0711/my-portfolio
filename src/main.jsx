import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import ErrorBoundary from './components/ErrorBoundary';
import './index.css';
import './ui.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary fallback={<p style={{ padding: '30vh 24px', textAlign: 'center' }}>Something went wrong. Please reload the page.</p>}>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
);
