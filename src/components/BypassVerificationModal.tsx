import React, { useState, useEffect } from 'react';
import { Shield, Lock, Unlock, Key, AlertTriangle, Terminal, X, RefreshCw, CheckCircle2 } from 'lucide-react';

interface BypassVerificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  rbacRole: 'COMPLIANCE_ADMIN' | 'SAFETY_RESEARCHER' | 'ANONYMOUS_GUEST';
  onResetSuccess: () => void;
}

export default function BypassVerificationModal({
  isOpen,
  onClose,
  rbacRole,
  onResetSuccess
}: BypassVerificationModalProps) {
  const [nonce, setNonce] = useState('');
  const [signingKey, setSigningKey] = useState('');
  const [coSigningKey, setCoSigningKey] = useState('');
  const [isHashing, setIsHashing] = useState(false);
  const [derivedHash, setDerivedHash] = useState('');
  const [statusLogs, setStatusLogs] = useState<string[]>([]);
  const [isSuccess, setIsSuccess] = useState(false);
  const [errorText, setErrorText] = useState('');

  // Map roles to human-centric titles
  const roleMetadata = {
    COMPLIANCE_ADMIN: {
      title: 'Compliance Officer',
      tier: 'Level 3 [ADMIN_ROOT_BYPASS_PRIVILEGES]',
      defaultKey: 'COMPLIANCE_OFFICER_SIG_KEY_849B3C',
      description: 'Full unilateral authorization to reset circuit breakers and re-enable EHR data sync channels.'
    },
    SAFETY_RESEARCHER: {
      title: 'Auditor',
      tier: 'Level 2 [SAFETY_RESEARCHER_READ_WRITE]',
      defaultKey: 'AUDITOR_SIG_KEY_124A7D',
      description: 'Partial override capabilities. Auditor signatures require Compliance Officer co-signing token co-activation.'
    },
    ANONYMOUS_GUEST: {
      title: 'Anonymous Guest',
      tier: 'Level 1 [DEBARRED_GUEST]',
      defaultKey: '',
      description: 'No override capabilities. All hardware bypass operations strictly locked.'
    }
  };

  const activeMeta = roleMetadata[rbacRole] || roleMetadata.ANONYMOUS_GUEST;

  // Generate a cryptographically secure looking nonce on open
  useEffect(() => {
    if (isOpen) {
      const array = new Uint32Array(2);
      window.crypto.getRandomValues(array);
      const randomNonce = `NONCE_${array[0].toString(16).toUpperCase()}_${array[1].toString(16).toUpperCase()}`;
      setNonce(randomNonce);
      
      // Auto-populate active key helper to guide the user in preview
      setSigningKey(activeMeta.defaultKey);
      setCoSigningKey('');
      setDerivedHash('');
      setStatusLogs([]);
      setIsSuccess(false);
      setErrorText('');
    }
  }, [isOpen, rbacRole]);

  if (!isOpen) return null;

  const handleSimulateHMAC = async () => {
    if (!signingKey) {
      setErrorText('Error: Principal signing code is required.');
      return;
    }

    setErrorText('');
    setIsHashing(true);
    setStatusLogs([
      `[${new Date().toLocaleTimeString()}] INITIATING HSM_SECURE_HANDSHAKE on Port 3000...`,
      `[${new Date().toLocaleTimeString()}] PULLING ENTROPY CHANNELS FOR NONCE: ${nonce}...`,
    ]);

    // Simulate hashing logs nicely
    await new Promise(resolve => setTimeout(resolve, 600));
    setStatusLogs(prev => [
      ...prev,
      `[${new Date().toLocaleTimeString()}] PIN_KEY_EXCHANGE: Accessing credentials for principal role "${activeMeta.title}"...`,
      `[${new Date().toLocaleTimeString()}] CRYPTONET: Packaging frame: SHA-256 (key + nonce)...`
    ]);

    await new Promise(resolve => setTimeout(resolve, 500));

    // Dynamic checks
    if (rbacRole === 'ANONYMOUS_GUEST') {
      setStatusLogs(prev => [
        ...prev,
        `[${new Date().toLocaleTimeString()}] HSM_ERROR_0x89: Principal lacks Level 2/3 override policy clearance!`,
        `[${new Date().toLocaleTimeString()}] RESET_ABORTED: Verification Failed.`
      ]);
      setErrorText('ACCESS VIOLATION: Anonymous Guests are strictly unauthorized from executing manual bypass operations.');
      setIsHashing(false);
      return;
    }

    if (rbacRole === 'SAFETY_RESEARCHER' && coSigningKey !== 'COMPLIANCE_OFFICER_SIG_KEY_849B3C') {
      setStatusLogs(prev => [
        ...prev,
        `[${new Date().toLocaleTimeString()}] AUDITOR_AUTHORIZED: Auditor key authenticated successfully.`,
        `[${new Date().toLocaleTimeString()}] HSM_WARNING_0x2a: Dual-control constraint triggered. Co-signing key required!`,
        `[${new Date().toLocaleTimeString()}] RESET_ABORTED: Awaiting Compliance Officer endorsement.`
      ]);
      setErrorText('CO-SIGNING REQUIRED: Auditors must procure Compliance Officer authorization co-signing token (COMPLIANCE_OFFICER_SIG_KEY_849B3C) to validate bypass.');
      setIsHashing(false);
      return;
    }

    // Success simulation
    const fakeDigestSource = `${signingKey}:${nonce}:${coSigningKey}`;
    // Simple mock hash using characters
    let hashVal = 0;
    for (let i = 0; i < fakeDigestSource.length; i++) {
      hashVal = (hashVal << 5) - hashVal + fakeDigestSource.charCodeAt(i);
      hashVal |= 0;
    }
    const digest = `HMAC-SHA256:${Math.abs(hashVal).toString(16).toUpperCase().padStart(12, 'D')}_38A${nonce.slice(-6)}`;

    setStatusLogs(prev => [
      ...prev,
      `[${new Date().toLocaleTimeString()}] CO_SIGNER_CHECKSUM: Token matches active profile configuration.`,
      `[${new Date().toLocaleTimeString()}] CERT_ALGORITHM: Signature computation success.`,
      `[${new Date().toLocaleTimeString()}] DIGEST_OUTPUT: ${digest}`,
      `[${new Date().toLocaleTimeString()}] HARDWARE_STATUS: Communicating de-escalation signal to HL7 conduit...`,
      `[${new Date().toLocaleTimeString()}] SUCCESS: Emergency lock is released. Core database returned OK.`
    ]);

    setDerivedHash(digest);
    setIsHashing(false);
    setIsSuccess(true);
  };

  const handleApplyBypassAction = () => {
    onResetSuccess();
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[9999] flex items-center justify-center p-4" id="bypass-verification-modal-wrapper">
      <div 
        className="bg-[#0c0c0e] border-2 border-[#e83d3d] w-full max-w-xl flex flex-col p-5 font-mono text-[#ccc]"
        id="bypass-modal-content"
      >
        {/* Header bar */}
        <div className="flex items-center justify-between border-b border-[#e83d3d]/30 pb-3">
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-[#e83d3d] animate-pulse" />
            <h3 className="text-xs font-bold text-white uppercase tracking-wider">
              Cryptographic Role Verification // HSM_BYPASS
            </h3>
          </div>
          <button 
            type="button" 
            onClick={onClose} 
            className="text-zinc-500 hover:text-white transition cursor-pointer"
            id="close-bypass-modal-btn"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Diagnostic Metadata Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-4">
          <div className="bg-[#050505] border border-[#1f1f23] p-2">
            <span className="text-[8px] text-[#666] uppercase font-bold block">Current Authenticated Client:</span>
            <span className="text-[10px] text-white font-extrabold flex items-center gap-1.5 mt-0.5">
              <span className="h-1.5 w-1.5 rounded-full bg-[#fbbf24] animate-ping"></span>
              {activeMeta.title}
            </span>
            <span className="text-[8px] text-[#888] font-mono mt-1 block leading-tight">
              {activeMeta.tier}
            </span>
          </div>

          <div className="bg-[#050505] border border-[#1f1f23] p-2 flex flex-col justify-center">
            <span className="text-[8px] text-[#666] uppercase font-bold block">Integrity Session Nonce (HMAC Challenge):</span>
            <span className="text-[10px] text-[#38bdf8] font-bold font-mono mt-0.5 select-all">
              {nonce || 'PENDING_RANDOM_GENERATION'}
            </span>
          </div>
        </div>

        <div className="bg-[#050505] border-l-2 border-[#fbbf24] p-3 text-[10px] text-[#aaa] mt-3 leading-normal">
          <p className="font-bold text-white uppercase text-[9px] mb-1 flex items-center gap-1">
            <AlertTriangle className="h-3 w-3 text-[#fbbf24]" />
            Regulatory Compliance Override Protocol
          </p>
          {activeMeta.description}
        </div>

        {/* Inputs */}
        <div className="flex flex-col gap-3.5 mt-4">
          <div>
            <div className="flex justify-between items-center mb-1 text-[9px]">
              <span className="text-zinc-500 font-bold uppercase">Principal Private Signing Key</span>
              {rbacRole !== 'ANONYMOUS_GUEST' && (
                <button
                  type="button"
                  onClick={() => setSigningKey(activeMeta.defaultKey)}
                  className="text-[#fbbf24] hover:underline font-extrabold cursor-pointer"
                >
                  [Autofill My Token]
                </button>
              )}
            </div>
            <div className="relative">
              <Key className="absolute left-2.5 top-2 h-3.5 w-3.5 text-zinc-600" />
              <input
                type="text"
                value={signingKey}
                onChange={(e) => setSigningKey(e.target.value)}
                disabled={rbacRole === 'ANONYMOUS_GUEST' || isSuccess}
                placeholder="PROCURING_HSM_PRINCIPAL_KEY..."
                className="w-full bg-[#050505] text-white text-[11px] font-mono border border-[#1f1f23] pl-8 pr-3 py-1.5 focus:outline-none focus:border-[#fbbf24] disabled:opacity-50"
              />
            </div>
          </div>

          {/* Co-Signing Section for SAFETY_RESEARCHER (Auditor) */}
          {rbacRole === 'SAFETY_RESEARCHER' && (
            <div className="bg-[#121c24]/30 border border-[#38bdf8]/20 p-2.5">
              <div className="flex justify-between items-center mb-1 text-[9px]">
                <span className="text-[#38bdf8] font-bold uppercase flex items-center gap-1">
                  Compliance Officer Endorsement Token (Co-Signing Required)
                </span>
                <button
                  type="button"
                  onClick={() => setCoSigningKey('COMPLIANCE_OFFICER_SIG_KEY_849B3C')}
                  className="text-[#38bdf8] hover:underline font-extrabold cursor-pointer text-[8px]"
                >
                  [Procure Supervisor Sign-off Key]
                </button>
              </div>
              <div className="relative">
                <Lock className="absolute left-2.5 top-2 h-3.5 w-3.5 text-[#38bdf8]/40" />
                <input
                  type="text"
                  value={coSigningKey}
                  onChange={(e) => setCoSigningKey(e.target.value)}
                  disabled={isSuccess}
                  placeholder="Enter Level 3 Co-Signing private token keys. e.g. COMPLIANCE_OFFICER_SIG_KEY_849B3C"
                  className="w-full bg-[#050505] text-[#38bdf8] text-[11px] font-mono border border-[#38bdf8]/30 pl-8 pr-3 py-1.5 focus:outline-none focus:border-[#38bdf8]"
                />
              </div>
            </div>
          )}

          {errorText && (
            <div className="bg-[#1a0f10] border border-[#e83d3d]/50 p-2 text-[9px] text-[#e83d3d] font-bold uppercase leading-tight">
              {errorText}
            </div>
          )}
        </div>

        {/* Terminal logs panel */}
        <div className="flex flex-col gap-1 mt-4 border border-[#1f1f23] bg-[#050505] p-3 text-[10px] font-mono relative overflow-hidden min-h-[140px] max-h-[140px] overflow-y-auto">
          <div className="flex items-center justify-between text-[8px] text-[#666] border-b border-[#1f1f23] pb-1 uppercase tracking-wider mb-1.5">
            <span className="flex items-center gap-1">
              <Terminal className="h-3 w-3" />
              HSM SECURE SHELL SYSTEM LOGS
            </span>
            <span>SYSTEM_COUPLING : ACTIVE</span>
          </div>

          {statusLogs.length === 0 && (
            <span className="text-zinc-600 italic">No operations queued. Awaiting keys verification payload submission...</span>
          )}

          {statusLogs.map((log, idx) => (
            <div key={idx} className="text-[#00ff41] leading-tight font-mono text-[9px]">
              {log}
            </div>
          ))}

          {isHashing && (
            <div className="flex items-center gap-1.5 text-[#fbbf24] text-[9px] font-bold mt-1">
              <RefreshCw className="h-3 w-3 animate-spin" />
              SOLVING CRYPTOGRAPHIC CORRELATIONS CHANNELS...
            </div>
          )}
        </div>

        {/* Action Panel Buttons */}
        <div className="mt-5 flex gap-2 border-t border-[#1f1f23] pt-4 justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 bg-[#121214] hover:bg-zinc-800 text-[#ccc] font-bold text-[10px] uppercase border border-zinc-700 cursor-pointer"
          >
            CANCEL_BYPASS
          </button>

          {!isSuccess ? (
            <button
              type="button"
              onClick={handleSimulateHMAC}
              disabled={isHashing}
              className="px-3 py-1.5 bg-[#fbbf24] hover:bg-amber-400 text-black font-extrabold text-[10px] uppercase flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Key className="h-3.5 w-3.5" />
              GENERATE_HMAC_SIGNATURE
            </button>
          ) : (
            <button
              type="button"
              onClick={handleApplyBypassAction}
              className="px-4 py-1.5 bg-[#00ff41] hover:bg-[#20ff5c] text-black font-extrabold text-[10px] uppercase flex items-center gap-1.5 animate-bounce cursor-pointer"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              COMPOSE_HARDWARE_RESET
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
