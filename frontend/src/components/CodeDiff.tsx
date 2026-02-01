import { useState } from 'react';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism';
import {
  GitPullRequest,
  Copy,
  Check,
  FileCode,
  ArrowRightLeft,
  Gauge,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import type { CodeFix } from '../types';

interface CodeDiffProps {
  fix: CodeFix;
}

type ViewMode = 'split' | 'unified';

function DiffLine({
  line,
  type,
  lineNumber,
}: {
  line: string;
  type: 'added' | 'removed' | 'unchanged';
  lineNumber: number;
}) {
  const bgClass = {
    added: 'bg-emerald-900/20 border-l-2 border-emerald-500',
    removed: 'bg-red-900/20 border-l-2 border-red-500',
    unchanged: 'bg-transparent',
  }[type];

  const prefix = {
    added: '+',
    removed: '-',
    unchanged: ' ',
  }[type];

  const prefixColor = {
    added: 'text-emerald-400',
    removed: 'text-red-400',
    unchanged: 'text-slate-600',
  }[type];

  return (
    <div className={`flex ${bgClass}`}>
      <span className="w-12 px-2 text-right text-xs text-slate-600 select-none border-r border-slate-700">
        {lineNumber}
      </span>
      <span className={`w-6 text-center ${prefixColor} select-none`}>{prefix}</span>
      <pre className="flex-1 px-2 text-sm font-mono text-slate-300 overflow-x-auto">
        {line || ' '}
      </pre>
    </div>
  );
}

export default function CodeDiff({ fix }: CodeDiffProps) {
  const [viewMode, setViewMode] = useState<ViewMode>('split');
  const [copied, setCopied] = useState(false);
  const [showExplanation, setShowExplanation] = useState(true);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(fix.fixedCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const originalLines = fix.originalCode.split('\n');
  const fixedLines = fix.fixedCode.split('\n');

  // Simple diff calculation (for demo - production would use proper diff algorithm)
  const computeUnifiedDiff = () => {
    const result: { line: string; type: 'added' | 'removed' | 'unchanged'; lineNum: number }[] = [];
    const maxLines = Math.max(originalLines.length, fixedLines.length);

    for (let i = 0; i < maxLines; i++) {
      const orig = originalLines[i];
      const fixed = fixedLines[i];

      if (orig === fixed) {
        result.push({ line: orig || '', type: 'unchanged', lineNum: i + 1 });
      } else {
        if (orig !== undefined) {
          result.push({ line: orig, type: 'removed', lineNum: i + 1 });
        }
        if (fixed !== undefined) {
          result.push({ line: fixed, type: 'added', lineNum: i + 1 });
        }
      }
    }
    return result;
  };

  const unifiedDiff = computeUnifiedDiff();

  const changedLines = unifiedDiff.filter((d) => d.type !== 'unchanged').length;
  const addedLines = unifiedDiff.filter((d) => d.type === 'added').length;
  const removedLines = unifiedDiff.filter((d) => d.type === 'removed').length;

  return (
    <div className="space-y-4">
      {/* GitHub-style PR Card Header */}
      <div className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden">
        {/* PR Header */}
        <div className="px-4 py-3 bg-gradient-to-r from-sre-900/50 to-slate-800 border-b border-slate-700">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-sre-600 rounded-lg">
                <GitPullRequest className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="font-semibold text-slate-100">Proposed Fix</h3>
                <p className="text-xs text-slate-400">{fix.filePath}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="badge bg-emerald-900/50 text-emerald-300 border border-emerald-500/30">
                +{addedLines}
              </span>
              <span className="badge bg-red-900/50 text-red-300 border border-red-500/30">
                -{removedLines}
              </span>
            </div>
          </div>
        </div>

        {/* Stats Row */}
        <div className="px-4 py-2 bg-slate-850 border-b border-slate-700 flex items-center justify-between">
          <div className="flex items-center gap-4 text-xs text-slate-400">
            <span className="flex items-center gap-1">
              <FileCode className="w-3.5 h-3.5" />
              {fix.language}
            </span>
            <span>{changedLines} lines changed</span>
          </div>
          <div className="flex items-center gap-2">
            <Gauge className="w-4 h-4 text-slate-500" />
            <span className="text-xs text-slate-400">Confidence:</span>
            <div className="flex items-center gap-1">
              <div className="w-16 h-1.5 bg-slate-700 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-emerald-500 to-emerald-400 rounded-full"
                  style={{ width: `${fix.confidence}%` }}
                />
              </div>
              <span className="text-xs font-medium text-emerald-400">{fix.confidence}%</span>
            </div>
          </div>
        </div>

        {/* View Mode Toggle & Actions */}
        <div className="px-4 py-2 border-b border-slate-700 flex items-center justify-between">
          <div className="flex items-center gap-1 bg-slate-700 rounded-lg p-0.5">
            <button
              onClick={() => setViewMode('split')}
              className={`
                px-3 py-1 text-xs font-medium rounded-md transition-colors
                ${viewMode === 'split' ? 'bg-sre-600 text-white' : 'text-slate-400 hover:text-slate-200'}
              `}
            >
              Split
            </button>
            <button
              onClick={() => setViewMode('unified')}
              className={`
                px-3 py-1 text-xs font-medium rounded-md transition-colors
                ${viewMode === 'unified' ? 'bg-sre-600 text-white' : 'text-slate-400 hover:text-slate-200'}
              `}
            >
              Unified
            </button>
          </div>
          <button
            onClick={handleCopy}
            className="btn-secondary text-xs flex items-center gap-1.5 py-1.5"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied!' : 'Copy Fixed Code'}
          </button>
        </div>

        {/* Code View */}
        <div className="overflow-hidden">
          {viewMode === 'split' ? (
            <div className="grid grid-cols-2 divide-x divide-slate-700">
              {/* Original */}
              <div>
                <div className="px-3 py-1.5 bg-red-900/20 border-b border-slate-700">
                  <span className="text-xs font-medium text-red-300">Original</span>
                </div>
                <div className="max-h-96 overflow-auto">
                  <SyntaxHighlighter
                    language={fix.language.toLowerCase()}
                    style={oneDark}
                    showLineNumbers
                    customStyle={{
                      margin: 0,
                      padding: '1rem',
                      background: 'transparent',
                      fontSize: '0.75rem',
                    }}
                    lineNumberStyle={{ color: '#475569', minWidth: '2.5rem' }}
                  >
                    {fix.originalCode}
                  </SyntaxHighlighter>
                </div>
              </div>

              {/* Fixed */}
              <div>
                <div className="px-3 py-1.5 bg-emerald-900/20 border-b border-slate-700">
                  <span className="text-xs font-medium text-emerald-300">Fixed</span>
                </div>
                <div className="max-h-96 overflow-auto">
                  <SyntaxHighlighter
                    language={fix.language.toLowerCase()}
                    style={oneDark}
                    showLineNumbers
                    customStyle={{
                      margin: 0,
                      padding: '1rem',
                      background: 'transparent',
                      fontSize: '0.75rem',
                    }}
                    lineNumberStyle={{ color: '#475569', minWidth: '2.5rem' }}
                  >
                    {fix.fixedCode}
                  </SyntaxHighlighter>
                </div>
              </div>
            </div>
          ) : (
            <div className="max-h-96 overflow-auto bg-slate-900">
              {unifiedDiff.map((diff, index) => (
                <DiffLine key={index} line={diff.line} type={diff.type} lineNumber={diff.lineNum} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Explanation */}
      <div className="card">
        <button
          onClick={() => setShowExplanation(!showExplanation)}
          className="w-full card-header flex items-center justify-between hover:bg-slate-800/50 transition-colors"
        >
          <div className="flex items-center gap-2">
            <ArrowRightLeft className="w-4 h-4 text-sre-400" />
            <span className="font-medium text-slate-200">Fix Explanation</span>
          </div>
          {showExplanation ? (
            <ChevronUp className="w-4 h-4 text-slate-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400" />
          )}
        </button>
        {showExplanation && (
          <div className="card-body">
            <p className="text-sm text-slate-300 leading-relaxed">{fix.explanation}</p>
          </div>
        )}
      </div>
    </div>
  );
}
