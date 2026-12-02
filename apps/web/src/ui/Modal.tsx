import { useEffect, useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { IconClose } from "./icons";
import { Button, IconButton, cx } from "./primitives";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  children?: ReactNode;
  /** Botões do rodapé. A ação segura vem primeiro (à esquerda). */
  actions?: ReactNode;
  size?: "sm" | "md";
  /** Elemento que recebe o foco ao abrir; padrão: primeiro elemento focável. */
  initialFocusRef?: React.RefObject<HTMLElement>;
}

/**
 * Modal acessível: botão Fechar visível, Escape fecha, foco preso dentro
 * e devolvido ao elemento de origem ao fechar.
 */
export function Modal({
  open,
  onClose,
  title,
  children,
  actions,
  size = "sm",
  initialFocusRef,
}: ModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    const dialog = dialogRef.current;
    const first =
      initialFocusRef?.current ?? dialog?.querySelector<HTMLElement>(FOCUSABLE);
    first?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const shell = document.querySelector<HTMLElement>(".fx-shell");
    const prevInert = shell?.inert ?? false;
    if (shell) shell.inert = true;

    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (e.key !== "Tab" || !dialog) return;
      const items = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (items.length === 0) return;
      const firstEl = items[0];
      const lastEl = items[items.length - 1];
      if (e.shiftKey && document.activeElement === firstEl) {
        e.preventDefault();
        lastEl.focus();
      } else if (!e.shiftKey && document.activeElement === lastEl) {
        e.preventDefault();
        firstEl.focus();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      if (shell) shell.inert = prevInert;
      opener?.focus?.();
    };
  }, [open, initialFocusRef]);

  if (!open) return null;
  return createPortal(
    <div
      className="fx-modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={cx("fx-modal", `fx-modal--${size}`)}
      >
        <div className="fx-modal__header">
          <h2 id={titleId} className="fx-modal__title">
            {title}
          </h2>
          <IconButton
            label="Fechar"
            icon={<IconClose />}
            onClick={onClose}
            variant="ghost"
          />
        </div>
        {children && <div className="fx-modal__body">{children}</div>}
        {actions && <div className="fx-modal__actions">{actions}</div>}
      </div>
    </div>,
    document.body,
  );
}

export interface ConfirmDialogProps {
  open: boolean;
  title: ReactNode;
  children: ReactNode;
  cancelLabel: string;
  confirmLabel: string;
  /** "danger" quando a confirmação substitui conteúdo (restaurar, usar código salvo). */
  tone?: "primary" | "danger";
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmDialog({
  open,
  title,
  children,
  cancelLabel,
  confirmLabel,
  tone = "primary",
  onCancel,
  onConfirm,
}: ConfirmDialogProps) {
  return (
    <Modal
      open={open}
      onClose={onCancel}
      title={title}
      actions={
        <>
          <Button variant="secondary" onClick={onCancel}>
            {cancelLabel}
          </Button>
          <Button
            variant={tone === "danger" ? "danger" : "primary"}
            onClick={onConfirm}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      <p className="fx-modal__text">{children}</p>
    </Modal>
  );
}

/* ---------- Os quatro modais do briefing ---------- */

type Pick2 = { open: boolean; onCancel: () => void; onConfirm: () => void };

export function RestoreOriginalDialog(p: Pick2) {
  return (
    <ConfirmDialog
      {...p}
      tone="danger"
      title="Restaurar o código original?"
      cancelLabel="Continuar editando"
      confirmLabel="Restaurar original"
    >
      O código original vai substituir o seu rascunho atual. As alterações não
      enviadas serão perdidas. Tentativas já enviadas continuam no histórico.
    </ConfirmDialog>
  );
}

export function RevealReferenceDialog(p: Pick2) {
  return (
    <ConfirmDialog
      {...p}
      title="Consultar a solução de referência?"
      cancelLabel="Continuar tentando"
      confirmLabel="Consultar solução"
    >
      A referência será revelada abaixo do editor. Seu rascunho é mantido e você
      pode continuar refatorando do seu jeito: existem outras soluções válidas.
    </ConfirmDialog>
  );
}

export function UseSavedAttemptDialog(p: Pick2 & { attemptNumber: number }) {
  const { attemptNumber, ...rest } = p;
  return (
    <ConfirmDialog
      {...rest}
      tone="danger"
      title={`Usar o código da tentativa #${attemptNumber}?`}
      cancelLabel="Manter rascunho atual"
      confirmLabel="Usar código salvo"
    >
      Há outro rascunho deste exercício neste navegador. O código salvo vai
      substituí-lo. A tentativa #{attemptNumber} continua igual no histórico.
    </ConfirmDialog>
  );
}

const HOW_IT_WORKS: Array<[string, string]> = [
  [
    "Escolha um exercício.",
    "Use a biblioteca ou gere um novo por assunto, dificuldade e contexto.",
  ],
  [
    "Refatore no editor.",
    "Preserve o resultado descrito no enunciado; consulte o original quando quiser.",
  ],
  [
    "Envie a tentativa.",
    "A IA lê o código e comenta a abordagem. O código não é executado.",
  ],
  ["Peça dicas.", "São três, uma de cada vez, e ficam abertas."],
  [
    "Consulte a referência.",
    "É uma solução possível entre várias. Seu rascunho continua intacto.",
  ],
  [
    "Rascunho no navegador.",
    "Um por exercício, salvo neste navegador quando possível. Sem cadastro.",
  ],
  [
    "Histórico compartilhado.",
    "Tentativas e resultados ficam visíveis para todos que usam esta instalação.",
  ],
];

export function HowItWorksDialog({
  open,
  onClose,
  onStart,
}: {
  open: boolean;
  onClose: () => void;
  onStart: () => void;
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      size="md"
      title="Como funciona"
      actions={
        <>
          <Button variant="secondary" onClick={onClose}>
            Fechar
          </Button>
          <Button onClick={onStart}>Começar a praticar</Button>
        </>
      }
    >
      <ol className="fx-steps">
        {HOW_IT_WORKS.map(([t, d], i) => (
          <li key={t} className="fx-steps__item">
            <span className="fx-steps__n" aria-hidden="true">
              {i + 1}
            </span>
            <span>
              <strong>{t}</strong>{" "}
              <span className="fx-text-secondary">{d}</span>
            </span>
          </li>
        ))}
      </ol>
    </Modal>
  );
}
