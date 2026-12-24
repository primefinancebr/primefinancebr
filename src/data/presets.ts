import type { BrazilianState, FunnelConfig, NicheId, QuestionOption } from '../types/funnel';

export const DEFAULT_ATTENDANT_PHOTO = '/src/assets/images/attendant_avatar_1797980757152.jpg';

export const BRAZILIAN_STATES: BrazilianState[] = [
  { code: 'AC', name: 'Acre' },
  { code: 'AL', name: 'Alagoas' },
  { code: 'AP', name: 'Amapá' },
  { code: 'AM', name: 'Amazonas' },
  { code: 'BA', name: 'Bahia' },
  { code: 'CE', name: 'Ceará' },
  { code: 'DF', name: 'Distrito Federal' },
  { code: 'ES', name: 'Espírito Santo' },
  { code: 'GO', name: 'Goiás' },
  { code: 'MA', name: 'Maranhão' },
  { code: 'MT', name: 'Mato Grosso' },
  { code: 'MS', name: 'Mato Grosso do Sul' },
  { code: 'MG', name: 'Minas Gerais' },
  { code: 'PA', name: 'Pará' },
  { code: 'PB', name: 'Paraíba' },
  { code: 'PR', name: 'Paraná' },
  { code: 'PE', name: 'Pernambuco' },
  { code: 'PI', name: 'Piauí' },
  { code: 'RJ', name: 'Rio de Janeiro' },
  { code: 'RN', name: 'Rio Grande do Norte' },
  { code: 'RS', name: 'Rio Grande do Sul' },
  { code: 'RO', name: 'Rondônia' },
  { code: 'RR', name: 'Roraima' },
  { code: 'SC', name: 'Santa Catarina' },
  { code: 'SP', name: 'São Paulo' },
  { code: 'SE', name: 'Sergipe' },
  { code: 'TO', name: 'Tocantins' },
];

export function buildStateOptions(allowedCodes: string[]): QuestionOption[] {
  return BRAZILIAN_STATES.map((state) => {
    const allowed = allowedCodes.includes(state.code);
    return {
      id: `uf-${state.code.toLowerCase()}`,
      label: state.name,
      allow: allowed,
      reason: allowed
        ? ''
        : `Localização fora da região atendida: ${state.name} (${state.code}).`,
    };
  });
}

export const INITIAL_PRESETS: Record<NicheId, FunnelConfig> = {
  commerce: {
    id: 'commerce',
    name: 'Comerciantes',
    badgeLabel: 'Pré-qualificação para comerciantes',
    attendantName: 'Alice',
    attendantPhoto: DEFAULT_ATTENDANT_PHOTO,
    availabilityLabel: 'Atendimento disponível',
    whatsappPhone: '5511999990000',
    initialMessage:
      'Olá! Sou a Alice, da equipe de atendimento. Vou fazer uma pré-qualificação rápida com você antes de liberar o contato no WhatsApp.\n\nPara começar, qual é o seu nome?',
    greetingReplyTemplate: 'Prazer, {nome}!',
    finalCardTitle: 'Tudo certo, {nome}!',
    finalMessage:
      'Suas informações foram confirmadas. Clique abaixo para iniciar seu atendimento diretamente no WhatsApp.',
    whatsappMessageTemplate:
      'Olá! Meu nome é {nome}. Concluí a pré-qualificação para comerciantes e gostaria de continuar meu atendimento.',
    disclaimerText:
      'A pré-qualificação libera somente o atendimento. Não representa aprovação de crédito ou contratação.',
    disqualificationFooter:
      'No momento, nosso atendimento é exclusivo para proprietários de estabelecimentos comerciais físicos e em funcionamento nas regiões atendidas.',
    questions: [
      {
        id: 'region',
        text: '{nome}, onde fica localizado o seu estabelecimento comercial?',
        enabled: true,
        options: [
          {
            id: 'reg-sp-capital',
            label: 'São Paulo capital',
            allow: true,
            reason: '',
          },
          {
            id: 'reg-metro',
            label: 'Grande São Paulo',
            allow: true,
            reason: '',
          },
          {
            id: 'reg-interior',
            label: 'Interior de São Paulo',
            allow: false,
            reason: 'O seu estabelecimento está fora da região atendida neste fluxo.',
          },
          {
            id: 'reg-outro',
            label: 'Outro estado',
            allow: false,
            reason: 'No momento não atendemos estabelecimentos fora da área de cobertura.',
          },
        ],
      },
      {
        id: 'physical',
        text: 'Você possui um estabelecimento comercial físico (loja, salão, restaurante, oficina, mercado, etc.)?',
        enabled: true,
        options: [
          {
            id: 'phys-yes',
            label: 'Sim, possuo comércio físico',
            allow: true,
            reason: '',
          },
          {
            id: 'phys-no',
            label: 'Não possuo comércio físico',
            allow: false,
            reason: 'Neste fluxo, é necessário possuir um estabelecimento comercial físico.',
          },
        ],
      },
      {
        id: 'active',
        text: 'O estabelecimento está aberto e em funcionamento atualmente?',
        enabled: true,
        options: [
          {
            id: 'act-yes',
            label: 'Sim, está funcionando',
            allow: true,
            reason: '',
          },
          {
            id: 'act-no',
            label: 'Ainda não abri / está parado',
            allow: false,
            reason: 'Neste fluxo, o estabelecimento precisa estar aberto e funcionando.',
          },
        ],
      },
      {
        id: 'owner',
        text: 'Você é proprietário ou sócio e consegue comprovar o vínculo com o estabelecimento?',
        enabled: true,
        options: [
          {
            id: 'own-yes',
            label: 'Sim, consigo comprovar',
            allow: true,
            reason: '',
          },
          {
            id: 'own-no',
            label: 'Não consigo comprovar',
            allow: false,
            reason: 'Neste fluxo, é necessário poder comprovar que você é proprietário ou sócio do estabelecimento.',
          },
        ],
      },
    ],
  },
  uber: {
    id: 'uber',
    name: 'Motoristas de aplicativo',
    badgeLabel: 'Pré-qualificação para motoristas de aplicativo',
    attendantName: 'Alice',
    attendantPhoto: DEFAULT_ATTENDANT_PHOTO,
    availabilityLabel: 'Atendimento disponível',
    whatsappPhone: '5511999990000',
    initialMessage:
      'Olá! Sou a Alice, da equipe de atendimento. Vou fazer algumas perguntas rápidas para confirmar seu perfil e liberar seu contato no WhatsApp.\n\nPara começar, qual é o seu nome?',
    greetingReplyTemplate: 'Prazer, {nome}!',
    finalCardTitle: 'Tudo certo, {nome}!',
    finalMessage:
      'Recebemos suas respostas com sucesso. Clique no botão abaixo para falar com nossa equipe pelo WhatsApp.',
    whatsappMessageTemplate:
      'Olá! Meu nome é {nome}. Fiz a pré-qualificação pelo site, sou motorista de aplicativo, estou trabalhando atualmente e consigo comprovar minha atividade. Gostaria de continuar meu atendimento.',
    disclaimerText:
      'A pré-qualificação libera somente o atendimento. Não representa aprovação de crédito ou contratação.',
    disqualificationFooter:
      'No momento, nosso atendimento é exclusivo para motoristas de aplicativo que estejam trabalhando atualmente na região atendida.',
    questions: [
      {
        id: 'driver',
        text: '{nome}, você está trabalhando atualmente como motorista de aplicativo?',
        enabled: true,
        options: [
          {
            id: 'drv-yes',
            label: 'Sim, estou ativo no aplicativo',
            allow: true,
            reason: '',
          },
          {
            id: 'drv-no',
            label: 'Não estou trabalhando no momento',
            allow: false,
            reason: 'No momento, nosso atendimento é exclusivo para motoristas de aplicativo em atividade.',
          },
        ],
      },
      {
        id: 'state',
        text: 'Em qual estado você atua com mais frequência?',
        enabled: true,
        isStatePicker: true,
        options: buildStateOptions(['SP', 'RJ', 'MG', 'PR', 'SC']),
      },
      {
        id: 'proof',
        text: 'Você consegue comprovar sua atividade no aplicativo (prints ou histórico de corridas)?',
        enabled: true,
        options: [
          {
            id: 'prf-yes',
            label: 'Sim, consigo comprovar',
            allow: true,
            reason: '',
          },
          {
            id: 'prf-no',
            label: 'Não consigo comprovar agora',
            allow: false,
            reason: 'Para dar continuidade, é necessário conseguir comprovar sua atividade no aplicativo.',
          },
        ],
      },
    ],
  },
  custom: {
    id: 'custom',
    name: 'Personalizado',
    badgeLabel: 'Pré-qualificação de atendimento',
    attendantName: 'Alice',
    attendantPhoto: DEFAULT_ATTENDANT_PHOTO,
    availabilityLabel: 'Atendimento disponível',
    whatsappPhone: '5511999990000',
    initialMessage:
      'Olá! Sou a Alice. Antes de te direcionar ao WhatsApp, vou fazer 2 perguntas rápidas para agilizar seu atendimento.\n\nQual é o seu nome?',
    greetingReplyTemplate: 'Prazer, {nome}!',
    finalCardTitle: 'Tudo certo, {nome}!',
    finalMessage:
      'Seu perfil foi pré-qualificado. Clique abaixo para abrir o WhatsApp com sua mensagem pronta.',
    whatsappMessageTemplate:
      'Olá! Meu nome é {nome}. Concluí a pré-qualificação e gostaria de continuar meu atendimento.',
    disclaimerText:
      'As informações enviadas aqui servem apenas para agilizar seu atendimento inicial.',
    disqualificationFooter:
      'Agradecemos seu contato. Assim que abrirmos atendimento para o seu perfil, teremos prazer em ajudar.',
    questions: [
      {
        id: 'goal',
        text: '{nome}, qual é o objetivo principal do seu contato hoje?',
        enabled: true,
        options: [
          {
            id: 'goal-buy',
            label: 'Quero conhecer os planos / valores',
            allow: true,
            reason: '',
          },
          {
            id: 'goal-info',
            label: 'Quero falar com um especialista',
            allow: true,
            reason: '',
          },
          {
            id: 'goal-other',
            label: 'Apenas pesquisando sem interesse agora',
            allow: false,
            reason: 'Quando você quiser avançar, estaremos disponíveis para atender.',
          },
        ],
      },
      {
        id: 'timing',
        text: 'Para quando você pretende iniciar?',
        enabled: true,
        options: [
          {
            id: 'time-now',
            label: 'Ainda esta semana',
            allow: true,
            reason: '',
          },
          {
            id: 'time-month',
            label: 'Nos próximos 30 dias',
            allow: true,
            reason: '',
          },
        ],
      },
    ],
  },
};

export function normalizeSearch(value: string): string {
  return value
    .normalize('NFD')
    .replaceAll(/[\u0300-\u036f]/gu, '')
    .toLowerCase();
}

export function sanitizeBrazilPhone(raw: string): string {
  const digits = raw.replaceAll(/\D/gu, '');
  if (!digits) return '';
  if (digits.startsWith('55') && digits.length >= 12) return digits.slice(0, 13);
  return `55${digits}`.slice(0, 13);
}

export function isValidBrazilPhone(raw: string): boolean {
  const clean = sanitizeBrazilPhone(raw);
  return /^55[1-9][0-9]{9,10}$/u.test(clean);
}

export function formatBrazilPhoneDisplay(raw: string): string {
  const clean = sanitizeBrazilPhone(raw);
  const local = clean.startsWith('55') ? clean.slice(2) : clean;
  if (local.length === 11) {
    return `(${local.slice(0, 2)}) ${local.slice(2, 7)}-${local.slice(7)}`;
  }
  if (local.length === 10) {
    return `(${local.slice(0, 2)}) ${local.slice(2, 6)}-${local.slice(6)}`;
  }
  return raw;
}

export function interpolateName(template: string, name: string): string {
  return template.replaceAll('{nome}', name.trim() || 'visitante');
}

export function buildWhatsAppUrl(config: FunnelConfig, leadName: string): string {
  const phone = sanitizeBrazilPhone(config.whatsappPhone) || '5511999990000';
  const text = interpolateName(config.whatsappMessageTemplate, leadName);
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}

export function formatTimeShort(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDateTimeShort(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatPercent(part: number, total: number): string {
  if (total === 0) return '—';
  return `${((part / total) * 100).toLocaleString('pt-BR', {
    maximumFractionDigits: 1,
  })}%`;
}
