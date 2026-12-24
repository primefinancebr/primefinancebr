import { useEffect } from 'react';
import { LockKeyhole, X } from 'lucide-react';

interface PrivacyModalProps {
  open: boolean;
  onClose: () => void;
}

export function PrivacyModal({ open, onClose }: PrivacyModalProps) {
  useEffect(() => {
    if (!open) return;
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="privacy-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-line bg-surface p-6 shadow-[var(--shadow-sheet)]"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-soft text-emerald-brand">
              <LockKeyhole size={18} />
            </div>
            <div>
              <h2 id="privacy-modal-title" className="text-base font-semibold text-ink">
                Política de privacidade
              </h2>
              <p className="text-xs text-ink-muted">Uso das respostas neste atendimento</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar política de privacidade"
            className="flex h-10 w-10 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-surface-subtle hover:text-ink"
          >
            <X size={18} />
          </button>
        </div>

        <div className="space-y-3 text-sm leading-relaxed text-ink-muted">
          <p>
            As informações preenchidas nesta etapa (nome e respostas de pré-qualificação) são
            utilizadas exclusivamente para verificar a adequação ao atendimento e agilizar seu
            contato pelo WhatsApp.
          </p>
          <p>
            Neste aplicativo de demonstração, os registros ficam armazenados localmente no seu
            próprio navegador e podem ser apagados a qualquer momento na aba de Leads.
          </p>
          <p>
            Ao clicar em continuar no WhatsApp, uma mensagem pré-preenchida será aberta no
            aplicativo oficial para você revisar antes de enviar.
          </p>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] rounded-xl bg-emerald-brand px-5 text-sm font-semibold text-white transition-colors hover:bg-emerald-brand-hover"
          >
            Entendi
          </button>
        </div>
      </div>
    </div>
  );
}
