import { useCallback, useMemo, useState } from 'react';
import { ArrowLeft, Maximize2, RotateCcw } from 'lucide-react';
import { ChatFunnel, type ChatSnapshot } from './components/ChatFunnel';
import { FlowEditor } from './components/FlowEditor';
import { LeadsPanel } from './components/LeadsPanel';
import { PrivacyModal } from './components/PrivacyModal';
import { formatBrazilPhoneDisplay, formatPercent } from './data/presets';
import { useFunnelStore } from './hooks/useFunnelStore';
import type { AppView, NicheId } from './types/funnel';

const PRESET_LIST: { id: NicheId; label: string; desc: string }[] = [
  { id: 'commerce', label: 'Comerciantes', desc: 'Região, loja física e sócio' },
  { id: 'uber', label: 'Motoristas', desc: 'Atividade, estado e comprovação' },
  { id: 'custom', label: 'Personalizado', desc: 'Fluxo livre editável' },
];

const STAGE_LABELS: Record<ChatSnapshot['status'], string> = {
  visited: 'Aguardando nome',
  answering: 'Respondendo perguntas',
  qualified: 'Pré-qualificado',
  disqualified: 'Desqualificado',
  clicked: 'Encaminhado ao WhatsApp',
};

export default function App() {
  const {
    activeNiche,
    activeConfig,
    leads,
    visits,
    setActiveNiche,
    updateConfig,
    resetPreset,
    registerVisit,
    upsertLead,
    deleteLead,
    clearLeads,
  } = useFunnelStore();

  const [view, setView] = useState<AppView>('chat');
  const [standalone, setStandalone] = useState(false);
  const [resetToken, setResetToken] = useState(0);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [snapshot, setSnapshot] = useState<ChatSnapshot>({
    status: 'visited',
    step: 0,
    totalSteps: activeConfig.questions.filter((q) => q.enabled).length,
    name: '',
  });

  const handleRestart = useCallback(() => {
    setResetToken((prev) => prev + 1);
  }, []);

  const handleSelectNiche = useCallback(
    (niche: NicheId) => {
      setActiveNiche(niche);
      setResetToken((prev) => prev + 1);
    },
    [setActiveNiche]
  );

  const stats = useMemo(() => {
    const started = leads.length;
    const qualified = leads.filter(
      (item) => item.status === 'qualified' || item.status === 'clicked'
    ).length;
    const clicked = leads.filter((item) => item.status === 'clicked').length;
    return {
      visits: Math.max(visits, started),
      started,
      qualified,
      clicked,
    };
  }, [leads, visits]);

  if (standalone) {
    return (
      <div className="relative min-h-[100dvh] bg-canvas">
        <button
          type="button"
          onClick={() => setStandalone(false)}
          className="fixed top-4 left-4 z-30 inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-line bg-surface px-3 text-xs font-semibold text-ink shadow-[var(--shadow-bubble)] transition-colors hover:border-emerald-brand hover:text-emerald-brand"
        >
          <ArrowLeft size={14} />
          <span className="hidden sm:inline">Voltar ao painel</span>
        </button>

        <ChatFunnel
          config={activeConfig}
          resetToken={resetToken}
          onVisit={registerVisit}
          onLeadUpdate={upsertLead}
          onOpenPrivacy={() => setPrivacyOpen(true)}
          onSnapshot={setSnapshot}
          onRestart={handleRestart}
        />

        <PrivacyModal open={privacyOpen} onClose={() => setPrivacyOpen(false)} />
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] bg-canvas text-ink">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:gap-8 sm:px-6">
          <button
            type="button"
            onClick={() => setView('chat')}
            className="text-base font-bold tracking-tight text-ink whitespace-nowrap shrink-0"
          >
            ConversaChat
          </button>

          <nav className="flex items-center gap-4 overflow-x-auto text-sm font-medium sm:gap-6">
            <button
              type="button"
              onClick={() => setView('chat')}
              className={`border-b-2 py-1 text-xs transition-colors whitespace-nowrap shrink-0 sm:text-sm ${
                view === 'chat'
                  ? 'border-emerald-brand font-semibold text-ink'
                  : 'border-transparent text-ink-muted hover:text-ink'
              }`}
            >
              Chat
            </button>
            <button
              type="button"
              onClick={() => setView('editor')}
              className={`border-b-2 py-1 text-xs transition-colors whitespace-nowrap shrink-0 sm:text-sm ${
                view === 'editor'
                  ? 'border-emerald-brand font-semibold text-ink'
                  : 'border-transparent text-ink-muted hover:text-ink'
              }`}
            >
              Configurar
            </button>
            <button
              type="button"
              onClick={() => setView('leads')}
              className={`border-b-2 py-1 text-xs transition-colors whitespace-nowrap shrink-0 sm:text-sm ${
                view === 'leads'
                  ? 'border-emerald-brand font-semibold text-ink'
                  : 'border-transparent text-ink-muted hover:text-ink'
              }`}
            >
              Atendimentos
            </button>
            <button
              type="button"
              onClick={() => setStandalone(true)}
              className="hidden border-b-2 border-transparent py-1 text-sm text-ink-muted transition-colors hover:text-ink whitespace-nowrap shrink-0 sm:inline-block"
            >
              Link puro
            </button>
          </nav>

          <button
            type="button"
            onClick={() => {
              if (view === 'chat') {
                handleRestart();
              } else {
                setView('chat');
              }
            }}
            className="inline-flex min-h-[38px] shrink-0 items-center justify-center gap-1.5 rounded-lg bg-emerald-brand px-3.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-brand-hover whitespace-nowrap"
          >
            {view === 'chat' ? (
              <>
                <RotateCcw size={13} />
                <span className="hidden sm:inline">Reiniciar teste</span>
                <span className="sm:hidden">Reiniciar</span>
              </>
            ) : (
              <span>Testar chat</span>
            )}
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-0 py-0 sm:px-6 sm:py-8">
        {view === 'chat' && (
          <div className="grid items-start gap-8 lg:grid-cols-[340px_1fr]">
            <aside className="hidden space-y-6 lg:block">
              <div className="rounded-2xl border border-line bg-surface p-5">
                <h2 className="text-sm font-semibold text-ink">Modelo de pré-qualificação</h2>
                <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                  Alterne entre os fluxos prontos ou personalize cada pergunta na aba Configurar.
                </p>

                <div className="mt-4 divide-y divide-line border-y border-line">
                  {PRESET_LIST.map((preset) => {
                    const active = activeNiche === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => handleSelectNiche(preset.id)}
                        className="flex w-full items-center justify-between gap-3 py-3 text-left transition-colors hover:opacity-85"
                      >
                        <div>
                          <p
                            className={`text-sm font-semibold ${
                              active ? 'text-emerald-brand' : 'text-ink'
                            }`}
                          >
                            {preset.label}
                          </p>
                          <p className="text-xs text-ink-muted">{preset.desc}</p>
                        </div>
                        <span
                          className={`text-xs font-semibold ${
                            active ? 'text-emerald-brand' : 'text-ink-muted'
                          }`}
                        >
                          {active ? 'Ativo' : 'Usar'}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-4 flex items-center justify-between gap-2 text-xs">
                  <span className="text-ink-muted">Etapa atual</span>
                  <span className="font-semibold text-ink">{STAGE_LABELS[snapshot.status]}</span>
                </div>

                <div className="mt-2 flex items-center justify-between gap-2 text-xs">
                  <span className="text-ink-muted">WhatsApp destino</span>
                  <span className="font-semibold tabular-nums text-ink">
                    {formatBrazilPhoneDisplay(activeConfig.whatsappPhone)}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setStandalone(true)}
                  className="mt-5 flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-line bg-surface-subtle px-4 text-xs font-semibold text-ink transition-colors hover:border-emerald-brand hover:text-emerald-brand"
                >
                  <Maximize2 size={14} />
                  <span>Visualizar como link puro</span>
                </button>
              </div>

              <div className="rounded-2xl border border-line bg-surface p-5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold text-ink">Resumo local</h2>
                  <button
                    type="button"
                    onClick={() => setView('leads')}
                    className="text-xs font-semibold text-emerald-brand hover:underline"
                  >
                    Ver todos
                  </button>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-ink-muted">Visitantes</p>
                    <p className="mt-1 text-2xl font-bold tabular-nums text-ink">{stats.visits}</p>
                  </div>
                  <div>
                    <p className="text-xs text-ink-muted">Qualificados</p>
                    <p className="mt-1 text-2xl font-bold tabular-nums text-emerald-brand">
                      {stats.qualified}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-ink-muted">Cliques WhatsApp</p>
                    <p className="mt-1 text-2xl font-bold tabular-nums text-ink">{stats.clicked}</p>
                  </div>
                  <div>
                    <p className="text-xs text-ink-muted">Aprovação</p>
                    <p className="mt-1 text-2xl font-bold tabular-nums text-ink">
                      {formatPercent(stats.qualified, stats.started)}
                    </p>
                  </div>
                </div>
              </div>
            </aside>

            <div className="w-full">
              <ChatFunnel
                config={activeConfig}
                resetToken={resetToken}
                onVisit={registerVisit}
                onLeadUpdate={upsertLead}
                onOpenPrivacy={() => setPrivacyOpen(true)}
                onSnapshot={setSnapshot}
                onRestart={handleRestart}
                embedded
              />
            </div>
          </div>
        )}

        {view === 'editor' && (
          <div className="px-4 py-6 sm:px-0 sm:py-0">
            <FlowEditor
              config={activeConfig}
              activeNiche={activeNiche}
              onSelectNiche={handleSelectNiche}
              onChange={(next) => updateConfig(activeNiche, next)}
              onResetPreset={() => {
                resetPreset(activeNiche);
                handleRestart();
              }}
              onPreviewChat={() => {
                handleRestart();
                setView('chat');
              }}
            />
          </div>
        )}

        {view === 'leads' && (
          <div className="px-4 py-6 sm:px-0 sm:py-0">
            <LeadsPanel
              leads={leads}
              visits={visits}
              onDeleteLead={deleteLead}
              onClearAll={clearLeads}
              onOpenChat={() => setView('chat')}
            />
          </div>
        )}
      </div>

      <PrivacyModal open={privacyOpen} onClose={() => setPrivacyOpen(false)} />
    </div>
  );
}
