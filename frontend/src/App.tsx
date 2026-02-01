import { useState, useCallback, useEffect } from 'react';
import axios from 'axios';
import { Shield, Zap, GitPullRequest, FileText, AlertTriangle } from 'lucide-react';
import IncidentForm from './components/IncidentForm';
import AgentPipeline from './components/AgentPipeline';
import CodeDiff from './components/CodeDiff';
import Postmortem from './components/Postmortem';
import type { Incident, CodeFix, Postmortem as PostmortemType, Agent } from './types';

const API_BASE = '/api';

// Default agent configuration
const DEFAULT_AGENTS: Agent[] = [
  { id: 'analyzer', name: 'Log Analyzer', description: 'Analyzes incident logs and identifies patterns', status: 'pending' },
  { id: 'detector', name: 'Root Cause Detector', description: 'Determines the root cause of the incident', status: 'pending' },
  { id: 'fixer', name: 'Code Fixer', description: 'Generates code fixes for the identified issue', status: 'pending' },
  { id: 'reviewer', name: 'PR Reviewer', description: 'Reviews and validates the proposed fix', status: 'pending' },
  { id: 'postmortem', name: 'Postmortem Writer', description: 'Creates detailed incident postmortem', status: 'pending' },
];

type Tab = 'pipeline' | 'diff' | 'postmortem';

export default function App() {
  const [incident, setIncident] = useState<Incident | null>(null);
  const [codeFix, setCodeFix] = useState<CodeFix | null>(null);
  const [postmortem, setPostmortem] = useState<PostmortemType | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>('pipeline');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pollingId, setPollingId] = useState<string | null>(null);

  // Poll for incident status updates
  useEffect(() => {
    if (!pollingId) return;

    const pollInterval = setInterval(async () => {
      try {
        const response = await axios.get(`${API_BASE}/incidents/${pollingId}`);
        const updatedIncident = response.data;
        setIncident(updatedIncident);

        if (updatedIncident.status === 'completed' || updatedIncident.status === 'failed') {
          clearInterval(pollInterval);
          setPollingId(null);

          if (updatedIncident.status === 'completed') {
            // Fetch fix and postmortem
            const [fixRes, postmortemRes] = await Promise.all([
              axios.get(`${API_BASE}/incidents/${pollingId}/fix`).catch(() => null),
              axios.get(`${API_BASE}/incidents/${pollingId}/postmortem`).catch(() => null),
            ]);

            if (fixRes?.data) setCodeFix(fixRes.data);
            if (postmortemRes?.data) setPostmortem(postmortemRes.data);
          }
        }
      } catch (err) {
        console.error('Polling error:', err);
      }
    }, 2000);

    return () => clearInterval(pollInterval);
  }, [pollingId]);

  const handleSubmit = useCallback(async (logs: string, context?: string) => {
    setIsLoading(true);
    setError(null);
    setCodeFix(null);
    setPostmortem(null);

    // Initialize incident with pending agents
    const initialIncident: Incident = {
      id: '',
      status: 'pending',
      logs,
      agents: DEFAULT_AGENTS.map(a => ({ ...a })),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setIncident(initialIncident);
    setActiveTab('pipeline');

    try {
      const response = await axios.post(`${API_BASE}/incidents`, { logs, context });
      const { incidentId } = response.data;

      setIncident(prev => prev ? { ...prev, id: incidentId, status: 'analyzing' } : null);
      setPollingId(incidentId);
    } catch (err) {
      const message = axios.isAxiosError(err)
        ? err.response?.data?.detail || err.message
        : 'Failed to submit incident';
      setError(message);
      setIncident(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const tabs = [
    { id: 'pipeline' as Tab, label: 'Agent Pipeline', icon: Zap, disabled: !incident },
    { id: 'diff' as Tab, label: 'Code Fix', icon: GitPullRequest, disabled: !codeFix },
    { id: 'postmortem' as Tab, label: 'Postmortem', icon: FileText, disabled: !postmortem },
  ];

  return (
    <div className="min-h-screen bg-slate-950">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-sre-600 rounded-lg glow-sre">
                <Shield className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gradient">PatchPilot</h1>
                <p className="text-xs text-slate-400">AI-Powered Incident Fixer</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <span className="text-xs text-slate-500">Powered by Multi-Agent AI</span>
              <div className="flex items-center gap-1">
                <span className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
                <span className="text-xs text-slate-400">Online</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column - Incident Form */}
          <div className="lg:col-span-1">
            <IncidentForm onSubmit={handleSubmit} isLoading={isLoading} />

            {error && (
              <div className="mt-4 p-4 bg-red-900/20 border border-red-500/30 rounded-lg flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-red-300">Error</p>
                  <p className="text-sm text-red-400/80">{error}</p>
                </div>
              </div>
            )}
          </div>

          {/* Right Column - Results */}
          <div className="lg:col-span-2">
            {incident ? (
              <div className="card">
                {/* Tabs */}
                <div className="card-header">
                  <div className="flex items-center gap-1">
                    {tabs.map(tab => (
                      <button
                        key={tab.id}
                        onClick={() => !tab.disabled && setActiveTab(tab.id)}
                        disabled={tab.disabled}
                        className={`
                          flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium
                          transition-all duration-200
                          ${activeTab === tab.id
                            ? 'bg-sre-600 text-white shadow-lg shadow-sre-600/20'
                            : tab.disabled
                              ? 'text-slate-600 cursor-not-allowed'
                              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                          }
                        `}
                      >
                        <tab.icon className="w-4 h-4" />
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Tab Content */}
                <div className="card-body">
                  {activeTab === 'pipeline' && incident && (
                    <AgentPipeline agents={incident.agents} status={incident.status} />
                  )}
                  {activeTab === 'diff' && codeFix && (
                    <CodeDiff fix={codeFix} />
                  )}
                  {activeTab === 'postmortem' && postmortem && (
                    <Postmortem data={postmortem} />
                  )}
                </div>
              </div>
            ) : (
              <div className="card">
                <div className="card-body text-center py-16">
                  <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-slate-800 flex items-center justify-center">
                    <Zap className="w-8 h-8 text-slate-600" />
                  </div>
                  <h3 className="text-lg font-medium text-slate-400 mb-2">No Active Incident</h3>
                  <p className="text-sm text-slate-500 max-w-md mx-auto">
                    Submit incident logs to start the AI-powered analysis pipeline.
                    Our multi-agent system will analyze, fix, and document the incident.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <p className="text-center text-xs text-slate-600">
            PatchPilot - Autonomous Incident Response System
          </p>
        </div>
      </footer>
    </div>
  );
}
