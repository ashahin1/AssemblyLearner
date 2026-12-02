// COE224: Assembly Language Studio - Error Boundary Component

import { Component, ErrorInfo, ReactNode } from 'react';
import { AppLanguage, getDictionary } from '../i18n/translate';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('COE224 Uncaught Error:', error, errorInfo);
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleResetStorage = () => {
    try {
      localStorage.clear();
    } catch {}
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      let lang: AppLanguage = 'en';
      let isLight = false;
      try {
        if (typeof localStorage !== 'undefined') {
          if (localStorage.getItem('coe224_language') === 'ar') {
            lang = 'ar';
          }
          if (localStorage.getItem('coe224_theme') === 'light') {
            isLight = true;
          }
        }
      } catch {}
      const isAr = lang === 'ar';
      const eb = getDictionary(lang).errorBoundary;

      return (
        <div
          dir={isAr ? 'rtl' : 'ltr'}
          style={{
            minHeight: '100vh',
            backgroundColor: isLight ? '#f1f5f9' : '#020617',
            color: isLight ? '#0f172a' : '#f8fafc',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px',
            fontFamily: "'Segoe UI', Tahoma, 'Noto Sans Arabic', system-ui, -apple-system, sans-serif",
          }}
        >
          <div
            style={{
              maxWidth: '560px',
              width: '100%',
              backgroundColor: isLight ? '#ffffff' : '#0f172a',
              border: isLight ? '1px solid #e11d48' : '1px solid #dc2626',
              borderRadius: '12px',
              padding: '24px',
              boxShadow: isLight
                ? '0 20px 25px -5px rgba(15, 23, 42, 0.12)'
                : '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
            }}
          >
            <h2
              style={{
                fontSize: '18px',
                fontWeight: 'bold',
                color: isLight ? '#be123c' : '#f87171',
                marginBottom: '8px',
              }}
            >
              {eb.heading}
            </h2>
            <p style={{ color: isLight ? '#475569' : '#94a3b8', fontSize: '14px', marginBottom: '16px' }}>
              {eb.message}
            </p>
            <pre
              dir="ltr"
              style={{
                backgroundColor: isLight ? '#fff1f2' : '#020617',
                color: isLight ? '#9f1239' : '#fca5a5',
                padding: '12px',
                borderRadius: '8px',
                fontSize: '12px',
                overflowX: 'auto',
                textAlign: 'left',
                marginBottom: '20px',
                border: isLight ? '1px solid #fecdd3' : '1px solid #1e293b',
              }}
            >
              {this.state.error?.message || eb.unknownError}
            </pre>
            <div style={{ display: 'flex', gap: '12px' }}>
              <button
                onClick={this.handleReload}
                style={{
                  backgroundColor: '#0284c7',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '6px',
                  padding: '8px 16px',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {eb.reloadStudio}
              </button>
              <button
                onClick={this.handleResetStorage}
                style={{
                  backgroundColor: isLight ? '#e2e8f0' : '#334155',
                  color: isLight ? '#1e293b' : '#e2e8f0',
                  border: 'none',
                  borderRadius: '6px',
                  padding: '8px 16px',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {eb.resetAndReload}
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
