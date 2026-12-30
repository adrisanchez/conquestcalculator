import type { ReactNode } from 'react';
import './StatusBanner.css';

interface StatusBannerProps {
  tone: 'error' | 'warning' | 'info' | 'success';
  title?: string;
  children: ReactNode;
  role?: 'alert' | 'status';
}

const ICONS: Record<StatusBannerProps['tone'], string> = {
  error: '!',
  warning: '⚠',
  info: 'i',
  success: '✓',
};

export function StatusBanner({ tone, title, children, role = 'status' }: StatusBannerProps) {
  return (
    <div className={`status-banner status-banner--${tone}`} role={role}>
      <span className="status-banner__icon" aria-hidden="true">
        {ICONS[tone]}
      </span>
      <div className="status-banner__content">
        {title && <div className="status-banner__title">{title}</div>}
        <div>{children}</div>
      </div>
    </div>
  );
}

