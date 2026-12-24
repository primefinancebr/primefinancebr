import { Fragment, useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Download, Search, Trash2 } from 'lucide-react';
import { formatDateTimeShort, formatPercent, normalizeSearch } from '../data/presets';
import type { LeadRecord, SessionStatus } from '../types/funnel';

interface LeadsPanelProps {
  leads: LeadRecord[];
  visits: number;
  onDeleteLead: (id: string) => void;
  onClearAll: () => void;
  onOpenChat: () => void;
}

type FilterKey = 'all' | 'qualified' | 'disqualified' | 'clicked';

const STATUS_LABELS: Record<SessionStatus, string> = {
  visited: 'Visitou',
  answering: 'Respondendo',
  qualified: 'Qualificado',
  disqualified: 'Desqualificado',
  clicked: 'Clicou WhatsApp',
};

const FILTER_TABS: { key: FilterKey; label: string }[] = [
  { key: 'all', label: 'Todos' },
  { key: 'qualified', label: 'Qualificados' },
  { key: 'disqualified', label: 'Desqualificados' },
  { key: 'clicked', label: 'WhatsApp' },
];

export function LeadsPanel({
  leads,
  visits,
  onDeleteLead,
  onClearAll,
  onOpenChat,
}: LeadsPanelProps) {
  const [filter, setFilter] = useState<FilterKey>('all');
  const [query, setQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const metrics = useMemo(() => {
    const started = leads.length;
    const qualified = leads.filter(
      (item) => item.status === 'qualified' || item.status === 'clicked'
    ).length;
    const disqualified = leads.filter((item) => item.status === 'disqualified').length;
    const clicked = leads.filter((item) => item.status === 'clicked').length;
    return {
      visits: Math.max(visits, started),
      started,
      qualified,
      disqualified,
      clicked,
    };
  }, [leads, visits]);

  const filtered = useMemo(() => {
    const normalized = normalizeSearch(query.trim());
    return leads.filter((item) => {
      if (filter === 'qualified' && item.status !== 'qualified' && item.status !== 'clicked') {
        return false;
      }
      if (filter === 'disqualified' && item.status !== 'disqualified') {
        return false;
      }
      if (filter === 'clicked' && item.status !== 'clicked') {
        return false;
      }
      if (!normalized) return true;
      return (
        normalizeSearch(item.name).includes(normalized) ||
        normalizeSearch(item.funnelName).includes(normalized) ||
        normalizeSearch(item.reason).includes(normalized)
      );
    });
  }, [leads, filter, query]);

  function handleExportCsv() {
    const header = ['Nome', 'Funil', 'Status', 'Etapa', 'Motivo', 'Respostas', 'Atualizado em'];
    const rows = filtered.map((item) => [
      item.name,
      item.funnelName,
      STATUS_LABELS[item.status],
      `${item.stepReached}/${item.totalSteps}`,
      item.reason,
      item.answers.map((a) => `${a.label}`).join(' | '),
      formatDateTimeShort(item.updatedAt),
    ]);
    const csv = [header, ...rows]
      .map((cols) => cols.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(';'))
      .join('\n');
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'atendimentos-conversachat.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 pb-16">
      <div className="flex flex-col gap-4 border-b border-line pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-ink">Atendimentos registrados</h2>
          <p className="mt-1 text-sm text-ink-muted">
            Histórico local de testes e pré-qualificações realizadas neste navegador.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-line bg-surface px-3.5 text-xs font-medium text-ink transition-colors hover:bg-surface-subtle disabled:opacity-45 whitespace-nowrap"
          >
            <Download size={14} />
            Exportar CSV
          </button>

          {leads.length > 0 && !confirmClear && (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-line bg-surface px-3.5 text-xs font-medium text-danger transition-colors hover:bg-danger-soft whitespace-nowrap"
            >
              <Trash2 size={14} />
              Limpar histórico
            </button>
          )}

          {confirmClear && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onClearAll();
                  setConfirmClear(false);
                }}
                className="min-h-[40px] rounded-lg bg-danger px-3.5 text-xs font-semibold text-white transition-colors hover:opacity-90 whitespace-nowrap"
              >
                Confirmar limpeza
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="min-h-[40px] rounded-lg border border-line bg-surface px-3 text-xs font-medium text-ink whitespace-nowrap"
              >
                Cancelar
              </button>
            </div>
          )}
        </div>
      </div>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {[
          { label: 'Visitantes', value: String(metrics.visits), sub: 'Sessões abertas' },
          {
            label: 'Iniciados',
            value: String(metrics.started),
            sub: `Taxa ${formatPercent(metrics.started, metrics.visits)}`,
          },
          {
            label: 'Qualificados',
            value: String(metrics.qualified),
            sub: `Taxa ${formatPercent(metrics.qualified, metrics.started)}`,
          },
          {
            label: 'Desqualificados',
            value: String(metrics.disqualified),
            sub: `Taxa ${formatPercent(metrics.disqualified, metrics.started)}`,
          },
          {
            label: 'Cliques WhatsApp',
            value: String(metrics.clicked),
            sub: `Conv. ${formatPercent(metrics.clicked, metrics.qualified)}`,
          },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-2xl border border-line bg-surface p-4"
          >
            <p className="text-xs font-medium text-ink-muted">{item.label}</p>
            <p className="mt-1.5 text-2xl font-bold tabular-nums text-ink">{item.value}</p>
            <p className="mt-1 text-[11px] tabular-nums text-ink-muted">{item.sub}</p>
          </div>
        ))}
      </section>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex items-center gap-1 overflow-x-auto rounded-xl border border-line bg-surface p-1">
          {FILTER_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={`min-h-[36px] rounded-lg px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                filter === tab.key
                  ? 'bg-emerald-brand text-white'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search
            size={15}
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-muted"
          />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar por nome ou motivo"
            aria-label="Buscar atendimentos"
            className="h-10 w-full rounded-xl border border-line bg-surface pr-3 pl-9 text-sm text-ink placeholder:text-ink-muted focus:border-emerald-brand focus:outline-none"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-line bg-surface px-6 py-12 text-center">
          <p className="text-sm font-semibold text-ink">Nenhum atendimento encontrado</p>
          <p className="mx-auto mt-1 max-w-sm text-xs text-ink-muted">
            Conclua uma simulação no chat para acompanhar qualificação, respostas e cliques no
            WhatsApp.
          </p>
          <button
            type="button"
            onClick={onOpenChat}
            className="mt-4 inline-flex min-h-[42px] items-center rounded-xl bg-emerald-brand px-5 text-xs font-semibold text-white transition-colors hover:bg-emerald-brand-hover"
          >
            Abrir chat
          </button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-line bg-surface">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-line bg-surface-subtle text-xs font-semibold text-ink-muted">
                  <th className="px-4 py-3">Nome</th>
                  <th className="px-4 py-3">Funil</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Etapas</th>
                  <th className="px-4 py-3">Data</th>
                  <th className="px-4 py-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((lead) => {
                  const isOpen = expandedId === lead.id;
                  const statusTone =
                    lead.status === 'disqualified'
                      ? 'text-danger'
                      : lead.status === 'clicked' || lead.status === 'qualified'
                        ? 'text-emerald-brand'
                        : 'text-ink-muted';
                  return (
                    <Fragment key={lead.id}>
                      <tr className="border-b border-line last:border-b-0">
                        <td className="px-4 py-3.5 font-semibold text-ink">{lead.name}</td>
                        <td className="px-4 py-3.5 text-ink-muted">{lead.funnelName}</td>
                        <td className={`px-4 py-3.5 text-xs font-semibold ${statusTone}`}>
                          {STATUS_LABELS[lead.status]}
                        </td>
                        <td className="px-4 py-3.5 tabular-nums text-ink-muted">
                          {lead.stepReached} / {lead.totalSteps}
                        </td>
                        <td className="px-4 py-3.5 tabular-nums text-xs text-ink-muted">
                          {formatDateTimeShort(lead.updatedAt)}
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => setExpandedId(isOpen ? null : lead.id)}
                              aria-label="Ver respostas"
                              className="flex h-9 w-9 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-surface-subtle hover:text-ink"
                            >
                              {isOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteLead(lead.id)}
                              aria-label="Excluir registro"
                              className="flex h-9 w-9 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-danger-soft hover:text-danger"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                      {isOpen && (
                        <tr className="border-b border-line bg-surface-subtle/60 last:border-b-0">
                          <td colSpan={6} className="px-4 py-4">
                            <div className="space-y-2 text-xs">
                              {lead.reason && (
                                <p className="font-medium text-danger">
                                  Motivo da desqualificação: {lead.reason}
                                </p>
                              )}
                              {lead.answers.length === 0 ? (
                                <p className="text-ink-muted">Nenhuma resposta registrada ainda.</p>
                              ) : (
                                <div className="grid gap-2 sm:grid-cols-2">
                                  {lead.answers.map((ans, idx) => (
                                    <div key={`${lead.id}-${idx}`} className="space-y-0.5">
                                      <p className="text-ink-muted">{ans.questionText}</p>
                                      <p className="font-semibold text-ink">{ans.label}</p>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
