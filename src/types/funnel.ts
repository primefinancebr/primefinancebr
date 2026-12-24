export type NicheId = 'commerce' | 'uber' | 'custom';

export type SessionStatus =
  | 'visited'
  | 'answering'
  | 'qualified'
  | 'disqualified'
  | 'clicked';

export type AppView = 'chat' | 'editor' | 'leads';

export interface QuestionOption {
  id: string;
  label: string;
  allow: boolean;
  reason: string;
}

export interface FunnelQuestion {
  id: string;
  text: string;
  enabled: boolean;
  isStatePicker?: boolean;
  options: QuestionOption[];
}

export interface FunnelConfig {
  id: NicheId;
  name: string;
  badgeLabel: string;
  attendantName: string;
  attendantPhoto: string;
  availabilityLabel: string;
  whatsappPhone: string;
  initialMessage: string;
  greetingReplyTemplate: string;
  finalCardTitle: string;
  finalMessage: string;
  whatsappMessageTemplate: string;
  disclaimerText: string;
  disqualificationFooter: string;
  questions: FunnelQuestion[];
}

export interface AnswerEntry {
  step: number;
  questionId: string;
  questionText: string;
  label: string;
  timestamp: string;
}

export interface LeadRecord {
  id: string;
  funnelId: NicheId;
  funnelName: string;
  name: string;
  status: SessionStatus;
  reason: string;
  stepReached: number;
  totalSteps: number;
  answers: AnswerEntry[];
  createdAt: string;
  updatedAt: string;
  clickedAt: string | null;
}

export interface BrazilianState {
  code: string;
  name: string;
}
