import { AlertCircle, ChevronLeft, ChevronRight, Search } from 'lucide-react';
import type {
  ButtonHTMLAttributes,
  HTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  ComponentPropsWithRef,
} from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'danger';
export function Button({
  variant = 'secondary',
  className = '',
  type = 'button',
  loading,
  disabled,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; loading?: boolean }) {
  return (
    <button
      {...props}
      type={type}
      className={`button ${variant} ${className}`}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
    >
      {children}
      {loading && <span className="sr-only"> · Đang xử lý</span>}
    </button>
  );
}
export function IconButton({
  label,
  children,
  className = '',
  type = 'button',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      {...props}
      type={type}
      className={`icon-button ${className}`}
      aria-label={label}
      title={label}
    >
      {children}
    </button>
  );
}
export function Card({ className = '', ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div {...props} className={`card ${className}`} />;
}
export function GlassCard({ className = '', ...props }: HTMLAttributes<HTMLDivElement>) {
  return <Card {...props} className={`glass ${className}`} />;
}
export function Badge({
  variant = '',
  children,
}: {
  variant?: '' | 'good' | 'bad' | 'warn' | 'info';
  children: ReactNode;
}) {
  return <span className={`badge ${variant}`}>{children}</span>;
}
type Field = { label: string; hint?: ReactNode };
export function Input({ label, hint, ...props }: InputHTMLAttributes<HTMLInputElement> & Field) {
  return (
    <label className="field">
      {label}
      <input {...props} />
      {hint && <small>{hint}</small>}
    </label>
  );
}
export function SearchInput({
  label = 'Tìm câu hỏi',
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label?: string }) {
  return (
    <label className="field">
      {label}
      <span className="search-field">
        <Search size={18} aria-hidden="true" />
        <input {...props} type="search" />
      </span>
    </label>
  );
}
export function Select({
  label,
  children,
  ...props
}: ComponentPropsWithRef<'select'> & { label: string }) {
  return (
    <label className="field">
      {label}
      <select {...props}>{children}</select>
    </label>
  );
}
type ChoiceProps = InputHTMLAttributes<HTMLInputElement> & { label: ReactNode };
export function Checkbox({ label, ...props }: ChoiceProps) {
  return (
    <label className="choice">
      <input {...props} type="checkbox" />
      <span>{label}</span>
    </label>
  );
}
export function RadioButton({ label, ...props }: ChoiceProps) {
  return (
    <label className="choice">
      <input {...props} type="radio" />
      <span>{label}</span>
    </label>
  );
}
export function Switch({ label, ...props }: ChoiceProps) {
  return (
    <label className="choice switch">
      <input {...props} type="checkbox" role="switch" />
      <span>{label}</span>
    </label>
  );
}
export function Tabs<T extends string>({
  label,
  items,
  value,
  onChange,
}: {
  label: string;
  items: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div className="row" role="group" aria-label={label}>
      {items.map((item) => (
        <Button
          key={item.value}
          aria-pressed={value === item.value}
          variant={value === item.value ? 'primary' : 'secondary'}
          onClick={() => onChange(item.value)}
        >
          {item.label}
        </Button>
      ))}
    </div>
  );
}
export function ProgressBar({ label, value, max }: { label: string; value: number; max: number }) {
  return (
    <progress
      aria-label={label}
      value={Math.max(0, Math.min(max, value))}
      max={max > 0 ? max : 1}
    />
  );
}
export function Pagination({
  page,
  totalPages,
  onChange,
}: {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
}) {
  if (totalPages < 2) return null;
  return (
    <nav className="row pager" aria-label="Phân trang">
      <Button disabled={page === 1} onClick={() => onChange(page - 1)}>
        <ChevronLeft aria-hidden="true" />
        Trang trước
      </Button>
      <span>
        Trang {page}/{totalPages}
      </span>
      <Button disabled={page === totalPages} onClick={() => onChange(page + 1)}>
        Trang sau
        <ChevronRight aria-hidden="true" />
      </Button>
    </nav>
  );
}
export function Skeleton({ label = 'Đang tải nội dung' }: { label?: string }) {
  return (
    <Card className="stack skeleton" role="status">
      <span>{label}</span>
      <div aria-hidden="true" />
    </Card>
  );
}
export function EmptyState({
  title,
  detail,
  action,
  icon,
}: {
  title: string;
  detail?: string;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <Card className="empty">
      {icon}
      <h2>{title}</h2>
      {detail && <p className="muted">{detail}</p>}
      {action}
    </Card>
  );
}
export function ErrorState({
  title,
  detail,
  onRetry,
}: {
  title: string;
  detail?: string;
  onRetry?: () => void;
}) {
  return (
    <Card className="empty" role="alert">
      <AlertCircle aria-hidden="true" />
      <h2>{title}</h2>
      {detail && <p>{detail}</p>}
      {onRetry && <Button onClick={onRetry}>Thử lại</Button>}
    </Card>
  );
}
