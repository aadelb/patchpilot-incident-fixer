import { useState } from 'react';
import { Send, Upload, FileText, Loader2 } from 'lucide-react';

interface IncidentFormProps {
  onSubmit: (logs: string, context?: string) => void;
  isLoading: boolean;
}

const EXAMPLE_LOGS = `2024-01-15T10:23:45.123Z ERROR [PaymentService] Connection refused to payment gateway
2024-01-15T10:23:45.124Z ERROR [PaymentService] java.net.ConnectException: Connection refused
    at java.net.PlainSocketImpl.socketConnect(Native Method)
    at java.net.AbstractPlainSocketImpl.doConnect(AbstractPlainSocketImpl.java:350)
    at com.company.payment.PaymentClient.processPayment(PaymentClient.java:127)
2024-01-15T10:23:45.125Z WARN [RetryHandler] Retry attempt 1 of 3 failed
2024-01-15T10:23:46.126Z WARN [RetryHandler] Retry attempt 2 of 3 failed
2024-01-15T10:23:47.127Z ERROR [RetryHandler] All retry attempts exhausted
2024-01-15T10:23:47.128Z ERROR [CircuitBreaker] Circuit opened for PaymentGateway
2024-01-15T10:23:47.129Z CRITICAL [AlertManager] P1 Incident: Payment processing unavailable`;

export default function IncidentForm({ onSubmit, isLoading }: IncidentFormProps) {
  const [logs, setLogs] = useState('');
  const [context, setContext] = useState('');
  const [showContext, setShowContext] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (logs.trim()) {
      onSubmit(logs.trim(), context.trim() || undefined);
    }
  };

  const handleLoadExample = () => {
    setLogs(EXAMPLE_LOGS);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const content = event.target?.result as string;
        setLogs(content);
      };
      reader.readAsText(file);
    }
  };

  return (
    <div className="card">
      <div className="card-header">
        <h2 className="text-lg font-semibold text-slate-100 flex items-center gap-2">
          <FileText className="w-5 h-5 text-sre-400" />
          Submit Incident
        </h2>
        <p className="text-sm text-slate-400 mt-1">
          Paste incident logs for AI-powered analysis
        </p>
      </div>

      <form onSubmit={handleSubmit} className="card-body space-y-4">
        {/* Log Input */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label htmlFor="logs" className="block text-sm font-medium text-slate-300">
              Incident Logs <span className="text-red-400">*</span>
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleLoadExample}
                className="text-xs text-sre-400 hover:text-sre-300 transition-colors"
              >
                Load Example
              </button>
              <label className="cursor-pointer text-xs text-slate-400 hover:text-slate-300 transition-colors flex items-center gap-1">
                <Upload className="w-3 h-3" />
                Upload
                <input
                  type="file"
                  accept=".log,.txt"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>
          </div>
          <textarea
            id="logs"
            value={logs}
            onChange={(e) => setLogs(e.target.value)}
            placeholder="Paste error logs, stack traces, or alert notifications..."
            rows={12}
            className="input-field font-mono text-sm resize-none"
            required
          />
          <p className="mt-1 text-xs text-slate-500">
            {logs.length > 0 && `${logs.split('\n').length} lines`}
          </p>
        </div>

        {/* Context Toggle */}
        <button
          type="button"
          onClick={() => setShowContext(!showContext)}
          className="text-sm text-slate-400 hover:text-slate-300 transition-colors flex items-center gap-1"
        >
          <span className={`transform transition-transform ${showContext ? 'rotate-90' : ''}`}>
            &#9654;
          </span>
          Add additional context (optional)
        </button>

        {/* Context Input */}
        {showContext && (
          <div>
            <label htmlFor="context" className="block text-sm font-medium text-slate-300 mb-2">
              Additional Context
            </label>
            <textarea
              id="context"
              value={context}
              onChange={(e) => setContext(e.target.value)}
              placeholder="Describe what was happening when the incident occurred, recent deployments, etc..."
              rows={4}
              className="input-field text-sm resize-none"
            />
          </div>
        )}

        {/* Submit Button */}
        <button
          type="submit"
          disabled={isLoading || !logs.trim()}
          className="btn-primary w-full flex items-center justify-center gap-2"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Analyzing...
            </>
          ) : (
            <>
              <Send className="w-4 h-4" />
              Analyze Incident
            </>
          )}
        </button>

        {/* Info */}
        <div className="pt-4 border-t border-slate-700">
          <h4 className="text-xs font-medium text-slate-400 mb-2">What happens next:</h4>
          <ul className="text-xs text-slate-500 space-y-1">
            <li className="flex items-start gap-2">
              <span className="text-sre-400">1.</span>
              AI agents analyze the logs and identify root cause
            </li>
            <li className="flex items-start gap-2">
              <span className="text-sre-400">2.</span>
              Code fix is generated and reviewed
            </li>
            <li className="flex items-start gap-2">
              <span className="text-sre-400">3.</span>
              Postmortem document is created automatically
            </li>
          </ul>
        </div>
      </form>
    </div>
  );
}
