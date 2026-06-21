import { type ButtonHTMLAttributes, type ReactNode } from 'react'
import { clsx } from 'clsx'

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger'
type ButtonSize    = 'sm' | 'md' | 'lg'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  loading?: boolean
  icon?: ReactNode
  iconPosition?: 'left' | 'right'
  fullWidth?: boolean
}

export function Button({
  variant = 'secondary',
  size = 'md',
  loading = false,
  icon,
  iconPosition = 'left',
  fullWidth = false,
  disabled,
  children,
  className,
  ...rest
}: ButtonProps) {
  const isDisabled = disabled || loading

  return (
    <button
      disabled={isDisabled}
      className={clsx('wco-btn', `wco-btn--${variant}`, `wco-btn--${size}`, {
        'wco-btn--full': fullWidth,
        'wco-btn--loading': loading,
      }, className)}
      {...rest}
    >
      {loading && <span className="wco-btn__spinner" aria-hidden="true" />}
      {!loading && icon && iconPosition === 'left' && (
        <span className="wco-btn__icon">{icon}</span>
      )}
      {children && <span className="wco-btn__label">{children}</span>}
      {!loading && icon && iconPosition === 'right' && (
        <span className="wco-btn__icon">{icon}</span>
      )}

      <style>{`
        .wco-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          font-family: var(--font-sans);
          font-weight: 500;
          border-radius: var(--radius-md);
          border: 1px solid transparent;
          transition:
            background var(--transition-fast),
            border-color var(--transition-fast),
            color var(--transition-fast),
            opacity var(--transition-fast);
          cursor: pointer;
          position: relative;
          white-space: nowrap;
        }

        .wco-btn:disabled { opacity: 0.45; cursor: not-allowed; }
        .wco-btn:focus-visible { box-shadow: var(--focus-ring); }

        /* Sizes */
        .wco-btn--sm  { padding: 4px 10px;  font-size: 12px; }
        .wco-btn--md  { padding: 7px 16px;  font-size: 13px; }
        .wco-btn--lg  { padding: 10px 22px; font-size: 14px; }
        .wco-btn--full { width: 100%; }

        /* Primary */
        .wco-btn--primary {
          background: var(--accent);
          border-color: var(--accent);
          color: #fff;
        }
        .wco-btn--primary:not(:disabled):hover {
          background: var(--accent-dim);
          border-color: var(--accent-dim);
        }

        /* Secondary */
        .wco-btn--secondary {
          background: var(--bg-raised);
          border-color: var(--border-strong);
          color: var(--text-primary);
        }
        .wco-btn--secondary:not(:disabled):hover {
          background: var(--bg-hover);
          border-color: var(--accent-dim);
        }

        /* Ghost */
        .wco-btn--ghost {
          background: transparent;
          border-color: transparent;
          color: var(--text-secondary);
        }
        .wco-btn--ghost:not(:disabled):hover {
          background: var(--bg-raised);
          color: var(--text-primary);
        }

        /* Danger */
        .wco-btn--danger {
          background: transparent;
          border-color: var(--status-wrong);
          color: var(--status-wrong);
        }
        .wco-btn--danger:not(:disabled):hover {
          background: rgba(198, 40, 40, 0.1);
        }

        /* Spinner */
        .wco-btn__spinner {
          display: inline-block;
          width: 12px;
          height: 12px;
          border: 1.5px solid currentColor;
          border-top-color: transparent;
          border-radius: 50%;
          animation: btn-spin 0.6s linear infinite;
        }

        @keyframes btn-spin {
          to { transform: rotate(360deg); }
        }

        .wco-btn__icon {
          display: flex;
          align-items: center;
          flex-shrink: 0;
        }
      `}</style>
    </button>
  )
}

export default Button
