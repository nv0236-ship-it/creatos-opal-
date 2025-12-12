
import React, { type ReactNode } from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App.tsx';
import { AppProvider } from './context/AppProvider.tsx';

interface ErrorBoundaryProps {
  children?: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: any;
}

class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = { hasError: false, error: null };
  // Explicitly declare props to avoid TS errors in strict mode
  declare props: Readonly<ErrorBoundaryProps> & Readonly<{ children?: ReactNode }>;

  static getDerivedStateFromError(error: any): ErrorBoundaryState { 
    return { hasError: true, error }; 
  }

  componentDidCatch(error: any, errorInfo: any) {
    console.error("Uncaught error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          padding: '40px', 
          color: '#ef4444', 
          backgroundColor: '#111827', 
          height: '100vh', 
          fontFamily: 'sans-serif'
        }}>
          <h1 style={{fontSize: '24px', fontWeight: 'bold', marginBottom: '16px'}}>Something went wrong.</h1>
          <div style={{color: '#9ca3af', marginBottom: '20px'}}>
             Please check the console for more details. Common issues:
             <ul style={{marginLeft: '20px', marginTop: '10px'}}>
                <li>Missing API_KEY in .env file</li>
                <li>Import conflicts (React 18 vs 19)</li>
             </ul>
          </div>
          <pre style={{
            backgroundColor: '#1f2937', 
            padding: '20px', 
            borderRadius: '8px', 
            overflow: 'auto',
            color: '#e5e7eb'
          }}>
            {this.state.error?.toString()}
          </pre>
          <button 
            onClick={() => window.location.reload()} 
            style={{
                marginTop: '20px',
                padding: '10px 20px',
                backgroundColor: '#8b5cf6',
                color: 'white',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer',
                fontWeight: 'bold'
            }}
          >
            Reload Page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <ErrorBoundary>
        <AppProvider>
          <App />
        </AppProvider>
    </ErrorBoundary>
  </React.StrictMode>
);
