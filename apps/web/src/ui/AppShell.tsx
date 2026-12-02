import type { ReactNode } from "react";
import { IconGrid, IconHelp, IconHistory } from "./icons";
import { cx } from "./primitives";
import type { QuotaSnapshot } from "./types";

export type Section = "exercises" | "history";

export interface AppShellProps {
  active: Section | null;
  onOpenHowItWorks: () => void;
  /** Cartão "IA hoje" no menu lateral (opcional). */
  quota?: QuotaSnapshot | null;
  hrefs?: { home: string; exercises: string; history: string };
  children: ReactNode;
}

const DEFAULT_HREFS = { home: "#/", exercises: "#/", history: "#/history" };

/**
 * Estrutura comum: menu lateral no desktop; no celular (< 768px)
 * vira uma barra no topo com as três opções em pílula.
 */
export function AppShell({
  active,
  onOpenHowItWorks,
  quota,
  hrefs = DEFAULT_HREFS,
  children,
}: AppShellProps) {
  return (
    <div className="fx-shell">
      <aside className="fx-sidebar">
        <a href={hrefs.home} className="fx-brand">
          <img
            className="fx-brand__mark"
            src="/vassourinha.ico?v=2"
            alt=""
            width={50}
            height={50}
          />
          <span className="fx-brand__name">Faxininha</span>
        </a>
        <nav aria-label="Principal" className="fx-nav">
          <a
            href={hrefs.exercises}
            className="fx-nav__item"
            aria-current={active === "exercises" ? "page" : undefined}
          >
            <IconGrid size={19} />
            <span>Exercícios</span>
          </a>
          <a
            href={hrefs.history}
            className="fx-nav__item"
            aria-current={active === "history" ? "page" : undefined}
          >
            <IconHistory size={19} />
            <span>Histórico</span>
          </a>
          <button
            type="button"
            className="fx-nav__item"
            onClick={onOpenHowItWorks}
          >
            <IconHelp size={19} />
            <span>Como funciona</span>
          </button>
        </nav>
        {quota && <SidebarQuota quota={quota} href={hrefs.history} />}
      </aside>
      <main className="fx-main">{children}</main>
    </div>
  );
}

function SidebarQuota({ quota, href }: { quota: QuotaSnapshot; href: string }) {
  const row = (label: string, used: number, limit: number) => (
    <div className="fx-side-quota__row">
      <span className="fx-side-quota__line">
        <span>{label}</span>
        <span>
          {used}/{limit}
        </span>
      </span>
      <span
        className="fx-side-quota__track"
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={limit}
        aria-valuenow={used}
      >
        <span
          style={{
            width: `${Math.min(100, (used / Math.max(1, limit)) * 100)}%`,
          }}
        />
      </span>
    </div>
  );
  return (
    <div className="fx-side-quota">
      <strong>IA hoje</strong>
      {row("Gerações", quota.generations.used, quota.generations.limit)}
      {row("Revisões", quota.reviews.used, quota.reviews.limit)}
      <span className="fx-side-quota__note">
        Cotas compartilhadas pela instalação.
      </span>
      <a
        href={href}
        className={cx(
          "fx-btn",
          "fx-btn--inverse",
          "fx-btn--sm",
          "fx-btn--block",
        )}
      >
        <span>Ver limites</span>
      </a>
    </div>
  );
}

/** Cabeçalho de página com título grande e ações à direita. */
export function PageHeader({
  eyebrow,
  title,
  meta,
  actions,
  back,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  meta?: ReactNode;
  actions?: ReactNode;
  back?: ReactNode;
}) {
  return (
    <header className="fx-page-header">
      {back && <div className="fx-page-header__back">{back}</div>}
      <div className="fx-page-header__row">
        <div className="fx-page-header__text">
          {eyebrow && <p className="fx-page-header__eyebrow">{eyebrow}</p>}
          <h1 className="fx-page-header__title">{title}</h1>
          {meta && <div className="fx-page-header__meta">{meta}</div>}
        </div>
        {actions && <div className="fx-page-header__actions">{actions}</div>}
      </div>
    </header>
  );
}

/** Link de volta ("Todos os exercícios", "Todas as tentativas"). */
export function BackLink({
  href,
  children,
  icon,
}: {
  href: string;
  children: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <a href={href} className="fx-back-link">
      {icon}
      {children}
    </a>
  );
}
