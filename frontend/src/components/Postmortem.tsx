import {
  FileText,
  Clock,
  Users,
  Target,
  CheckCircle,
  AlertTriangle,
  AlertCircle,
  Info,
  Calendar,
  Timer,
  TrendingDown,
  Lightbulb,
  ListChecks,
  Download,
} from 'lucide-react';
import type { Postmortem as PostmortemType, TimelineEvent } from '../types';

interface PostmortemProps {
  data: PostmortemType;
}

const SEVERITY_STYLES: Record<TimelineEvent['severity'], { icon: typeof Info; color: string; bg: string }> = {
  info: { icon: Info, color: 'text-sre-400', bg: 'bg-sre-900/30' },
  warning: { icon: AlertTriangle, color: 'text-amber-400', bg: 'bg-amber-900/30' },
  critical: { icon: AlertCircle, color: 'text-red-400', bg: 'bg-red-900/30' },
  resolved: { icon: CheckCircle, color: 'text-emerald-400', bg: 'bg-emerald-900/30' },
};

const PRIORITY_STYLES: Record<string, string> = {
  P0: 'bg-red-900/50 text-red-300 border-red-500/30',
  P1: 'bg-orange-900/50 text-orange-300 border-orange-500/30',
  P2: 'bg-amber-900/50 text-amber-300 border-amber-500/30',
  P3: 'bg-slate-700 text-slate-300 border-slate-600',
};

function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
}

function TimelineItem({ event, isLast }: { event: TimelineEvent; isLast: boolean }) {
  const style = SEVERITY_STYLES[event.severity];
  const Icon = style.icon;

  return (
    <div className="relative flex gap-4">
      {/* Connector Line */}
      {!isLast && (
        <div className="absolute left-4 top-10 bottom-0 w-0.5 bg-gradient-to-b from-slate-600 to-transparent" />
      )}

      {/* Icon */}
      <div className={`relative z-10 flex-shrink-0 w-8 h-8 rounded-full ${style.bg} flex items-center justify-center`}>
        <Icon className={`w-4 h-4 ${style.color}`} />
      </div>

      {/* Content */}
      <div className="flex-1 pb-6">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-xs text-slate-500 font-mono">
            {new Date(event.timestamp).toLocaleTimeString()}
          </span>
          <span className={`badge ${style.bg} ${style.color} border border-current/30`}>
            {event.severity}
          </span>
        </div>
        <h4 className="font-medium text-slate-200">{event.title}</h4>
        <p className="text-sm text-slate-400 mt-1">{event.description}</p>
      </div>
    </div>
  );
}

function Section({
  title,
  icon: Icon,
  children,
}: {
  title: string;
  icon: typeof FileText;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-3">
      <h3 className="flex items-center gap-2 text-lg font-semibold text-slate-100">
        <Icon className="w-5 h-5 text-sre-400" />
        {title}
      </h3>
      {children}
    </div>
  );
}

export default function Postmortem({ data }: PostmortemProps) {
  const handleExport = () => {
    const content = `# ${data.title}

## Summary
${data.summary}

## Impact
${data.impact}

## Root Cause
${data.rootCause}

## Timeline
${data.timeline.map((e) => `- ${e.timestamp}: ${e.title} - ${e.description}`).join('\n')}

## Resolution
${data.resolution}

## Action Items
${data.actionItems.map((a) => `- [${a.priority}] ${a.title} (Owner: ${a.owner}, Due: ${a.dueDate})`).join('\n')}

## Lessons Learned
${data.lessonsLearned.map((l) => `- ${l}`).join('\n')}

## Metrics
- Time to Detect: ${formatDuration(data.metrics.ttd)}
- Time to Resolve: ${formatDuration(data.metrics.ttr)}
- Users Affected: ${data.metrics.affected.toLocaleString()}
`;

    const blob = new Blob([content], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `postmortem-${data.incidentId}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="badge bg-slate-700 text-slate-300">
              Incident #{data.incidentId}
            </span>
          </div>
          <h2 className="text-2xl font-bold text-slate-100">{data.title}</h2>
        </div>
        <button onClick={handleExport} className="btn-secondary flex items-center gap-2">
          <Download className="w-4 h-4" />
          Export
        </button>
      </div>

      {/* Metrics Cards */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-slate-800 rounded-xl p-4 border border-slate-700">
          <div className="flex items-center gap-2 mb-2">
            <Timer className="w-4 h-4 text-amber-400" />
            <span className="text-xs text-slate-400">Time to Detect</span>
          </div>
          <span className="text-2xl font-bold text-slate-100">{formatDuration(data.metrics.ttd)}</span>
        </div>
        <div className="bg-slate-800 rounded-xl p-4 border border-slate-700">
          <div className="flex items-center gap-2 mb-2">
            <Clock className="w-4 h-4 text-sre-400" />
            <span className="text-xs text-slate-400">Time to Resolve</span>
          </div>
          <span className="text-2xl font-bold text-slate-100">{formatDuration(data.metrics.ttr)}</span>
        </div>
        <div className="bg-slate-800 rounded-xl p-4 border border-slate-700">
          <div className="flex items-center gap-2 mb-2">
            <TrendingDown className="w-4 h-4 text-red-400" />
            <span className="text-xs text-slate-400">Users Affected</span>
          </div>
          <span className="text-2xl font-bold text-slate-100">{data.metrics.affected.toLocaleString()}</span>
        </div>
      </div>

      {/* Summary */}
      <Section title="Summary" icon={FileText}>
        <p className="text-slate-300 leading-relaxed">{data.summary}</p>
      </Section>

      {/* Impact */}
      <Section title="Impact" icon={Users}>
        <div className="p-4 bg-red-900/10 border border-red-500/20 rounded-lg">
          <p className="text-slate-300">{data.impact}</p>
        </div>
      </Section>

      {/* Root Cause */}
      <Section title="Root Cause" icon={Target}>
        <div className="p-4 bg-amber-900/10 border border-amber-500/20 rounded-lg">
          <p className="text-slate-300">{data.rootCause}</p>
        </div>
      </Section>

      {/* Timeline */}
      <Section title="Timeline" icon={Clock}>
        <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700">
          {data.timeline.map((event, index) => (
            <TimelineItem key={index} event={event} isLast={index === data.timeline.length - 1} />
          ))}
        </div>
      </Section>

      {/* Resolution */}
      <Section title="Resolution" icon={CheckCircle}>
        <div className="p-4 bg-emerald-900/10 border border-emerald-500/20 rounded-lg">
          <p className="text-slate-300">{data.resolution}</p>
        </div>
      </Section>

      {/* Action Items */}
      <Section title="Action Items" icon={ListChecks}>
        <div className="space-y-2">
          {data.actionItems.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between p-3 bg-slate-800 rounded-lg border border-slate-700"
            >
              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={item.status === 'completed'}
                  readOnly
                  className="w-4 h-4 rounded border-slate-600 bg-slate-700 text-sre-500 focus:ring-sre-500"
                />
                <div>
                  <span className={`text-sm ${item.status === 'completed' ? 'text-slate-500 line-through' : 'text-slate-200'}`}>
                    {item.title}
                  </span>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-xs text-slate-500">{item.owner}</span>
                    <span className="text-xs text-slate-600">|</span>
                    <span className="text-xs text-slate-500 flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {item.dueDate}
                    </span>
                  </div>
                </div>
              </div>
              <span className={`badge border ${PRIORITY_STYLES[item.priority]}`}>{item.priority}</span>
            </div>
          ))}
        </div>
      </Section>

      {/* Lessons Learned */}
      <Section title="Lessons Learned" icon={Lightbulb}>
        <ul className="space-y-2">
          {data.lessonsLearned.map((lesson, index) => (
            <li key={index} className="flex items-start gap-3 text-slate-300">
              <span className="flex-shrink-0 w-6 h-6 rounded-full bg-sre-900/50 text-sre-400 flex items-center justify-center text-xs font-medium">
                {index + 1}
              </span>
              <span className="leading-relaxed">{lesson}</span>
            </li>
          ))}
        </ul>
      </Section>
    </div>
  );
}
