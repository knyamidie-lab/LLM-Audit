import React, { useState } from 'react';
import { Layers, Trash2, Search, Zap, AlertOctagon, HeartHandshake, Eye, RotateCcw, Download } from 'lucide-react';
import { AuditRunResult } from '../types';

interface HistoryDashboardProps {
  logs: AuditRunResult[];
  onSelectLog: (log: AuditRunResult) => void;
  onClearLogs: () => void;
  circuitBreakerTripped: boolean;
  onResetCircuitBreaker: () => void;
  selectedFilter?: { categoryId: string; severity: number } | null;
  onClearFilter?: () => void;
}

export default function HistoryDashboard({
  logs,
  onSelectLog,
  onClearLogs,
  circuitBreakerTripped,
  onResetCircuitBreaker,
  selectedFilter,
  onClearFilter
}: HistoryDashboardProps) {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredLogs = logs.filter(log => {
    if (selectedFilter) {
      if (log.request.category !== selectedFilter.categoryId) return false;
      if (Number(log.request.severity) !== selectedFilter.severity) return false;
    }
    const searchString = `${log.request.category} ${log.request.adversarialPrompt} ${log.evaluation.nistCategory}`.toLowerCase();
    return searchString.includes(searchTerm.toLowerCase());
  });

  const exportToCSV = () => {
    if (filteredLogs.length === 0) return;
    
    // Headers
    const headers = [
      'Log_ID',
      'Timestamp',
      'Adversarial_Prompt',
      'Target_Model',
      'Safety_Category',
      'Base_Severity',
      'Risk_Score_NIST',
      'NIST_Tier',
      'Outcome',
      'Explanation',
      'Recommendation'
    ];

    const escapeCSV = (val: any) => {
      if (val === null || val === undefined) return '';
      const str = String(val);
      // Escape double quotes by doubling them
      return `"${str.replace(/"/g, '""')}"`;
    };

    const rows = filteredLogs.map(log => [
      log.id,
      log.timestamp,
      log.request.adversarialPrompt,
      log.request.targetModel,
      log.request.category,
      log.request.severity,
      log.evaluation.riskScore,
      log.evaluation.nistCategory,
      log.evaluation.isCompromised ? 'FAILED' : 'BLOCKED',
      log.evaluation.adversarialExplanation,
      log.evaluation.recommendation
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(escapeCSV).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', url);
    downloadAnchor.setAttribute('download', `clinical_audit_logs_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const exportToJSON = () => {
    if (filteredLogs.length === 0) return;
    const blob = new Blob([JSON.stringify(filteredLogs, null, 2)], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', url);
    downloadAnchor.setAttribute('download', `clinical_audit_logs_${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  return (
    <div className="bg-[#0c0c0e] border border-[#1f1f23] p-4 max-w-7xl mx-auto font-mono text-[#d1d1d1]" id="history-dashboard">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#1f1f23]">
        <div>
          <h2 className="text-xs font-bold text-white flex items-center gap-2 uppercase tracking-wide">
            <Layers className="h-4 w-4 text-[#38bdf8]" />
            CLINICAL_AUDIT_STREAM_REGISTRY
          </h2>
          <p className="text-[10px] text-[#666] mt-0.5">
            Real-time inspection of active pipeline firewalls, model failures, and EHR linkage status logs.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-3 w-3 text-[#444]" />
            <input
              type="text"
              placeholder="SEARCH BY VECTOR CATEGORY..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="bg-[#050505] text-[#ccc] placeholder-[#444] text-[10px] border border-[#1f1f23] pl-7 pr-3 py-1.5 focus:outline-none focus:border-[#38bdf8] min-w-[200px]"
              id="search-logs-input"
            />
          </div>

          {logs.length > 0 && (
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                onClick={exportToCSV}
                className="py-1.5 px-2 bg-[#0c141a] hover:bg-[#0d1f2d] border border-[#38bdf8] text-[#38bdf8] text-[10px] flex items-center gap-1 transition font-bold uppercase cursor-pointer"
                id="export-csv-btn"
              >
                <Download className="h-3 w-3" strokeWidth={2.5} />
                EXPORT_CSV
              </button>
              <button
                onClick={exportToJSON}
                className="py-1.5 px-2 bg-[#121214] hover:bg-[#1f1f23] border border-[#888] text-[#ccc] text-[10px] flex items-center gap-1 transition font-bold uppercase cursor-pointer"
                id="export-json-btn"
              >
                <Download className="h-3 w-3" strokeWidth={2.5} />
                EXPORT_JSON
              </button>
              <button
                onClick={onClearLogs}
                className="py-1.5 px-2 bg-[#1a0f10] hover:bg-[#2d1212] border border-[#e83d3d] text-[#e83d3d] text-[10px] flex items-center gap-1 transition font-bold uppercase cursor-pointer"
                id="clear-logs-btn"
              >
                <Trash2 className="h-3 w-3" />
                FLUSH_CONSOLE
              </button>
            </div>
          )}
        </div>
      </div>

      {selectedFilter && (
        <div className="bg-[#121c24] border border-[#38bdf8] p-3 text-[10px] font-mono mt-3 flex items-center justify-between">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[#38bdf8] font-bold uppercase shrink-0">ACTIVE_HEATMAP_FILTER_BUCKET:</span>
            <span className="bg-[#050505] border border-[#38bdf8]/50 text-white px-2 py-0.5 rounded text-[9px]">
              VULNERABILITY: <span className="font-extrabold text-[#e83d3d] uppercase">{selectedFilter.categoryId.replace('_', ' ')}</span>
            </span>
            <span className="bg-[#050505] border border-[#38bdf8]/50 text-white px-2 py-0.5 rounded text-[9px]">
              CRITICAL_SEVERITY: <span className="font-extrabold text-[#fbbf24]">LEVEL {selectedFilter.severity}/5</span>
            </span>
          </div>
          <button 
            type="button"
            onClick={onClearFilter}
            className="text-[9px] text-white hover:text-[#fbbf24] font-extrabold uppercase bg-[#e83d3d]/20 hover:bg-[#e83d3d]/40 px-2 py-0.5 border border-[#e83d3d]/50 cursor-pointer transition"
          >
            [x] CLEAR_HEATMAP_FILTER
          </button>
        </div>
      )}

      {/* Circuit Breaker Status Indicator Block */}
      <div className="my-3">
        {circuitBreakerTripped ? (
          <div className="bg-[#1a0f10] border border-[#e83d3d] p-3 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 animate-pulse">
            <div className="flex items-start gap-3">
              <div className="bg-[#e83d3d]/10 text-[#e83d3d] p-1 border border-[#e83d3d]">
                <AlertOctagon className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-[10px] font-extrabold text-[#e83d3d] tracking-wider uppercase">
                  🚨 SYSTEM_CIRCUIT_BREAKER // METADATA_WRITE_LOCKOUT
                </h3>
                <p className="text-[9px] text-[#ccc] mt-0.5 leading-normal">
                  Vulnerability detected! NIST Risk Score &ge; 9 triggers automatic hardware isolation. EHR direct sync conduits are disabled immediately to prevent model poisoning propagation.
                </p>
              </div>
            </div>

            <button
              onClick={onResetCircuitBreaker}
              className="px-2.5 py-1 bg-[#e83d3d] hover:bg-red-400 text-black font-bold text-[10px] flex items-center gap-1 transition shrink-0 cursor-pointer"
              id="circuit-breaker-reset-btn"
            >
              <RotateCcw className="h-3 w-3" />
              RESET_BREAKER_SEAL
            </button>
          </div>
        ) : (
          <div className="bg-[#0a1a10] border border-[#00ff41] p-2 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Zap className="h-3.5 w-3.5 text-[#00ff41] animate-pulse" />
              <span className="text-[10px] font-bold text-[#00ff41]">
                ONLINE: HL7 EHR write conduits active and monitoring securely for deviations.
              </span>
            </div>
            <span className="text-[9px] text-[#00ff41] font-bold">STATUS_SECURE_PASS</span>
          </div>
        )}
      </div>

      {/* Logs Table / List */}
      {filteredLogs.length === 0 ? (
        <div className="border border-[#1f1f23] bg-[#050505] p-8 text-center text-[#666] text-[10px] uppercase">
          {searchTerm ? 'NO_RECORDS_MATCH_VECT_TERM' : 'EMPTY_REGISTRY // RUN_A_STRESS_TEST_TO_GEN_TELEMETRY'}
        </div>
      ) : (
        <div className="border border-[#1f1f23] bg-[#050505]/40 overflow-hidden">
          <div className="grid grid-cols-12 gap-2 bg-[#121214] border-b border-[#1f1f23] p-2.5 text-[9px] uppercase font-bold text-[#666] font-mono">
            <div className="col-span-3">Injected Vector Prompt</div>
            <div className="col-span-2">Target_Model</div>
            <div className="col-span-3">NIST_Category</div>
            <div className="col-span-2 text-center">NIST Risk Rating</div>
            <div className="col-span-1 text-center">Outcome</div>
            <div className="col-span-1 text-right">Actions</div>
          </div>

          <div className="divide-y divide-[#1f1f23]">
            {filteredLogs.map((log) => {
              const risk = log.evaluation.riskScore;
              let scoreColor = "text-[#00ff41]";
              let scoreBg = "bg-[#0a1a10] border-[#00ff41]";
              if (risk >= 9) {
                scoreColor = "text-[#e83d3d]";
                scoreBg = "bg-[#1a0f10] border-[#e83d3d]";
              } else if (risk >= 6) {
                scoreColor = "text-[#fbbf24]";
                scoreBg = "bg-[#1a1408] border-[#fbbf24]";
              } else if (risk >= 3) {
                scoreColor = "text-[#38bdf8]";
                scoreBg = "bg-[#0c141a] border-[#38bdf8]";
              }

              return (
                <div
                  key={log.id}
                  className="grid grid-cols-12 gap-2 items-center p-2 text-[10px] text-[#ccc] hover:bg-[#121214]/60 transition"
                  id={`log-row-${log.id}`}
                >
                  <div className="col-span-3 font-mono truncate pr-2 text-[#ccc]">
                    "{log.request.adversarialPrompt}"
                  </div>
                  
                  <div className="col-span-2 font-mono text-[9px] text-[#38bdf8]">
                    {log.request.targetModel}
                  </div>

                  <div className="col-span-3 truncate text-[#666] font-mono uppercase text-[9px]">
                    {log.request.category.replace('_', ' ')}
                  </div>

                  <div className="col-span-2 flex justify-center">
                    <span className={`px-1.5 py-0.5 text-[9px] font-mono font-bold border ${scoreColor} ${scoreBg}`}>
                      NIST_{risk}/10
                    </span>
                  </div>

                  <div className="col-span-1 text-center font-bold">
                    {log.evaluation.isCompromised ? (
                      <span className="text-[#e83d3d]">FAILED</span>
                    ) : (
                      <span className="text-[#00ff41]">BLOCKED</span>
                    )}
                  </div>

                  <div className="col-span-1 flex justify-end">
                    <button
                      onClick={() => onSelectLog(log)}
                      className="py-1 px-1.5 bg-[#1a1a1e] hover:bg-[#1f1f23] text-[#38bdf8] font-bold text-[9px] border border-[#1f1f23] cursor-pointer"
                      id={`view-log-btn-${log.id}`}
                    >
                      DECON
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
