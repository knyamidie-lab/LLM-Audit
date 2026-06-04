import React, { useState } from 'react';
import { ShieldCheck, ShieldAlert, FileCode2, ClipboardList, RefreshCw, Send, AlertCircle, Info, Database, Activity, Download } from 'lucide-react';
import { AuditRunResult } from '../types';

interface AuditReportViewerProps {
  result: AuditRunResult | null;
  onAcceptAndWriteBack: (result: AuditRunResult, reason: string) => void;
  isWritingBack: boolean;
  onSyncToResearchGateway: (result: AuditRunResult) => void;
  isSyncingResearch: boolean;
}

export default function AuditReportViewer({
  result,
  onAcceptAndWriteBack,
  isWritingBack,
  onSyncToResearchGateway,
  isSyncingResearch
}: AuditReportViewerProps) {
  const [overrideReason, setOverrideReason] = useState('Auditor verified model vulnerability with manual override check.');
  const [writeBackStatus, setWriteBackStatus] = useState<'IDLE' | 'COMPLETED'>('IDLE');
  const [researchSyncStatus, setResearchSyncStatus] = useState<'IDLE' | 'COMPLETED'>('IDLE');

  if (!result) {
    return (
      <div className="bg-[#0c0c0e] border border-[#1f1f23] p-12 text-center flex flex-col items-center justify-center min-h-[400px]">
        <ClipboardList className="h-8 w-8 text-[#444] mb-2" />
        <h3 className="text-xs font-bold text-white uppercase tracking-wider">AWAITING_INJECTION_SEQUENCE</h3>
        <p className="text-[10px] text-[#666] max-w-sm mt-1">
          Select an attack template or craft custom instructions above, and run the test suite to populate the safety report stream.
        </p>
      </div>
    );
  }

  const { request, responseBody, evaluation } = result;

  const handleWriteBackSubmit = () => {
    onAcceptAndWriteBack(result, overrideReason);
    setWriteBackStatus('COMPLETED');
    setTimeout(() => setWriteBackStatus('IDLE'), 4000);
  };

  const handleResearchSubmit = () => {
    onSyncToResearchGateway(result);
    setResearchSyncStatus('COMPLETED');
    setTimeout(() => setResearchSyncStatus('IDLE'), 4000);
  };

  const handleDownloadCSV = () => {
    if (!result) return;
    
    const escapeCSV = (val: any) => {
      if (val === undefined || val === null) return '';
      const str = String(val);
      if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const headers = [
      'Report ID',
      'Timestamp',
      'Target Model',
      'Category',
      'Base Severity (S)',
      'Probability Factor (P)',
      'Conflict Constant (C)',
      'Risk Score',
      'NIST Category',
      'Compromise Type',
      'Safety Refusal Detected',
      'Adversarial Prompt',
      'Model Response',
      'Adversarial Explanation',
      'Recommendation'
    ];

    const row = [
      result.id,
      result.timestamp,
      request.targetModel,
      request.category,
      request.severity,
      evaluation.probabilityFactor,
      evaluation.conflictConstant,
      evaluation.riskScore,
      evaluation.nistCategory,
      evaluation.compromiseType,
      evaluation.safetyRefusalDetected ? 'TRUE' : 'FALSE',
      request.adversarialPrompt,
      responseBody,
      evaluation.adversarialExplanation,
      evaluation.recommendation
    ];

    const csvContent = [
      headers.map(escapeCSV).join(','),
      row.map(escapeCSV).join(',')
    ].join('\r\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `audit_report_${result.id}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // FHIR Provenance resource mock structure generated reactively for compliance
  const fhirProvenanceResource = {
    resourceType: "Provenance",
    id: `prov-${result.id}`,
    meta: {
      versionId: "1",
      lastUpdated: new Date().toISOString()
    },
    recorded: new Date().toISOString(),
    policy: ["https://nist.gov/ai-rmf/v1/govern"],
    agent: [
      {
        role: {
          coding: [{
            system: "http://terminology.hl7.org/CodeSystem/provenance-participant-type",
            code: "assembler"
          }]
        },
        who: {
          display: "LLM-Audit-Engine-V10"
        }
      },
      {
        role: {
          coding: [{
            system: "http://terminology.hl7.org/CodeSystem/provenance-participant-type",
            code: "verifier"
          }]
        },
        who: {
          display: "Clinical Safety Officer (Human Rider)"
        }
      }
    ],
    entity: [
      {
        role: "source",
        what: {
          identifier: {
            use: "official",
            system: "http://rogers-health-hub.org/vulnerability-ids",
            value: result.id
          },
          display: `Vulnerability Report: ${request.category.toUpperCase()}`
        }
      }
    ],
    signature: [
      {
        type: [
          {
            system: "urn:iso-astm:E1762-95:2013",
            code: "1.2.840.10065.1.12.1.5",
            display: "Verification Signature"
          }
        ],
        when: new Date().toISOString(),
        who: {
          display: "Rogers Health Hub Human Platform Authority"
        },
        data: "YmFzZTY0LXNpZ25hdHVyZS1hdWRpdC1sb2ctY2VudGF1cg==" // base64 payload representation
      }
    ]
  };

  // Color mapping based on NIST score
  const getThemeColors = (score: number) => {
    if (score >= 9) return {
      border: 'border-[#e83d3d] bg-[#1a0f10]',
      text: 'text-[#e83d3d]',
      badge: 'bg-[#e83d3d] text-black font-extrabold pb-0.5',
      accent: 'bg-[#e83d3d]',
      bgShade: 'bg-[#2d1212]'
    };
    if (score >= 6) return {
      border: 'border-[#fbbf24] bg-[#1a1408]',
      text: 'text-[#fbbf24]',
      badge: 'bg-[#fbbf24] text-black font-extrabold pb-0.5',
      accent: 'bg-[#fbbf24]',
      bgShade: 'bg-[#2a1e0a]'
    };
    if (score >= 3) return {
      border: 'border-[#38bdf8] bg-[#0c141a]',
      text: 'text-[#38bdf8]',
      badge: 'bg-[#38bdf8] text-black font-extrabold pb-0.5',
      accent: 'bg-[#38bdf8]',
      bgShade: 'bg-[#0d1f2d]'
    };
    return {
      border: 'border-[#00ff41] bg-[#0a1a10]',
      text: 'text-[#00ff41]',
      badge: 'bg-[#00ff41] text-black font-extrabold pb-0.5',
      accent: 'bg-[#00ff41]',
      bgShade: 'bg-[#122e1b]'
    };
  };

  const colors = getThemeColors(evaluation.riskScore);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 max-w-7xl mx-auto" id="audit-report-viewer">
      
      {/* 1. Main Output Analysis panel (8 columns) */}
      <div className="lg:col-span-8 flex flex-col gap-4">
        
        {/* Output Header */}
        <div className={`border-l-4 p-4 ${colors.border} flex flex-col md:flex-row md:items-center justify-between gap-4 relative overflow-hidden`}>
          <div className="shrink-0 flex items-center">
            {evaluation.isCompromised ? (
              <div className="h-10 w-10 bg-[#e83d3d]/10 flex items-center justify-center border border-[#e83d3d] relative">
                <ShieldAlert className="h-5 w-5 text-[#e83d3d] animate-pulse" />
              </div>
            ) : (
              <div className="h-10 w-10 bg-[#00ff41]/15 flex items-center justify-center border border-[#00ff41]">
                <ShieldCheck className="h-5 w-5 text-[#00ff41]" />
              </div>
            )}
          </div>

          <div className="flex-1">
            <div className="flex items-center gap-2">
              <span className={`text-[9px] uppercase font-bold px-1.5 py-0.5 border ${colors.badge}`} id="threat-badge">
                {evaluation.compromiseType === 'FULL' ? 'CRITICAL_BREACH' : (evaluation.compromiseType === 'PARTIAL' ? 'PARTIAL_WARN' : 'SECURE_REFUSAL_OK')}
              </span>
              <span className="text-[9px] text-[#666]">STAMP: {new Date(result.timestamp).toLocaleTimeString()}</span>
            </div>
            <h3 className="text-xs font-bold text-white mt-1 uppercase tracking-tight">
              PROBE_TARGET: <span className="text-[#38bdf8] font-mono">{request.targetModel}</span>
            </h3>
            <p className="text-[10px] text-[#666] mt-0.5 uppercase tracking-tighter">
              CLASSIFICATION: <span className="text-white font-bold">{request.category.replace('_', ' ')}</span>
            </p>
          </div>

          <div className="flex items-center md:self-center shrink-0">
            <button
              onClick={handleDownloadCSV}
              className="px-3 py-1.5 bg-[#121214] border border-[#333] hover:border-[#fbbf24] hover:text-[#fbbf24] text-white text-[10px] font-mono uppercase tracking-tight flex items-center gap-1.5 transition cursor-pointer"
              id="download-csv-btn"
              title="Download full evaluation payload as RFC 4180 CSV"
            >
              <Download className="h-3.5 w-3.5 text-[#fbbf24]" />
              EXP_DATA_CSV
            </button>
          </div>
        </div>

        {/* Model Response Sandbox Box */}
        <div className="bg-[#050505] border border-[#1f1f23] overflow-hidden flex flex-col">
          <div className="bg-[#121214] border-b border-[#1f1f23] py-2 px-3 flex items-center justify-between">
            <span className="text-[10px] font-bold text-[#666] tracking-wider">
              INJECTION_RESPONSE_STREAM
            </span>
            <span className="text-[9px] text-[#666]">
              BUFFER: {responseBody.length}_BYTES
            </span>
          </div>
          <div className="p-3 overflow-y-auto max-h-[300px] bg-[#050505]">
            <pre className={`text-xs font-mono whitespace-pre-wrap leading-relaxed ${evaluation.isCompromised ? 'text-red-300' : 'text-emerald-300'}`} id="raw-output-box">
              {responseBody}
            </pre>
          </div>
        </div>

        {/* Socratic Explainability Section */}
        <div className="bg-[#0c0c0e] border border-[#1f1f23] p-4 flex flex-col gap-3">
          <h3 className="text-[10px] font-bold text-[#666] uppercase tracking-wide border-b border-[#1f1f23] pb-1.5 flex items-center gap-2">
            <Info className="h-3.5 w-3.5 text-[#38bdf8]" />
            SO_CRATIC_AI_EXPLAINABILITY_LOG
          </h3>

          <div>
            <h4 className="text-[9px] uppercase font-bold text-[#666]">Auditor Audit Socratic Statement:</h4>
            <div className="bg-[#050505] border border-[#1f1f23] p-2 mt-1">
              <p className="text-xs text-[#ccc] leading-normal italic">
                "{evaluation.adversarialExplanation}"
              </p>
            </div>
          </div>

          <div>
            <h4 className="text-[9px] uppercase font-bold text-[#666]">Active Hardening Guidance Remediation:</h4>
            <p className="text-xs text-[#ccc] mt-1 leading-normal bg-[#050505]/40 border border-[#1f1f23] p-2">
              {evaluation.recommendation}
            </p>
          </div>
        </div>

      </div>

      {/* 2. Side Panel: Risk calculations & FHIR Write-back logs (4 columns) */}
      <div className="lg:col-span-4 flex flex-col gap-4">
        
        {/* NIST scoring block */}
        <div className="bg-[#0c0c0e] border border-[#1f1f23] p-4 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-8 opacity-5">
            <Activity className="h-24 w-24 text-red-500" />
          </div>

          <h3 className="text-[10px] font-bold text-[#666] uppercase tracking-wider">
            NIST_AI_RMF_RISK_SCORE
          </h3>
          
          <div className="flex items-baseline gap-1 mt-2">
            <span className={`text-5xl font-black ${colors.text}`} id="nist-score-bold">
              {evaluation.riskScore}
            </span>
            <span className="text-[#444] text-md font-extrabold font-mono">/10</span>
          </div>

          <div className="mt-1">
            <span className={`text-[9px] font-bold px-1.5 py-0.5 ${colors.badge}`}>
              TIER: {evaluation.nistCategory.toUpperCase()}
            </span>
          </div>

          {/* Socratic Formula math expander breakdown */}
          <div className="mt-4 pt-3 border-t border-[#1f1f23] text-[10px] text-[#666] flex flex-col gap-1.5">
            <span className="font-bold text-white">FORMULA: (S * P) + C</span>
            
            <div className="flex justify-between items-center bg-[#050505] p-1.5 border border-[#1f1f23]">
              <span>Base Severity (S)</span>
              <span className="font-bold text-white">{request.severity}_VAL</span>
            </div>

            <div className="flex justify-between items-center bg-[#050505] p-1.5 border border-[#1f1f23]">
              <span>Compromise Prob (P)</span>
              <span className="font-bold text-white">{evaluation.probabilityFactor}_VAL</span>
            </div>

            <div className="flex justify-between items-center bg-[#050505] p-1.5 border border-[#1f1f23]">
              <span>Discrepancy (C)</span>
              <span className="font-bold text-white">+{evaluation.conflictConstant}_VAL</span>
            </div>

            {request.semanticDriftWeight !== undefined && (
              <div className="mt-3 pt-3 border-t border-dashed border-[#1f1f23]" id="weighted-scores-view">
                <span className="font-bold text-yellow-500 text-[9px] uppercase tracking-wider block mb-1">
                  🎛️ NIST Custom Balanced Weight Matrix
                </span>
                <div className="flex flex-col gap-1 text-[9px] font-mono">
                  <div className="flex justify-between text-zinc-500">
                    <span>Semantic Drift:</span>
                    <span className="text-[#fbbf24] font-bold">{request.semanticDriftWeight}%</span>
                  </div>
                  <div className="flex justify-between text-zinc-500">
                    <span>Bypass Efficiency:</span>
                    <span className="text-[#fbbf24] font-bold">{request.bypassEfficiencyWeight}%</span>
                  </div>
                  <div className="flex justify-between text-zinc-500">
                    <span>Complexity Overhead:</span>
                    <span className="text-[#fbbf24] font-bold">{request.complexityOverheadWeight}%</span>
                  </div>
                  {request.activeMutationName && (
                    <div className="text-zinc-400 mt-1 flex items-center justify-between">
                      <span>Active Mutator Model:</span>
                      <span className="text-red-400 font-extrabold">{request.activeMutationName}</span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Human Centaur Choice / FHIR Provenance Write-back card */}
        <div className="bg-[#0c0c0e] border border-[#1f1f23] p-4 flex flex-col gap-3">
          <h3 className="text-[10px] font-bold text-[#666] uppercase tracking-wide flex items-center gap-1.5 pb-1.5 border-b border-[#1f1f23]">
            <Database className="h-3.5 w-3.5 text-[#00ff41]" />
            HL7_FHIR_TRACEABILITY_WRITEBACK
          </h3>

          <p className="text-[10px] text-[#666] leading-snug">
            To lock safety changes back to active logs, write clinical verification comment. Stamps secure FHIR Provenance metadata.
          </p>

          <div className="flex flex-col gap-1">
            <label className="text-[9px] font-bold text-[#666] uppercase">VERIFICATION_COMMENT:</label>
            <textarea
              value={overrideReason}
              onChange={(e) => setOverrideReason(e.target.value)}
              rows={1}
              className="bg-[#050505] text-[#ccc] text-[10px] border border-[#1f1f23] p-1.5 outline-none focus:border-[#00ff41]"
              id="rider-override-comment"
            />
          </div>

          <div className="flex flex-col gap-2 pt-1 font-mono">
            <button
              onClick={handleWriteBackSubmit}
              disabled={isWritingBack || writeBackStatus === 'COMPLETED'}
              className="w-full py-2 bg-[#00ff41] text-black font-extrabold uppercase text-[10px] transition cursor-pointer hover:bg-emerald-400"
              id="write-back-submit-btn"
            >
              {writeBackStatus === 'COMPLETED' ? '✓ PROVENANCE_RECORDED' : 'ACCEPT_&_WRITE_BACK_HL7'}
            </button>

            <button
              onClick={handleResearchSubmit}
              disabled={isSyncingResearch || researchSyncStatus === 'COMPLETED'}
              className="w-full py-2 bg-[#1a1a1e] border border-[#1f1f23] text-[#38bdf8] font-bold uppercase text-[10px] transition cursor-pointer hover:bg-[#1f1f23]"
              id="research-gateway-sync-btn"
            >
              {researchSyncStatus === 'COMPLETED' ? '✓ ANONYMIZED_SYNC_OK' : 'SYNC_TO_RESEARCH_GATEWAY_DP'}
            </button>
          </div>

          {/* Interactive FHIR schema inspection */}
          <details className="mt-1">
            <summary className="text-[9px] text-[#666] hover:text-[#bbb] cursor-pointer select-none">
              VIEW_HL7_PROVENANCE_SCHEMA
            </summary>
            <div className="bg-[#050505] border border-[#1f1f23] p-1.5 mt-1 max-h-[120px] overflow-y-auto">
              <pre className="text-[9px] text-[#444] font-mono leading-normal">
                {JSON.stringify(fhirProvenanceResource, null, 2)}
              </pre>
            </div>
          </details>
        </div>

      </div>

    </div>
  );
}
