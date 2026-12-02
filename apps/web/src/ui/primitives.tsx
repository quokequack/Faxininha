import {
  forwardRef,
  useId,
  type AnchorHTMLAttributes,
  type ButtonHTMLAttributes,
  type HTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
} from "react";
import {
  IconAlert,
  IconCheck,
  IconHalf,
  IconInfo,
  IconClose,
  IconRestore,
  IconHelp,
  IconPause,
} from "./icons";
import {
  attemptStatusLabel,
  criterionStatusLabel,
  type AttemptStatus,
  type CriterionStatus,
} from "./types";

export function cx(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(" ");
}

/* ---------- Spinner ---------- */
export function Spinner({
  size = 16,
  label,
}: {
  size?: number;
  label?: string;
}) {
  return (
    <span
      className="fx-spinner"
      role={label ? "status" : undefined}
      aria-label={label}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2.5}
        strokeLinecap="round"
        aria-hidden="true"
      >
        <path d="M21 12a9 9 0 1 1-9-9" />
      </svg>
    </span>
  );
}

/* ---------- Button ---------- */
export type ButtonVariant =
  "primary" | "secondary" | "ghost" | "danger" | "inverse" | "outline-inverse";
export type ButtonSize = "sm" | "md" | "lg";

interface ButtonOwnProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Mostra spinner, define aria-busy e desabilita. */
  loading?: boolean;
  icon?: ReactNode;
  iconEnd?: ReactNode;
  block?: boolean;
}

export type ButtonProps = ButtonOwnProps &
  ButtonHTMLAttributes<HTMLButtonElement>;

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    {
      variant = "primary",
      size = "md",
      loading,
      icon,
      iconEnd,
      block,
      className,
      children,
      disabled,
      type = "button",
      ...rest
    },
    ref,
  ) {
    return (
      <button
        ref={ref}
        type={type}
        className={cx(
          "fx-btn",
          `fx-btn--${variant}`,
          `fx-btn--${size}`,
          block && "fx-btn--block",
          className,
        )}
        disabled={disabled || loading}
        aria-busy={loading || undefined}
        {...rest}
      >
        {loading ? <Spinner /> : icon}
        <span>{children}</span>
        {iconEnd}
      </button>
    );
  },
);

export type LinkButtonProps = Omit<ButtonOwnProps, "loading"> &
  AnchorHTMLAttributes<HTMLAnchorElement>;

/** Mesmo visual do Button, para navegação (ex.: Praticar → #/exercises/:id). */
export function LinkButton({
  variant = "primary",
  size = "md",
  icon,
  iconEnd,
  block,
  className,
  children,
  ...rest
}: LinkButtonProps) {
  return (
    <a
      className={cx(
        "fx-btn",
        `fx-btn--${variant}`,
        `fx-btn--${size}`,
        block && "fx-btn--block",
        className,
      )}
      {...rest}
    >
      {icon}
      <span>{children}</span>
      {iconEnd}
    </a>
  );
}

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Obrigatório: vira aria-label. */
  label: string;
  icon: ReactNode;
  variant?: "secondary" | "ghost" | "inverse";
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(
  function IconButton(
    { label, icon, variant = "secondary", className, type = "button", ...rest },
    ref,
  ) {
    return (
      <button
        ref={ref}
        type={type}
        aria-label={label}
        title={label}
        className={cx("fx-icon-btn", `fx-icon-btn--${variant}`, className)}
        {...rest}
      >
        {icon}
      </button>
    );
  },
);

/* ---------- Badges ---------- */
export type BadgeTone =
  "neutral" | "inverse" | "outline" | "good" | "warn" | "danger" | "info";

export function Badge({
  tone = "neutral",
  icon,
  children,
  className,
}: {
  tone?: BadgeTone;
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span className={cx("fx-badge", `fx-badge--${tone}`, className)}>
      {icon}
      {children}
    </span>
  );
}

const criterionTone: Record<CriterionStatus, BadgeTone> = {
  improved: "good",
  partial: "warn",
  revisit: "danger",
  unproven: "info",
};
const criterionIcon: Record<CriterionStatus, ReactNode> = {
  improved: <IconCheck size={13} />,
  partial: <IconHalf size={13} />,
  revisit: <IconRestore size={13} />,
  unproven: <IconHelp size={13} />,
};

/** Estado de um critério do feedback: Melhorou, Parcial, Rever, Não comprovado. */
export function CriterionBadge({ status }: { status: CriterionStatus }) {
  return (
    <Badge tone={criterionTone[status]} icon={criterionIcon[status]}>
      {criterionStatusLabel[status]}
    </Badge>
  );
}

const attemptTone: Record<AttemptStatus, BadgeTone> = {
  processing: "info",
  completed: "good",
  failed: "danger",
  interrupted: "warn",
};

export function AttemptStatusBadge({ status }: { status: AttemptStatus }) {
  const icon =
    status === "processing" ? (
      <Spinner size={13} />
    ) : status === "completed" ? (
      <IconCheck size={13} />
    ) : status === "failed" ? (
      <IconClose size={13} />
    ) : (
      <IconPause size={13} />
    );
  return (
    <Badge tone={attemptTone[status]} icon={icon}>
      {attemptStatusLabel[status]}
    </Badge>
  );
}

/* ---------- Card ---------- */
export interface CardProps extends HTMLAttributes<HTMLElement> {
  variant?: "default" | "inverse" | "dashed" | "outline";
  as?: "section" | "div" | "article" | "aside" | "li";
  padding?: "sm" | "md" | "lg";
}

export function Card({
  variant = "default",
  as: Tag = "section",
  padding = "md",
  className,
  ...rest
}: CardProps) {
  return (
    <Tag
      className={cx(
        "fx-card",
        `fx-card--${variant}`,
        `fx-card--pad-${padding}`,
        className,
      )}
      {...rest}
    />
  );
}

/** Rótulo de seção em caixa alta ("Comportamento esperado", "Critérios de revisão"). */
export function Eyebrow({
  children,
  as: Tag = "h3",
}: {
  children: ReactNode;
  as?: "h2" | "h3" | "h4" | "p";
}) {
  return <Tag className="fx-eyebrow">{children}</Tag>;
}

/* ---------- Notice ---------- */
export type NoticeTone =
  "neutral" | "info" | "success" | "warning" | "danger" | "inverse";

export interface NoticeProps {
  tone?: NoticeTone;
  title?: ReactNode;
  children?: ReactNode;
  icon?: ReactNode | false;
  /** Erros usam "alert"; progresso usa "status". */
  role?: "alert" | "status";
  actions?: ReactNode;
  className?: string;
}

const noticeIcon: Record<NoticeTone, ReactNode> = {
  neutral: <IconInfo />,
  info: <IconInfo />,
  success: <IconCheck />,
  warning: <IconAlert />,
  danger: <IconAlert />,
  inverse: <IconInfo />,
};

/** Banner de mensagem, posicionado perto da ação a que se refere. */
export function Notice({
  tone = "neutral",
  title,
  children,
  icon,
  role,
  actions,
  className,
}: NoticeProps) {
  return (
    <div
      className={cx("fx-notice", `fx-notice--${tone}`, className)}
      role={role}
    >
      {icon !== false && (
        <span className="fx-notice__icon">{icon ?? noticeIcon[tone]}</span>
      )}
      <div className="fx-notice__body">
        {title && <strong>{title}</strong>} {children}
        {actions && <div className="fx-notice__actions">{actions}</div>}
      </div>
    </div>
  );
}

/* ---------- Fields ---------- */
interface FieldShell {
  label: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  tone?: "light" | "dark";
}

export const TextField = forwardRef<
  HTMLInputElement,
  FieldShell &
    InputHTMLAttributes<HTMLInputElement> & { leadingIcon?: ReactNode }
>(function TextField(
  { label, hint, error, tone = "light", leadingIcon, id, className, ...rest },
  ref,
) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <div className={cx("fx-field", `fx-field--${tone}`, className)}>
      <label htmlFor={fid} className="fx-field__label">
        {label}
      </label>
      <div className="fx-field__control">
        {leadingIcon && <span className="fx-field__icon">{leadingIcon}</span>}
        <input
          ref={ref}
          id={fid}
          className={cx(
            "fx-input",
            leadingIcon ? "fx-input--with-icon" : undefined,
          )}
          aria-invalid={error ? true : undefined}
          aria-describedby={
            error ? `${fid}-err` : hint ? `${fid}-hint` : undefined
          }
          {...rest}
        />
      </div>
      {hint && !error && (
        <span id={`${fid}-hint`} className="fx-field__hint">
          {hint}
        </span>
      )}
      {error && (
        <span id={`${fid}-err`} className="fx-field__error">
          {error}
        </span>
      )}
    </div>
  );
});

export interface SelectOption<V extends string = string> {
  value: V;
  label: string;
}

export function SelectField<V extends string>({
  label,
  hint,
  error,
  tone = "light",
  options,
  value,
  onValueChange,
  id,
  className,
  ...rest
}: FieldShell &
  Omit<SelectHTMLAttributes<HTMLSelectElement>, "value" | "onChange"> & {
    options: ReadonlyArray<SelectOption<V>>;
    value: V | "";
    onValueChange: (value: V) => void;
  }) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <div className={cx("fx-field", `fx-field--${tone}`, className)}>
      <label htmlFor={fid} className="fx-field__label">
        {label}
      </label>
      <select
        id={fid}
        className="fx-input fx-select"
        value={value}
        onChange={(e) => onValueChange(e.target.value as V)}
        aria-invalid={error ? true : undefined}
        aria-describedby={
          error ? `${fid}-err` : hint ? `${fid}-hint` : undefined
        }
        {...rest}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      {hint && !error && (
        <span id={`${fid}-hint`} className="fx-field__hint">
          {hint}
        </span>
      )}
      {error && (
        <span id={`${fid}-err`} className="fx-field__error">
          {error}
        </span>
      )}
    </div>
  );
}

/* ---------- SegmentedControl ---------- */
export interface SegmentedControlProps<V extends string> {
  label: string;
  /** Rótulo visível acima do controle; sem ele, label vira aria-label. */
  showLabel?: boolean;
  options: ReadonlyArray<SelectOption<V>>;
  value: V;
  onChange: (value: V) => void;
  tone?: "light" | "dark";
  size?: "sm" | "md";
  stretch?: boolean;
}

/** Grupo de botões em pílula com aria-pressed (filtros, Seu código/Original). */
export function SegmentedControl<V extends string>({
  label,
  showLabel,
  options,
  value,
  onChange,
  tone = "light",
  size = "md",
  stretch,
}: SegmentedControlProps<V>) {
  const id = useId();
  return (
    <div className="fx-segmented-wrap">
      {showLabel && (
        <span id={id} className="fx-field__label">
          {label}
        </span>
      )}
      <div
        role="group"
        aria-labelledby={showLabel ? id : undefined}
        aria-label={showLabel ? undefined : label}
        className={cx(
          "fx-segmented",
          `fx-segmented--${tone}`,
          `fx-segmented--${size}`,
          stretch && "fx-segmented--stretch",
        )}
      >
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            aria-pressed={o.value === value}
            onClick={() => onChange(o.value)}
            className="fx-segmented__item"
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ---------- Meter ---------- */
export function Meter({
  label,
  used,
  limit,
  tone = "light",
  warnAt = 0.8,
}: {
  label: string;
  used: number;
  limit: number;
  tone?: "light" | "dark";
  warnAt?: number;
}) {
  const ratio = limit > 0 ? Math.min(1, used / limit) : 0;
  const warn = ratio >= warnAt;
  return (
    <div
      className={cx("fx-meter", `fx-meter--${tone}`, warn && "fx-meter--warn")}
    >
      <div className="fx-meter__row">
        <span className="fx-meter__label">{label}</span>
        <span>
          <strong>{used}</strong> de {limit}
        </span>
      </div>
      <div
        className="fx-meter__track"
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={limit}
        aria-valuenow={used}
      >
        <div className="fx-meter__fill" style={{ width: `${ratio * 100}%` }} />
      </div>
    </div>
  );
}

/* ---------- EmptyState ---------- */
export function EmptyState({
  icon,
  title,
  children,
  actions,
  headingLevel = "h3",
}: {
  icon?: ReactNode;
  title: ReactNode;
  children?: ReactNode;
  actions?: ReactNode;
  headingLevel?: "h2" | "h3";
}) {
  const H = headingLevel;
  return (
    <div className="fx-empty" role="status">
      {icon && <span className="fx-empty__icon">{icon}</span>}
      <H className="fx-empty__title">{title}</H>
      {children && <p className="fx-empty__text">{children}</p>}
      {actions && <div className="fx-empty__actions">{actions}</div>}
    </div>
  );
}

/** Placeholder de carregamento (catálogo, referência). */
export function Skeleton({
  lines = 3,
  height = 64,
  dark,
}: {
  lines?: number;
  height?: number;
  dark?: boolean;
}) {
  return (
    <div
      className={cx("fx-skeleton", dark && "fx-skeleton--dark")}
      aria-hidden="true"
    >
      {Array.from({ length: lines }, (_, i) => (
        <div key={i} className="fx-skeleton__bar" style={{ height }} />
      ))}
    </div>
  );
}

/** Texto apenas para leitores de tela. */
export function VisuallyHidden({ children }: { children: ReactNode }) {
  return <span className="fx-sr-only">{children}</span>;
}
