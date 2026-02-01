export type AgentStatus = 'pending' | 'running' | 'completed' | 'failed';

export interface Agent {
  id: string;
  name: string;
  description: string;
  status: AgentStatus;
  startTime?: string;
  endTime?: string;
  output?: string;
}

export interface Incident {
  id: string;
  status: 'pending' | 'analyzing' | 'fixing' | 'reviewing' | 'completed' | 'failed';
  logs: string;
  errorType?: string;
  rootCause?: string;
  agents: Agent[];
  createdAt: string;
  updatedAt: string;
}

export interface CodeFix {
  originalCode: string;
  fixedCode: string;
  filePath: string;
  language: string;
  explanation: string;
  confidence: number;
}

export interface TimelineEvent {
  timestamp: string;
  title: string;
  description: string;
  severity: 'info' | 'warning' | 'critical' | 'resolved';
}

export interface Postmortem {
  incidentId: string;
  title: string;
  summary: string;
  impact: string;
  rootCause: string;
  timeline: TimelineEvent[];
  resolution: string;
  actionItems: {
    id: string;
    title: string;
    owner: string;
    dueDate: string;
    priority: 'P0' | 'P1' | 'P2' | 'P3';
    status: 'open' | 'in-progress' | 'completed';
  }[];
  lessonsLearned: string[];
  metrics: {
    ttd: number; // Time to detect (minutes)
    ttr: number; // Time to resolve (minutes)
    affected: number; // Users affected
  };
}

export interface SubmitIncidentRequest {
  logs: string;
  context?: string;
  priority?: 'low' | 'medium' | 'high' | 'critical';
}

export interface SubmitIncidentResponse {
  incidentId: string;
  message: string;
}
