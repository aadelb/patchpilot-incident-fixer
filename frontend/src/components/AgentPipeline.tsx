import {
  Search,
  Target,
  Wrench,
  CheckCircle2,
  FileText,
  Loader2,
  AlertCircle,
  Clock,
  ArrowRight,
} from 'lucide-react';
import type { Agent, AgentStatus } from '../types';

interface AgentPipelineProps {
  agents: Agent[];
  status: string;
}

const AGENT_ICONS: Record<string, typeof Search> = {
  analyzer: Search,
  detector: Target,
  fixer: Wrench,
  reviewer: CheckCircle2,
  postmortem: FileText,
};

const STATUS_COLORS: Record<AgentStatus, { bg: string; border: string; text: string; glow: string }> = {
  pending: {
    bg: 'bg-slate-800',
    border: 'border-slate-600',
    text: 'text-slate-400',
    glow: '',
  },
  running: {
    bg: 'bg-sre-900/30',
    border: 'border-sre-500',
    text: 'text-sre-300',
    glow: 'shadow-lg shadow-sre-500/20 animate-glow',
  },
  completed: {
    bg: 'bg-emerald-900/30',
    border: 'border-emerald-500',
    text: 'text-emerald-300',
    glow: '',
  },
  failed: {
    bg: 'bg-red-900/30',
    border: 'border-red-500',
    text: 'text-red-300',
    glow: '',
  },
};

function AgentCard({ agent, index, isLast }: { agent: Agent; index: number; isLast: boolean }) {
  const Icon = AGENT_ICONS[agent.id] || Search;
  const colors = STATUS_COLORS[agent.status];

  const StatusIcon = () => {
    switch (agent.status) {
      case 'running':
        return <Loader2 className="w-4 h-4 animate-spin text-sre-400" />;
      case 'completed':
        return <CheckCircle2 className="w-4 h-4 text-emerald-400" />;
      case 'failed':
        return <AlertCircle className="w-4 h-4 text-red-400" />;
      default:
        return <Clock className="w-4 h-4 text-slate-500" />;
    }
  };

  return (
    <div className="flex items-center">
      <div
        className={`
          relative flex-1 p-4 rounded-xl border-2 transition-all duration-300
          ${colors.bg} ${colors.border} ${colors.glow}
        `}
      >
        {/* Agent Number */}
        <div
          className={`
            absolute -top-3 -left-3 w-6 h-6 rounded-full flex items-center justify-center
            text-xs font-bold ${colors.bg} ${colors.border} border-2 ${colors.text}
          `}
        >
          {index + 1}
        </div>

        {/* Header */}
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-3">
            <div
              className={`
                p-2 rounded-lg ${agent.status === 'running' ? 'bg-sre-600/30' : 'bg-slate-700/50'}
              `}
            >
              <Icon className={`w-5 h-5 ${colors.text}`} />
            </div>
            <div>
              <h3 className={`font-semibold ${colors.text}`}>{agent.name}</h3>
              <p className="text-xs text-slate-500">{agent.description}</p>
            </div>
          </div>
          <StatusIcon />
        </div>

        {/* Status Badge */}
        <div className="flex items-center justify-between">
          <span className={`badge badge-${agent.status}`}>
            {agent.status.charAt(0).toUpperCase() + agent.status.slice(1)}
          </span>
          {agent.endTime && agent.startTime && (
            <span className="text-xs text-slate-500">
              {Math.round(
                (new Date(agent.endTime).getTime() - new Date(agent.startTime).getTime()) / 1000
              )}s
            </span>
          )}
        </div>

        {/* Output Preview */}
        {agent.output && (
          <div className="mt-3 p-2 bg-slate-800/50 rounded-lg">
            <p className="text-xs text-slate-400 line-clamp-2">{agent.output}</p>
          </div>
        )}
      </div>

      {/* Connector */}
      {!isLast && (
        <div className="flex-shrink-0 w-8 flex items-center justify-center">
          <ArrowRight
            className={`w-5 h-5 ${
              agent.status === 'completed' ? 'text-emerald-500' : 'text-slate-600'
            }`}
          />
        </div>
      )}
    </div>
  );
}

export default function AgentPipeline({ agents, status }: AgentPipelineProps) {
  const completedCount = agents.filter((a) => a.status === 'completed').length;
  const progress = Math.round((completedCount / agents.length) * 100);

  return (
    <div className="space-y-6">
      {/* Overall Progress */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-lg font-semibold text-slate-100">Agent Pipeline</h3>
          <p className="text-sm text-slate-400">
            {status === 'completed'
              ? 'All agents completed successfully'
              : status === 'failed'
              ? 'Pipeline failed'
              : `Processing: ${completedCount} of ${agents.length} agents complete`}
          </p>
        </div>
        <div className="text-right">
          <span className="text-2xl font-bold text-gradient">{progress}%</span>
          <p className="text-xs text-slate-500">Complete</p>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="relative h-2 bg-slate-800 rounded-full overflow-hidden">
        <div
          className="absolute inset-y-0 left-0 bg-gradient-to-r from-sre-600 to-sre-400 rounded-full transition-all duration-500"
          style={{ width: `${progress}%` }}
        />
        {status !== 'completed' && status !== 'failed' && (
          <div
            className="absolute inset-y-0 bg-sre-400/50 rounded-full animate-pulse"
            style={{ left: `${progress}%`, width: '20%' }}
          />
        )}
      </div>

      {/* Agent Cards - Horizontal on lg, vertical on mobile */}
      <div className="hidden lg:flex items-start gap-0">
        {agents.map((agent, index) => (
          <AgentCard
            key={agent.id}
            agent={agent}
            index={index}
            isLast={index === agents.length - 1}
          />
        ))}
      </div>

      {/* Mobile Layout - Vertical */}
      <div className="lg:hidden space-y-4">
        {agents.map((agent, index) => {
          const Icon = AGENT_ICONS[agent.id] || Search;
          const colors = STATUS_COLORS[agent.status];

          return (
            <div key={agent.id} className="relative">
              {/* Connector Line */}
              {index < agents.length - 1 && (
                <div
                  className={`
                    absolute left-6 top-14 w-0.5 h-8 -z-10
                    ${agent.status === 'completed' ? 'bg-emerald-500' : 'bg-slate-700'}
                  `}
                />
              )}

              <div
                className={`
                  flex items-center gap-4 p-4 rounded-xl border-2 transition-all duration-300
                  ${colors.bg} ${colors.border} ${colors.glow}
                `}
              >
                {/* Icon */}
                <div
                  className={`
                    flex-shrink-0 w-12 h-12 rounded-xl flex items-center justify-center
                    ${agent.status === 'running' ? 'bg-sre-600/30' : 'bg-slate-700/50'}
                  `}
                >
                  {agent.status === 'running' ? (
                    <Loader2 className="w-6 h-6 text-sre-400 animate-spin" />
                  ) : agent.status === 'completed' ? (
                    <CheckCircle2 className="w-6 h-6 text-emerald-400" />
                  ) : agent.status === 'failed' ? (
                    <AlertCircle className="w-6 h-6 text-red-400" />
                  ) : (
                    <Icon className="w-6 h-6 text-slate-500" />
                  )}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <h4 className={`font-semibold ${colors.text}`}>{agent.name}</h4>
                    <span className={`badge badge-${agent.status}`}>
                      {agent.status.charAt(0).toUpperCase() + agent.status.slice(1)}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 truncate">{agent.description}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Legend */}
      <div className="flex items-center justify-center gap-6 pt-4 border-t border-slate-800">
        {(['pending', 'running', 'completed', 'failed'] as AgentStatus[]).map((s) => (
          <div key={s} className="flex items-center gap-2">
            <div className={`w-3 h-3 rounded-full ${STATUS_COLORS[s].bg} border ${STATUS_COLORS[s].border}`} />
            <span className="text-xs text-slate-500 capitalize">{s}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
