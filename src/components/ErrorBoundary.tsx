import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { withTranslation, type WithTranslation } from 'react-i18next';
import { buttonClass } from '@/components/ui/buttonStyles';

interface State {
  failed: boolean;
}

/** Catches render errors (and stale chunks after a new deploy) and offers a reload. */
class Boundary extends Component<WithTranslation & { children: ReactNode }, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // Kept for the browser's developer tools only; nothing is sent anywhere.
    if (import.meta.env.DEV) console.error(error, info.componentStack);
  }

  render() {
    const { t, children } = this.props;
    if (!this.state.failed) return children;
    return (
      <div className="container-page grid min-h-[70dvh] place-items-center py-16">
        <div className="max-w-md text-center" role="alert">
          <span className="bg-accent-soft text-accent-ink mx-auto grid size-14 place-items-center rounded-2xl">
            <AlertTriangle className="size-7" aria-hidden />
          </span>
          <h1 className="mt-6 text-2xl font-extrabold">{t('crash.title')}</h1>
          <p className="text-muted mt-3">{t('crash.text')}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className={buttonClass('primary', 'lg', 'mt-8')}
          >
            <RotateCcw className="size-4" aria-hidden />
            {t('crash.reload')}
          </button>
        </div>
      </div>
    );
  }
}

export const ErrorBoundary = withTranslation()(Boundary);
