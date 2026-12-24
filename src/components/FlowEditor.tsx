import { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import {
  BRAZILIAN_STATES,
  buildStateOptions,
  DEFAULT_ATTENDANT_PHOTO,
  formatBrazilPhoneDisplay,
  isValidBrazilPhone,
  sanitizeBrazilPhone,
} from '../data/presets';
import type { FunnelConfig, FunnelQuestion, NicheId, QuestionOption } from '../types/funnel';

interface FlowEditorProps {
  config: FunnelConfig;
  activeNiche: NicheId;
  onSelectNiche: (niche: NicheId) => void;
  onChange: (next: FunnelConfig) => void;
  onResetPreset: () => void;
  onPreviewChat: () => void;
}

const PRESET_TABS: { id: NicheId; label: string }[] = [
  { id: 'commerce', label: 'Comerciantes' },
  { id: 'uber', label: 'Motoristas' },
  { id: 'custom', label: 'Personalizado' },
];

export function FlowEditor({
  config,
  activeNiche,
  onSelectNiche,
  onChange,
  onResetPreset,
  onPreviewChat,
}: FlowEditorProps) {
  const [phoneInput, setPhoneInput] = useState(() =>
    formatBrazilPhoneDisplay(config.whatsappPhone)
  );
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setPhoneInput(formatBrazilPhoneDisplay(config.whatsappPhone));
  }, [config.id, config.whatsappPhone]);

  function notifySaved() {
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1400);
  }

  function updateField<K extends keyof FunnelConfig>(key: K, value: FunnelConfig[K]) {
    onChange({ ...config, [key]: value });
    notifySaved();
  }

  function handlePhoneBlur() {
    const clean = sanitizeBrazilPhone(phoneInput);
    if (clean) {
      updateField('whatsappPhone', clean);
      setPhoneInput(formatBrazilPhoneDisplay(clean));
    }
  }

  function handlePresetSwitch(niche: NicheId) {
    onSelectNiche(niche);
  }

  function updateQuestion(qIndex: number, updater: (q: FunnelQuestion) => FunnelQuestion) {
    const next = config.questions.map((q, idx) => (idx === qIndex ? updater(q) : q));
    updateField('questions', next);
  }

  function moveQuestion(qIndex: number, direction: -1 | 1) {
    const target = qIndex + direction;
    if (target < 0 || target >= config.questions.length) return;
    const copy = [...config.questions];
    [copy[qIndex], copy[target]] = [copy[target], copy[qIndex]];
    updateField('questions', copy);
  }

  function removeQuestion(qIndex: number) {
    updateField(
      'questions',
      config.questions.filter((_, idx) => idx !== qIndex)
    );
  }

  function addQuestion() {
    const newQ: FunnelQuestion = {
      id: `q-${Date.now()}`,
      text: '{nome}, informe uma nova pergunta para continuar.',
      enabled: true,
      options: [
        { id: `opt-${Date.now()}-1`, label: 'Sim, atender critério', allow: true, reason: '' },
        {
          id: `opt-${Date.now()}-2`,
          label: 'Não atende critério',
          allow: false,
          reason: 'Resposta fora dos critérios definidos para este atendimento.',
        },
      ],
    };
    updateField('questions', [...config.questions, newQ]);
  }

  function addOption(qIndex: number) {
    updateQuestion(qIndex, (q) => ({
      ...q,
      options: [
        ...q.options,
        {
          id: `opt-${Date.now()}`,
          label: 'Nova opção',
          allow: true,
          reason: '',
        },
      ],
    }));
  }

  function updateOption(
    qIndex: number,
    optIndex: number,
    patch: Partial<QuestionOption>
  ) {
    updateQuestion(qIndex, (q) => ({
      ...q,
      options: q.options.map((opt, idx) => (idx === optIndex ? { ...opt, ...patch } : opt)),
    }));
  }

  function removeOption(qIndex: number, optIndex: number) {
    updateQuestion(qIndex, (q) => ({
      ...q,
      options: q.options.filter((_, idx) => idx !== optIndex),
    }));
  }

  function toggleAllowedState(qIndex: number, stateCode: string) {
    const question = config.questions[qIndex];
    if (!question) return;
    const currentAllowed = BRAZILIAN_STATES.filter((st) =>
      question.options.some((opt) => opt.label === st.name && opt.allow)
    ).map((st) => st.code);
    const nextAllowed = currentAllowed.includes(stateCode)
      ? currentAllowed.filter((code) => code !== stateCode)
      : [...currentAllowed, stateCode];
    updateQuestion(qIndex, (q) => ({
      ...q,
      isStatePicker: true,
      options: buildStateOptions(nextAllowed),
    }));
  }

  const phoneValid = isValidBrazilPhone(phoneInput || config.whatsappPhone);

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 pb-16">
      <div className="flex flex-col gap-4 border-b border-line pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-ink">Editor de fluxo</h2>
          <p className="mt-1 text-sm text-ink-muted">
            Alterações são salvas automaticamente e refletidas no chat em tempo real.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {savedNotice && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-brand">
              <Check size={14} />
              Salvo
            </span>
          )}
          <button
            type="button"
            onClick={onResetPreset}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-line bg-surface px-3.5 text-xs font-medium text-ink transition-colors hover:bg-surface-subtle whitespace-nowrap"
          >
            <RotateCcw size={14} />
            Restaurar padrão
          </button>
          <button
            type="button"
            onClick={onPreviewChat}
            className="inline-flex min-h-[40px] items-center rounded-lg bg-emerald-brand px-4 text-xs font-semibold text-white transition-colors hover:bg-emerald-brand-hover whitespace-nowrap"
          >
            Testar no chat
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <span className="text-xs font-medium text-ink-muted">Modelo ativo</span>
        <div className="inline-flex items-center gap-1 rounded-xl bg-surface p-1 border border-line">
          {PRESET_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => handlePresetSwitch(tab.id)}
              className={`min-h-[36px] rounded-lg px-3.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                activeNiche === tab.id
                  ? 'bg-emerald-brand text-white'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
        <h3 className="text-sm font-semibold text-ink">Identidade e WhatsApp</h3>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-ink-muted">Nome da atendente</span>
            <input
              type="text"
              value={config.attendantName}
              onChange={(event) => updateField('attendantName', event.target.value)}
              maxLength={40}
              className="h-11 w-full rounded-xl border border-line bg-surface-subtle px-3.5 text-sm text-ink focus:border-emerald-brand focus:bg-surface focus:outline-none"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-ink-muted">
              WhatsApp de destino (com DDD)
            </span>
            <input
              type="tel"
              value={phoneInput}
              onChange={(event) => {
                setPhoneInput(event.target.value);
                const digits = sanitizeBrazilPhone(event.target.value);
                if (digits.length >= 12) updateField('whatsappPhone', digits);
              }}
              onBlur={handlePhoneBlur}
              placeholder="(11) 99999-0000"
              className={`h-11 w-full rounded-xl border bg-surface-subtle px-3.5 text-sm tabular-nums text-ink focus:bg-surface focus:outline-none ${
                phoneValid
                  ? 'border-line focus:border-emerald-brand'
                  : 'border-danger focus:border-danger'
              }`}
            />
            {!phoneValid && (
              <span className="block text-[11px] text-danger">
                Informe um número brasileiro válido com DDD.
              </span>
            )}
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-ink-muted">Título do cabeçalho</span>
            <input
              type="text"
              value={config.badgeLabel}
              onChange={(event) => updateField('badgeLabel', event.target.value)}
              maxLength={80}
              className="h-11 w-full rounded-xl border border-line bg-surface-subtle px-3.5 text-sm text-ink focus:border-emerald-brand focus:bg-surface focus:outline-none"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-ink-muted">URL da foto (opcional)</span>
            <input
              type="url"
              value={
                config.attendantPhoto === DEFAULT_ATTENDANT_PHOTO ? '' : config.attendantPhoto
              }
              onChange={(event) =>
                updateField(
                  'attendantPhoto',
                  event.target.value.trim() || DEFAULT_ATTENDANT_PHOTO
                )
              }
              placeholder="Deixe em branco para usar a foto padrão"
              className="h-11 w-full rounded-xl border border-line bg-surface-subtle px-3.5 text-sm text-ink placeholder:text-ink-muted focus:border-emerald-brand focus:bg-surface focus:outline-none"
            />
          </label>
        </div>

        <div className="mt-4 grid gap-4">
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-ink-muted">Mensagem inicial</span>
            <textarea
              rows={3}
              value={config.initialMessage}
              onChange={(event) => updateField('initialMessage', event.target.value)}
              className="w-full rounded-xl border border-line bg-surface-subtle px-3.5 py-2.5 text-sm leading-relaxed text-ink focus:border-emerald-brand focus:bg-surface focus:outline-none"
            />
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-ink-muted">
                Texto de conclusão (aceita {'{nome}'})
              </span>
              <textarea
                rows={3}
                value={config.finalMessage}
                onChange={(event) => updateField('finalMessage', event.target.value)}
                className="w-full rounded-xl border border-line bg-surface-subtle px-3.5 py-2.5 text-sm leading-relaxed text-ink focus:border-emerald-brand focus:bg-surface focus:outline-none"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-ink-muted">
                Mensagem pronta do WhatsApp (aceita {'{nome}'})
              </span>
              <textarea
                rows={3}
                value={config.whatsappMessageTemplate}
                onChange={(event) => updateField('whatsappMessageTemplate', event.target.value)}
                className="w-full rounded-xl border border-line bg-surface-subtle px-3.5 py-2.5 text-sm leading-relaxed text-ink focus:border-emerald-brand focus:bg-surface focus:outline-none"
              />
            </label>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-ink">Perguntas de pré-qualificação</h3>
            <p className="text-xs text-ink-muted">
              Use {'{nome}'} para personalizar com o nome informado pelo cliente.
            </p>
          </div>
          <button
            type="button"
            onClick={addQuestion}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-emerald-brand/30 bg-surface px-3.5 text-xs font-semibold text-emerald-brand transition-colors hover:bg-emerald-soft whitespace-nowrap"
          >
            <Plus size={14} />
            Adicionar pergunta
          </button>
        </div>

        {config.questions.map((question, qIndex) => (
          <div
            key={question.id}
            className="rounded-2xl border border-line bg-surface p-5 sm:p-6"
          >
            <div className="flex items-center justify-between gap-3 border-b border-line pb-3">
              <div className="flex items-center gap-3 text-xs font-semibold text-ink">
                <span className="tabular-nums">Pergunta {qIndex + 1}</span>
                <span aria-hidden="true" className="text-line">
                  ·
                </span>
                <label className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-ink-muted">
                  <input
                    type="checkbox"
                    checked={question.enabled}
                    onChange={(event) =>
                      updateQuestion(qIndex, (q) => ({ ...q, enabled: event.target.checked }))
                    }
                    className="h-4 w-4 rounded accent-emerald-brand"
                  />
                  <span>Ativa</span>
                </label>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => moveQuestion(qIndex, -1)}
                  disabled={qIndex === 0}
                  aria-label="Mover pergunta para cima"
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-surface-subtle hover:text-ink disabled:opacity-35"
                >
                  <ArrowUp size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => moveQuestion(qIndex, 1)}
                  disabled={qIndex === config.questions.length - 1}
                  aria-label="Mover pergunta para baixo"
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-surface-subtle hover:text-ink disabled:opacity-35"
                >
                  <ArrowDown size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => removeQuestion(qIndex)}
                  aria-label="Excluir pergunta"
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-danger-soft hover:text-danger"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>

            <label className="mt-4 block space-y-1.5">
              <span className="text-xs font-medium text-ink-muted">Texto da pergunta</span>
              <textarea
                rows={2}
                value={question.text}
                onChange={(event) =>
                  updateQuestion(qIndex, (q) => ({ ...q, text: event.target.value }))
                }
                className="w-full rounded-xl border border-line bg-surface-subtle px-3.5 py-2.5 text-sm text-ink focus:border-emerald-brand focus:bg-surface focus:outline-none"
              />
            </label>

            {question.isStatePicker ? (
              <div className="mt-4">
                <p className="mb-2 text-xs font-medium text-ink-muted">
                  Seletor de estados do Brasil — marque os estados aceitos:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {BRAZILIAN_STATES.map((st) => {
                    const isAllowed = question.options.some(
                      (opt) => opt.label === st.name && opt.allow
                    );
                    return (
                      <button
                        key={st.code}
                        type="button"
                        onClick={() => toggleAllowedState(qIndex, st.code)}
                        className={`min-h-[34px] min-w-[44px] rounded-lg px-2.5 text-xs font-semibold transition-colors ${
                          isAllowed
                            ? 'bg-emerald-brand text-white'
                            : 'border border-line bg-surface-subtle text-ink-muted hover:text-ink'
                        }`}
                      >
                        {st.code}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="mt-4 space-y-2.5">
                <span className="block text-xs font-medium text-ink-muted">Opções de resposta</span>
                {question.options.map((option, optIndex) => (
                  <div
                    key={option.id}
                    className="space-y-2 border-b border-line pb-3 last:border-b-0 last:pb-0"
                  >
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                      <input
                        type="text"
                        value={option.label}
                        onChange={(event) =>
                          updateOption(qIndex, optIndex, { label: event.target.value })
                        }
                        className="h-10 min-w-0 flex-1 rounded-lg border border-line bg-surface-subtle px-3 text-sm text-ink focus:border-emerald-brand focus:bg-surface focus:outline-none"
                      />
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            updateOption(qIndex, optIndex, { allow: !option.allow })
                          }
                          className={`min-h-[40px] rounded-lg px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                            option.allow
                              ? 'bg-emerald-soft text-emerald-brand hover:bg-emerald-brand hover:text-white'
                              : 'bg-danger-soft text-danger hover:bg-danger hover:text-white'
                          }`}
                        >
                          {option.allow ? 'Aprova' : 'Desqualifica'}
                        </button>
                        <button
                          type="button"
                          onClick={() => removeOption(qIndex, optIndex)}
                          disabled={question.options.length <= 1}
                          aria-label="Remover opção"
                          className="flex h-10 w-10 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-danger-soft hover:text-danger disabled:opacity-35"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                    {!option.allow && (
                      <input
                        type="text"
                        value={option.reason}
                        onChange={(event) =>
                          updateOption(qIndex, optIndex, { reason: event.target.value })
                        }
                        placeholder="Mensagem exibida ao desqualificar"
                        className="h-9 w-full rounded-lg border border-line bg-surface px-3 text-xs text-ink placeholder:text-ink-muted focus:border-emerald-brand focus:outline-none"
                      />
                    )}
                  </div>
                ))}

                <button
                  type="button"
                  onClick={() => addOption(qIndex)}
                  className="mt-1 inline-flex min-h-[38px] items-center gap-1.5 text-xs font-semibold text-emerald-brand hover:underline"
                >
                  <Plus size={14} />
                  Adicionar opção
                </button>
              </div>
            )}
          </div>
        ))}
      </section>
    </div>
  );
}
