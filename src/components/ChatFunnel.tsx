import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  LockKeyhole,
  MessageCircle,
  RotateCcw,
} from 'lucide-react';
import {
  BRAZILIAN_STATES,
  buildWhatsAppUrl,
  formatTimeShort,
  interpolateName,
} from '../data/presets';
import type {
  AnswerEntry,
  FunnelConfig,
  QuestionOption,
  SessionStatus,
} from '../types/funnel';
import { StatePickerModal } from './StatePickerModal';

export interface ChatSnapshot {
  status: SessionStatus;
  step: number;
  totalSteps: number;
  name: string;
}

interface ChatFunnelProps {
  config: FunnelConfig;
  resetToken: number;
  onVisit: () => void;
  onLeadUpdate: (payload: {
    id: string;
    funnelId: FunnelConfig['id'];
    funnelName: string;
    name: string;
    status: SessionStatus;
    reason: string;
    stepReached: number;
    totalSteps: number;
    answers: AnswerEntry[];
    clickedAt?: string | null;
  }) => void;
  onOpenPrivacy: () => void;
  onSnapshot?: (snapshot: ChatSnapshot) => void;
  onRestart: () => void;
  embedded?: boolean;
}

function makeSessionId(): string {
  return `lead-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function isFullStateQuestion(options: QuestionOption[], explicit?: boolean): boolean {
  if (explicit) return true;
  if (options.length !== BRAZILIAN_STATES.length) return false;
  return options.every((option) =>
    BRAZILIAN_STATES.some((state) => state.name === option.label)
  );
}

export function ChatFunnel({
  config,
  resetToken,
  onVisit,
  onLeadUpdate,
  onOpenPrivacy,
  onSnapshot,
  onRestart,
  embedded = false,
}: ChatFunnelProps) {
  const activeQuestions = useMemo(
    () => config.questions.filter((q) => q.enabled && q.options.length > 0),
    [config.questions]
  );

  const [sessionId, setSessionId] = useState<string>(() => makeSessionId());
  const [status, setStatus] = useState<SessionStatus>('visited');
  const [step, setStep] = useState<number>(0);
  const [nameInput, setNameInput] = useState<string>('');
  const [leadName, setLeadName] = useState<string>('');
  const [answers, setAnswers] = useState<AnswerEntry[]>([]);
  const [disqualifyReason, setDisqualifyReason] = useState<string>('');
  const [pendingReply, setPendingReply] = useState<string>('');
  const [isTyping, setIsTyping] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [avatarFailed, setAvatarFailed] = useState<boolean>(false);
  const [stateModalOpen, setStateModalOpen] = useState<boolean>(false);
  const [startedAtIso, setStartedAtIso] = useState<string>(() => new Date().toISOString());

  const bottomRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<number | null>(null);
  const hasInteractedRef = useRef<boolean>(false);

  const initialVisitRef = useRef(onVisit);
  initialVisitRef.current = onVisit;

  useEffect(() => {
    setAvatarFailed(false);
  }, [config.attendantPhoto]);

  useEffect(() => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setSessionId(makeSessionId());
    setStatus('visited');
    setStep(0);
    setNameInput('');
    setLeadName('');
    setAnswers([]);
    setDisqualifyReason('');
    setPendingReply('');
    setIsTyping(false);
    setErrorMsg('');
    setStateModalOpen(false);
    setStartedAtIso(new Date().toISOString());
    hasInteractedRef.current = false;
    initialVisitRef.current();
  }, [config.id, resetToken]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  useEffect(() => {
    onSnapshot?.({
      status,
      step,
      totalSteps: activeQuestions.length,
      name: leadName,
    });
  }, [status, step, activeQuestions.length, leadName, onSnapshot]);

  useEffect(() => {
    if (!hasInteractedRef.current) return;
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [status, step, isTyping, pendingReply, answers.length]);

  const currentQuestion = activeQuestions[step];
  const progressPercent =
    activeQuestions.length === 0
      ? 100
      : Math.min(100, (Math.min(step, activeQuestions.length) / activeQuestions.length) * 100);
  const isQualified = status === 'qualified' || status === 'clicked';
  const whatsappUrl = buildWhatsAppUrl(config, leadName);

  function handleNameSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (isTyping || status !== 'visited') return;
    const trimmed = nameInput.trim();
    if (trimmed.length < 2) {
      setErrorMsg('Informe seu nome para continuar.');
      return;
    }

    hasInteractedRef.current = true;
    setErrorMsg('');
    setPendingReply(trimmed);
    setIsTyping(true);

    timerRef.current = window.setTimeout(() => {
      setLeadName(trimmed);
      setPendingReply('');
      setIsTyping(false);

      const nextStatus: SessionStatus = activeQuestions.length === 0 ? 'qualified' : 'answering';
      setStatus(nextStatus);
      onLeadUpdate({
        id: sessionId,
        funnelId: config.id,
        funnelName: config.name,
        name: trimmed,
        status: nextStatus,
        reason: '',
        stepReached: 0,
        totalSteps: activeQuestions.length,
        answers: [],
      });
    }, 360);
  }

  function handlePickOption(option: QuestionOption) {
    if (isTyping || status !== 'answering' || !currentQuestion) return;

    hasInteractedRef.current = true;
    setErrorMsg('');
    setPendingReply(option.label);
    setIsTyping(true);

    const entry: AnswerEntry = {
      step,
      questionId: currentQuestion.id,
      questionText: interpolateName(currentQuestion.text, leadName),
      label: option.label,
      timestamp: new Date().toISOString(),
    };
    const nextAnswers = [...answers, entry];

    timerRef.current = window.setTimeout(() => {
      setAnswers(nextAnswers);
      setPendingReply('');
      setIsTyping(false);

      if (!option.allow) {
        const reason = option.reason || 'Perfil fora dos critérios deste atendimento.';
        setStatus('disqualified');
        setDisqualifyReason(reason);
        setStep(step + 1);
        onLeadUpdate({
          id: sessionId,
          funnelId: config.id,
          funnelName: config.name,
          name: leadName,
          status: 'disqualified',
          reason,
          stepReached: step + 1,
          totalSteps: activeQuestions.length,
          answers: nextAnswers,
        });
        return;
      }

      const nextStep = step + 1;
      if (nextStep >= activeQuestions.length) {
        setStep(nextStep);
        setStatus('qualified');
        onLeadUpdate({
          id: sessionId,
          funnelId: config.id,
          funnelName: config.name,
          name: leadName,
          status: 'qualified',
          reason: '',
          stepReached: nextStep,
          totalSteps: activeQuestions.length,
          answers: nextAnswers,
        });
      } else {
        setStep(nextStep);
        onLeadUpdate({
          id: sessionId,
          funnelId: config.id,
          funnelName: config.name,
          name: leadName,
          status: 'answering',
          reason: '',
          stepReached: nextStep,
          totalSteps: activeQuestions.length,
          answers: nextAnswers,
        });
      }
    }, 380);
  }

  function handleWhatsAppClick() {
    const clickedAt = new Date().toISOString();
    setStatus('clicked');
    onLeadUpdate({
      id: sessionId,
      funnelId: config.id,
      funnelName: config.name,
      name: leadName,
      status: 'clicked',
      reason: '',
      stepReached: activeQuestions.length,
      totalSteps: activeQuestions.length,
      answers,
      clickedAt,
    });
  }

  const spOption = currentQuestion?.options.find((opt) => opt.label === 'São Paulo');
  const showStatePicker =
    currentQuestion && isFullStateQuestion(currentQuestion.options, currentQuestion.isStatePicker);

  const initials = config.attendantName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <div
      className={`mx-auto flex w-full max-w-[560px] flex-col border-line bg-chat-bg ${
        embedded
          ? 'min-h-[calc(100dvh-64px)] sm:min-h-[680px] sm:overflow-hidden sm:rounded-2xl sm:border sm:shadow-[var(--shadow-bubble)]'
          : 'min-h-[100dvh] border-x'
      }`}
    >
      <header className="sticky top-0 z-20 border-b border-line bg-surface px-5 pt-4 pb-3">
        <div className="flex items-center gap-3">
          {!avatarFailed && config.attendantPhoto ? (
            <img
              src={config.attendantPhoto}
              alt={`Foto ilustrativa de ${config.attendantName}`}
              referrerPolicy="no-referrer"
              onError={() => setAvatarFailed(true)}
              className="h-11 w-11 shrink-0 rounded-full border border-line object-cover object-top"
            />
          ) : (
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald-soft text-sm font-semibold text-emerald-brand">
              {initials || 'AT'}
            </div>
          )}

          <div className="min-w-0 flex-1">
            <h1 className="truncate text-sm font-semibold text-ink">
              {config.attendantName} · Atendimento
            </h1>
            <p className="mt-0.5 text-[11px] font-medium text-emerald-brand">
              {config.availabilityLabel}
            </p>
          </div>

          <span className="shrink-0 text-right text-[10px] leading-snug text-ink-muted">
            Atendimento
            <br />
            automático
          </span>
        </div>

        <div className="mt-4 flex items-center justify-between gap-3 text-[11px] font-medium text-ink-muted">
          <span className="truncate">{config.badgeLabel}</span>
          <span className="shrink-0 tabular-nums">
            {Math.min(step, activeQuestions.length)} / {activeQuestions.length}
          </span>
        </div>

        <div
          className="mt-2 h-1 w-full overflow-hidden rounded-full bg-canvas"
          role="progressbar"
          aria-valuenow={Math.round(progressPercent)}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Progresso da pré-qualificação"
        >
          <span
            className="block h-full bg-emerald-brand transition-[width] duration-300 ease-out"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </header>

      <main
        className={`flex flex-1 flex-col gap-3 px-4 pt-5 ${
          status === 'visited' ? 'pb-28' : 'pb-10'
        }`}
      >
        <p className="mb-1 text-center text-[11px] font-medium text-ink-muted">Hoje</p>

        <div className="bubble-enter w-fit max-w-[92%] rounded-tr-xl rounded-br-xl rounded-bl-xl bg-surface px-4 pt-3 pb-2 text-[14px] leading-relaxed whitespace-pre-line text-ink shadow-[var(--shadow-bubble)]">
          {config.initialMessage
            .replaceAll('Alice', config.attendantName)
            .replaceAll('Ana', config.attendantName)}
          <span className="mt-1 block text-right text-[10px] tabular-nums text-ink-muted">
            {formatTimeShort(startedAtIso)}
          </span>
        </div>

        {leadName && (
          <>
            <div className="bubble-enter w-fit max-w-[85%] self-end rounded-tl-xl rounded-br-xl rounded-bl-xl bg-chat-reply px-4 pt-2.5 pb-2 text-[14px] leading-relaxed text-ink shadow-[var(--shadow-bubble)]">
              <span>{leadName}</span>
              <span className="mt-1 flex items-center justify-end gap-1 text-[10px] text-emerald-brand">
                <CheckCircle2 size={12} />
              </span>
            </div>
            <div className="bubble-enter w-fit max-w-[92%] rounded-tr-xl rounded-br-xl rounded-bl-xl bg-surface px-4 py-3 text-[14px] leading-relaxed text-ink shadow-[var(--shadow-bubble)]">
              {interpolateName(config.greetingReplyTemplate, leadName)}
            </div>
          </>
        )}

        {answers.map((entry, idx) => (
          <div key={`${entry.questionId}-${idx}`} className="contents">
            <div className="bubble-enter w-fit max-w-[92%] rounded-tr-xl rounded-br-xl rounded-bl-xl bg-surface px-4 py-3 text-[14px] leading-relaxed whitespace-pre-line text-ink shadow-[var(--shadow-bubble)]">
              {entry.questionText}
            </div>
            <div className="bubble-enter w-fit max-w-[85%] self-end rounded-tl-xl rounded-br-xl rounded-bl-xl bg-chat-reply px-4 pt-2.5 pb-2 text-[14px] leading-relaxed text-ink shadow-[var(--shadow-bubble)]">
              <span>{entry.label}</span>
              <span className="mt-1 flex items-center justify-end gap-1 text-[10px] tabular-nums text-emerald-brand">
                <span>{formatTimeShort(entry.timestamp)}</span>
                <CheckCircle2 size={12} />
              </span>
            </div>
          </div>
        ))}

        {status === 'answering' && currentQuestion && !isTyping && (
          <div className="bubble-enter flex flex-col gap-3">
            <div className="w-fit max-w-[92%] rounded-tr-xl rounded-br-xl rounded-bl-xl bg-surface px-4 py-3 text-[14px] leading-relaxed whitespace-pre-line text-ink shadow-[var(--shadow-bubble)]">
              {interpolateName(currentQuestion.text, leadName)}
            </div>

            {showStatePicker ? (
              <div className="grid gap-2">
                {spOption && (
                  <button
                    type="button"
                    onClick={() => handlePickOption(spOption)}
                    className="min-h-[46px] w-full rounded-xl border border-emerald-brand/30 bg-surface px-4 py-2.5 text-left text-[13px] font-semibold text-emerald-brand transition-colors hover:border-emerald-brand hover:bg-emerald-soft"
                  >
                    São Paulo (SP)
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setStateModalOpen(true)}
                  className="min-h-[46px] w-full rounded-xl border border-emerald-brand/30 bg-surface px-4 py-2.5 text-left text-[13px] font-semibold text-emerald-brand transition-colors hover:border-emerald-brand hover:bg-emerald-soft"
                >
                  Outros estados
                </button>
              </div>
            ) : (
              <div className="grid gap-2">
                {currentQuestion.options.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => handlePickOption(option)}
                    className="min-h-[46px] w-full rounded-xl border border-emerald-brand/30 bg-surface px-4 py-2.5 text-left text-[13px] font-semibold text-emerald-brand transition-colors hover:border-emerald-brand hover:bg-emerald-soft"
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {pendingReply && (
          <div className="bubble-enter w-fit max-w-[85%] self-end rounded-tl-xl rounded-br-xl rounded-bl-xl bg-chat-reply px-4 py-2.5 text-[14px] leading-relaxed text-ink shadow-[var(--shadow-bubble)]">
            {pendingReply}
          </div>
        )}

        {isTyping && (
          <div
            className="bubble-enter flex w-fit items-center gap-1.5 rounded-tr-xl rounded-br-xl rounded-bl-xl bg-surface px-4 py-3.5 shadow-[var(--shadow-bubble)]"
            aria-label="Atendimento digitando"
          >
            <span className="typing-dot h-1.5 w-1.5 rounded-full bg-ink-muted" />
            <span className="typing-dot h-1.5 w-1.5 rounded-full bg-ink-muted" />
            <span className="typing-dot h-1.5 w-1.5 rounded-full bg-ink-muted" />
          </div>
        )}

        {isQualified && !isTyping && (
          <>
            <div className="bubble-enter w-fit max-w-[92%] rounded-tr-xl rounded-br-xl rounded-bl-xl bg-surface px-4 py-3 text-[14px] leading-relaxed text-ink shadow-[var(--shadow-bubble)]">
              Tudo certo! Estou liberando seu atendimento...
            </div>
            <section className="bubble-enter mt-1 rounded-2xl border border-line bg-surface px-5 py-7 text-center shadow-[var(--shadow-bubble)]">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-soft text-emerald-brand">
                <CheckCircle2 size={26} />
              </div>
              <h2 className="text-lg font-bold tracking-tight text-ink">
                {interpolateName(config.finalCardTitle, leadName)}
              </h2>
              <p className="mx-auto mt-2 max-w-[40ch] text-[13px] leading-relaxed text-ink-muted">
                {interpolateName(config.finalMessage, leadName)}
              </p>

              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleWhatsAppClick}
                className="mt-5 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-brand px-4 text-sm font-semibold text-white transition-colors hover:bg-emerald-brand-hover"
              >
                <MessageCircle size={18} />
                <span className="whitespace-nowrap">Continuar no WhatsApp</span>
                <ArrowRight size={16} />
              </a>

              <p className="mt-3 text-[11px] leading-relaxed text-ink-muted">
                {config.disclaimerText}
              </p>

              <button
                type="button"
                onClick={onRestart}
                className="mt-4 inline-flex min-h-[40px] items-center gap-1.5 px-3 text-xs font-medium text-ink-muted transition-colors hover:text-ink"
              >
                <RotateCcw size={13} />
                <span>Refazer pré-qualificação</span>
              </button>
            </section>
          </>
        )}

        {status === 'disqualified' && !isTyping && (
          <div className="bubble-enter flex flex-col gap-3">
            <div className="w-fit max-w-[92%] rounded-tr-xl rounded-br-xl rounded-bl-xl bg-surface px-4 py-3 text-[14px] leading-relaxed whitespace-pre-line text-ink shadow-[var(--shadow-bubble)]">
              <p>Agradecemos seu interesse, {leadName}.</p>
              <p className="mt-3">{disqualifyReason}</p>
              <p className="mt-3 text-ink-muted">{config.disqualificationFooter}</p>
            </div>
            <div>
              <button
                type="button"
                onClick={onRestart}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-line bg-surface px-4 text-xs font-semibold text-ink transition-colors hover:border-emerald-brand hover:text-emerald-brand"
              >
                <RotateCcw size={14} />
                <span>Reiniciar atendimento</span>
              </button>
            </div>
          </div>
        )}

        {errorMsg && (
          <p className="text-xs font-medium text-danger" role="alert">
            {errorMsg}
          </p>
        )}

        <div className="mt-4 flex items-center justify-center gap-1.5 text-center text-[11px] text-ink-muted">
          <LockKeyhole size={12} className="shrink-0" />
          <span>Seus dados são usados neste atendimento</span>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={onOpenPrivacy}
            className="underline underline-offset-2 transition-colors hover:text-ink"
          >
            Privacidade
          </button>
        </div>

        <div ref={bottomRef} />
      </main>

      {status === 'visited' && (
        <form
          onSubmit={handleNameSubmit}
          className={`${
            embedded ? 'sticky bottom-0' : 'fixed bottom-0 left-1/2 -translate-x-1/2'
          } z-20 flex w-full max-w-[560px] items-center gap-2.5 border-x border-t border-line bg-surface px-4 pt-3 pb-[max(14px,env(safe-area-inset-bottom))]`}
        >
          <input
            type="text"
            value={nameInput}
            onChange={(event) => {
              setNameInput(event.target.value);
              if (errorMsg) setErrorMsg('');
            }}
            placeholder="Digite seu nome"
            aria-label="Seu nome"
            autoComplete="given-name"
            maxLength={80}
            disabled={isTyping}
            className="h-11 min-w-0 flex-1 rounded-xl border border-line bg-surface-subtle px-3.5 text-sm text-ink placeholder:text-ink-muted focus:border-emerald-brand focus:bg-surface focus:outline-none disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={isTyping}
            className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-emerald-brand px-4 text-xs font-semibold text-white transition-colors hover:bg-emerald-brand-hover disabled:opacity-60 whitespace-nowrap"
          >
            <span>Continuar</span>
            <ArrowRight size={14} />
          </button>
        </form>
      )}

      {showStatePicker && currentQuestion && (
        <StatePickerModal
          open={stateModalOpen}
          options={currentQuestion.options}
          onClose={() => setStateModalOpen(false)}
          onSelect={(option) => handlePickOption(option)}
        />
      )}
    </div>
  );
}
