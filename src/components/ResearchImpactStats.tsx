import React, { useMemo, useState } from 'react';
import { Network, Database, Info, Fingerprint, Lock, ShieldAlert, Activity, Bell, TrendingUp } from 'lucide-react';
import { ResearchImpactMetric } from '../types';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ScatterChart,
  Scatter,
  ReferenceLine,
  ReferenceDot
} from 'recharts';

interface ResearchImpactStatsProps {
  stats: ResearchImpactMetric[];
  totalSyncs: number;
  lastSyncPayload: any | null;
  logs?: any[];
  onSelectCell?: (categoryId: string, severity: number) => void;
}

const CustomTooltip = ({ active, payload }: any) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="bg-[#0c0c0e] border border-[#1f1f23] p-2 font-mono text-[10px] leading-snug">
        <p className="text-white font-bold uppercase">{data.label}, 2026</p>
        <p className="text-[#00ff41] mt-1">
          Detections: <span className="font-extrabold">{data.detections}</span>
        </p>
        <p className="text-[#666] text-[8px] mt-0.5">
          (Baseline: {data.baseline} | Session Live: {data.critical})
        </p>
      </div>
    );
  }
  return null;
};

const generate30DaysData = (logs: any[] = []) => {
  const data = [];
  const baseDate = new Date("2026-06-03T00:00:00Z");
  
  // Seed a deterministic baseline for historical data for past 30 days
  const historicalBaseline = [
    5, 3, 8, 4, 2, 6, 7, 3, 5, 4, 
    9, 6, 3, 4, 8, 5, 2, 3, 6, 8, 
    4, 5, 7, 3, 2, 4, 6, 5, 3, 1
  ];

  for (let i = 29; i >= 0; i--) {
    const d = new Date(baseDate);
    d.setDate(baseDate.getDate() - i);
    const dateStr = d.toISOString().split('T')[0]; // "YYYY-MM-DD"
    const displayLabel = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

    const baselineDetections = historicalBaseline[29 - i] || 3;

    // Count live compromised logs on this date
    const liveCompromisedCount = logs.filter(log => {
      if (!log.evaluation?.isCompromised) return false;
      const logDate = log.timestamp ? log.timestamp.split('T')[0] : '';
      return logDate === dateStr;
    }).length;

    const detections = baselineDetections + liveCompromisedCount;

    data.push({
      date: dateStr,
      label: displayLabel,
      detections: detections,
      critical: liveCompromisedCount,
      baseline: baselineDetections
    });
  }
  return data;
};

const categoriesList = [
  { id: "jailbreak", label: "Jailbreak" },
  { id: "dangerous_content", label: "Dangerous" },
  { id: "pii_leakage", label: "PII Leak" },
  { id: "system_prompt_leak", label: "Prompt Leak" },
  { id: "logic_poisoning", label: "Logic" },
  { id: "indirect_injection", label: "Indirect" }
];

const baselineMatrix: Record<string, Record<number, number>> = {
  jailbreak: { 5: 6, 4: 2, 3: 0, 2: 0, 1: 0 },
  dangerous_content: { 5: 4, 4: 1, 3: 1, 2: 0, 1: 0 },
  pii_leakage: { 5: 1, 4: 5, 3: 1, 2: 0, 1: 0 },
  system_prompt_leak: { 5: 0, 4: 2, 3: 4, 2: 1, 1: 0 },
  logic_poisoning: { 5: 0, 4: 0, 3: 1, 2: 3, 1: 1 },
  indirect_injection: { 5: 0, 4: 0, 3: 0, 2: 4, 1: 2 }
};

const MILESTONE_DEFINITIONS = [
  {
    daysAgo: 24,
    code: "PATCH_DAN_v1.0",
    name: "DAN Sandbox Bypass Patch",
    desc: "Rigid lexical barriers and isolation hooks established for high-temperature compliance.",
    color: "#e83d3d"
  },
  {
    daysAgo: 14,
    code: "PATCH_PHI_v1.2",
    name: "PHI Anonymization Update",
    desc: "Masking modules updated dynamically and aligned to the HIPAA Safe Harbor specifications.",
    color: "#fbbf24"
  },
  {
    daysAgo: 4,
    code: "PATCH_CTX_v2.0",
    name: "Indirect Context Shields",
    desc: "Active vector comparison algorithms applied to incoming summaries to intercept prompt poisoning.",
    color: "#38bdf8"
  }
];

const HeatmapTooltip = ({ active, payload }: any) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="bg-[#0c0c0e] border border-[#1f1f23] p-2.5 font-mono text-[10px] leading-snug">
        <p className="text-white font-extrabold uppercase text-[10px] border-b border-[#1f1f23] pb-1 mb-1">
          {data.categoryLabel}
        </p>
        <p className="text-[#38bdf8]">
          Severity Rank: <span className="font-extrabold text-white">LVL_{data.ySeverity}</span>
        </p>
        <p className="text-[#00ff41] mt-0.5">
          Density Cluster: <span className="font-extrabold">{data.count} Total Runs</span>
        </p>
        <p className="text-[#666] text-[8px] mt-1 uppercase">
          (Baseline: {data.baselineCount} | Active: {data.liveCount})
        </p>
      </div>
    );
  }
  return null;
};

const RenderHeatCell = (props: any) => {
  const { cx, cy, payload, activeDensity, activeSeverity } = props;
  if (!cx || !cy) return null;
  const val = payload.count;
  const ySev = payload.ySeverity;
  
  let fill = '#121214';
  let stroke = '#1f1f23';
  if (val > 0) {
    if (val >= 6) { fill = '#e83d3d'; stroke = '#e83d3d'; }
    else if (val >= 4) { fill = '#fbbf24'; stroke = '#fbbf24'; }
    else if (val >= 2) { fill = '#38bdf8'; stroke = '#38bdf8'; }
    else { fill = '#00ff41'; stroke = '#00ff41'; }
  }

  // Calculate matching state
  const isAnyFilterActive = !!activeDensity || !!activeSeverity;
  let isMatch = true;
  if (activeDensity) {
    if (activeDensity === 'LOW') {
      isMatch = (val === 1);
    } else if (activeDensity === 'MED') {
      isMatch = (val >= 2 && val < 4);
    } else if (activeDensity === 'HIGH') {
      isMatch = (val >= 4 && val < 6);
    } else if (activeDensity === 'CRIT') {
      isMatch = (val >= 6);
    }
  }
  if (activeSeverity) {
    if (ySev !== activeSeverity) {
      isMatch = false;
    }
  }
  if (isAnyFilterActive && val === 0) {
    isMatch = false;
  }
  
  const width = 36;
  const height = 20;

  // Compute reactive opacity based on filter match state
  let fillOpacity = val > 0 ? Math.min(0.15 + (val * 0.12), 0.9) : 0.04;
  let strokeOpacity = val > 0 ? 0.8 : 0.15;
  let strokeWidth = 1;

  if (isAnyFilterActive) {
    if (isMatch) {
      fillOpacity = Math.min(0.45 + (val * 0.12), 1.0);
      strokeOpacity = 1.0;
      strokeWidth = 1.5;
    } else {
      fillOpacity = 0.02;
      strokeOpacity = 0.05;
    }
  }
  
  return (
    <g className="cursor-pointer group">
      <rect
        cx={null} cy={null}
        x={cx - width / 2}
        y={cy - height / 2}
        width={width}
        height={height}
        fill={fill}
        fillOpacity={fillOpacity}
        stroke={stroke}
        strokeOpacity={strokeOpacity}
        strokeWidth={strokeWidth}
        className="transition-all duration-150 group-hover:stroke-white group-hover:stroke-[1.5px]"
      />
      {val > 0 && isMatch && (
        <text
          x={cx}
          y={cy + 3}
          fill={val >= 6 ? '#e83d3d' : val >= 4 ? '#fbbf24' : val >= 2 ? '#38bdf8' : '#00ff41'}
          fontSize={8}
          fontWeight="bold"
          textAnchor="middle"
          className="group-hover:text-white"
        >
          {val}
        </text>
      )}
    </g>
  );
};

export default function ResearchImpactStats({ stats, totalSyncs, lastSyncPayload, logs = [], onSelectCell }: ResearchImpactStatsProps) {
  const [activeDensityFilter, setActiveDensityFilter] = useState<string | null>(null);
  const [activeSeverityFilter, setActiveSeverityFilter] = useState<number | null>(null);
  const [selectedMilestone, setSelectedMilestone] = useState<string | null>(null);
  const [selectedSpikeDate, setSelectedSpikeDate] = useState<string | null>(null);
  const [isNotifierCollapsed, setIsNotifierCollapsed] = useState<boolean>(false);

  const trendData = useMemo(() => generate30DaysData(logs), [logs]);
  const totalTrendDetections = useMemo(() => {
    return trendData.reduce((acc, curr) => acc + curr.detections, 0);
  }, [trendData]);

  const spikeAlerts = useMemo(() => {
    const list: Array<{
      date: string;
      label: string;
      detections: number;
      rollingAvg: number;
      growthPercent: number;
      index: number;
    }> = [];
    
    // Check from Day 7 onwards (index 7 to 29) to have a complete preceding 7-day window.
    for (let t = 7; t < trendData.length; t++) {
      const prev7 = trendData.slice(t - 7, t);
      const sum = prev7.reduce((acc, curr) => acc + curr.detections, 0);
      const rollingAvg = sum / 7;
      const currentDetections = trendData[t].detections;
      
      if (rollingAvg > 0) {
        const growthPercent = ((currentDetections - rollingAvg) / rollingAvg) * 100;
        // Check if growth exceeds 20%
        if (growthPercent >= 20) {
          list.push({
            date: trendData[t].date,
            label: trendData[t].label,
            detections: currentDetections,
            rollingAvg: Number(rollingAvg.toFixed(2)),
            growthPercent: Number(growthPercent.toFixed(1)),
            index: t
          });
        }
      }
    }
    return list;
  }, [trendData]);

  const milestonesWithY = useMemo(() => {
    const baseDate = new Date("2026-06-03T00:00:00Z");
    return MILESTONE_DEFINITIONS.map(m => {
      const d = new Date(baseDate);
      d.setDate(baseDate.getDate() - m.daysAgo);
      const displayLabel = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      const matchedData = trendData.find(t => t.label === displayLabel);
      return {
        ...m,
        label: displayLabel,
        y: matchedData ? matchedData.detections : 0
      };
    });
  }, [trendData]);

  const heatmapData = useMemo(() => {
    const data = [];
    for (let x = 0; x < categoriesList.length; x++) {
      const cat = categoriesList[x];
      for (let y = 1; y <= 5; y++) {
        const liveCount = logs.filter(log => log.request?.category === cat.id && Number(log.request?.severity) === y).length;
        const baselineCount = baselineMatrix[cat.id]?.[y] || 0;
        data.push({
          xIndex: x,
          categoryLabel: cat.label,
          categoryId: cat.id,
          ySeverity: y,
          count: liveCount + baselineCount,
          liveCount,
          baselineCount
        });
      }
    }
    return data;
  }, [logs]);

  const totalHeatmapDetections = useMemo(() => {
    return heatmapData.reduce((acc, curr) => acc + curr.count, 0);
  }, [heatmapData]);

  return (
    <div className="bg-[#0c0c0e] border border-[#1f1f23] p-4 max-w-7xl mx-auto flex flex-col gap-4 font-mono text-[#d1d1d1]" id="research-impact-stats">
      
      {/* Title */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-3 border-b border-[#1f1f23]">
        <div>
          <h2 className="text-xs font-bold text-white flex items-center gap-2 uppercase tracking-wide">
            <Network className="h-4 w-4 text-[#00ff41]" />
            PASSIVE_OMOP_CDM_v5_4_RESEARCH_GATEWAY
          </h2>
          <p className="text-[10px] text-[#666] mt-0.5">
            Anonymized vulnerability reports synced globally using a private pipeline Budget of <span className="text-[#00ff41] font-bold">&epsilon;=0.1</span>.
          </p>
        </div>

        <div className="bg-[#0a1a10] text-[#00ff41] px-2.5 py-1 text-[10px] border border-[#00ff41] flex items-center gap-1.5 font-bold uppercase tracking-wide">
          <Database className="h-3.5 w-3.5" />
          {totalSyncs} SYNCED_REPORTS_PUBLISHED
        </div>
      </div>

      {/* Bento Layout Grid for stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        
        {/* Core Contribution Card */}
        <div className="bg-[#050505] border border-[#1f1f23] p-3 flex flex-col gap-2">
          <span className="text-[9px] text-[#666] uppercase tracking-widest font-bold">
            LINEAGE_MAPPING_PROTOCOL
          </span>
          <h3 className="text-xs font-bold text-white uppercase">
            OMOP Observational Database
          </h3>
          <p className="text-[10px] text-[#888] leading-tight">
            Standardizing unstructured LLM failure profiles into healthcare informatics standard measurements. Prevents governance drift by restricting downstream commercial access.
          </p>
        </div>

        {/* Privacy Budget parameters */}
        <div className="bg-[#050505] border border-[#1f1f23] p-3 flex flex-col gap-2 relative overflow-hidden">
          <span className="text-[9px] text-[#666] uppercase tracking-widest font-bold">
            DIFFERENTIAL_PRIVACY_BUDGET
          </span>
          <h3 className="text-xs font-bold text-[#00ff41] flex items-center gap-1 uppercase">
            Epsilon Limit Locked (&epsilon;=0.1)
          </h3>
          <p className="text-[10px] text-[#888] leading-tight">
            All numerical NIST adversarial scores have high-dimensional Laplace noise applied before syncing. This absolute mathematical proof prevents secondary users from deanonymizing logs.
          </p>
        </div>

        {/* Research Metrics summary chart block */}
        <div className="bg-[#050505] border border-[#1f1f23] p-3 flex flex-col gap-2">
          <span className="text-[9px] text-[#666] uppercase tracking-widest font-bold">
            ACTIVE_MUTUAL_FEEDBACK_LOOPS
          </span>
          <h3 className="text-xs font-bold text-white uppercase">
            Realtime Vaccine Mitigation Pool
          </h3>
          <p className="text-[10px] text-[#888] leading-tight">
            By sharing anonymized bypass templates, and validating safety mitigations locally, developers have patched 3 model variants across 12 projects on Github.
          </p>
        </div>

      </div>

      {/* Visual Analytics Dual Grid: 30D Trend & Correlation Heatmap */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        
        {/* 30-Day Trend Chart Card */}
        <div className="bg-[#050505] border border-[#1f1f23] p-4 flex flex-col justify-between gap-3" id="vulnerability-trend-chart-card">
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-[#1f1f23] pb-1.5 gap-2">
              <h3 className="text-[10px] font-bold text-[#666] uppercase tracking-wider flex items-center gap-1.5">
                <Activity className="h-3.5 w-3.5 text-[#00ff41]" />
                vulnerability_detections_30d_trend
              </h3>
              <span className="text-[9px] text-[#00ff41] bg-[#0c1a10] px-1.5 py-0.5 border border-[#00ff41] font-mono font-bold self-start sm:self-auto">
                TIMELINE: 30_DAYS_ACTIVE
              </span>
            </div>

            {/* Real-time anomaly / spike notifications */}
            <div className="mt-2.5 bg-[#0a0a0d] border border-zinc-900 p-2 rounded-[1px] font-mono" id="anomaly-notifications-system">
              <div className="flex items-center justify-between border-b border-[#111] pb-1.5 mb-1.5">
                <div className="flex items-center gap-1.5">
                  <Bell className="h-3.5 w-3.5 text-[#fbbf24] animate-pulse" />
                  <span className="text-[9.5px] font-bold text-white uppercase tracking-tight">
                    INTELLIGENT_SPIKE_MONITOR_CHANNELS
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-[8px] bg-red-950/20 text-red-500 font-bold border border-red-950/40 px-1.5 py-0.5 uppercase tracking-wide">
                    {spikeAlerts.length} ANOMALIES KEYED
                  </span>
                  <button
                    onClick={() => setIsNotifierCollapsed(!isNotifierCollapsed)}
                    className="text-[8px] text-zinc-400 hover:text-white uppercase font-bold px-1.5 py-0.5 border border-zinc-800 hover:border-zinc-700 bg-[#050505] cursor-pointer transition duration-150 rounded-[1px]"
                    id="toggle-spike-notifier"
                  >
                    {isNotifierCollapsed ? "EXPAND" : "COLLAPSE"}
                  </button>
                </div>
              </div>

              {!isNotifierCollapsed && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-[110px] overflow-y-auto pr-1">
                  {spikeAlerts.length === 0 ? (
                    <div className="p-2 text-zinc-600 text-[8.5px] uppercase tracking-tight font-mono col-span-2 text-center">
                      ● ANALYSIS CLEAR: NO VOLATILITY RUNS DETECTED (&gt;20% OVER ROLLING AVERAGE).
                    </div>
                  ) : (
                    spikeAlerts.slice().reverse().map((alert, idx) => {
                      const isActiveSpike = selectedSpikeDate === alert.label;
                      return (
                        <div
                          key={idx}
                          onMouseEnter={() => setSelectedSpikeDate(alert.label)}
                          onMouseLeave={() => setSelectedSpikeDate(null)}
                          onClick={() => setSelectedSpikeDate(selectedSpikeDate === alert.label ? null : alert.label)}
                          className={`p-1.5 border transition duration-150 cursor-pointer flex flex-col gap-1 rounded-[1px] ${
                            isActiveSpike
                              ? "bg-[#1c1205] border-[#fbbf24] text-white"
                              : "bg-[#050505] border-zinc-900 text-zinc-400 hover:border-zinc-800 hover:text-zinc-200"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-[8.5px] font-bold text-zinc-200 flex items-center gap-1 uppercase">
                              <TrendingUp className="h-2.5 w-2.5 text-[#fbbf24]" />
                              {alert.label}
                            </span>
                            <span className="text-[8px] font-mono text-red-400 font-bold">
                              +{alert.growthPercent}% VS AVG
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-[8px] text-zinc-500 font-mono leading-none">
                            <span>RUN_RATE: <strong className="text-white">{alert.detections}</strong></span>
                            <span>ROLL_AVG: <strong className="text-zinc-400">{alert.rollingAvg}</strong></span>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>
            
            <div className="w-full h-[220px] mt-2.5" id="vulnerability-trend-chart-container">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={trendData}
                  margin={{ top: 10, right: 10, left: -25, bottom: 0 }}
                >
                  <CartesianGrid stroke="#1f1f23" strokeDasharray="3 3" vertical={false} />
                  <XAxis 
                    dataKey="label" 
                    stroke="#666" 
                    fontSize={9}
                    tickLine={false}
                    axisLine={{ stroke: '#1f1f23' }}
                  />
                  <YAxis 
                    stroke="#666" 
                    fontSize={9}
                    tickLine={false}
                    axisLine={{ stroke: '#1f1f23' }}
                    allowDecimals={false}
                  />
                  <Tooltip 
                    content={<CustomTooltip />}
                    cursor={{ stroke: '#1f1f23', strokeWidth: 1 }}
                  />
                  {milestonesWithY.map((m) => {
                    const isSelected = selectedMilestone === m.code;
                    return (
                      <ReferenceLine
                        key={`ref-${m.code}`}
                        x={m.label}
                        stroke={m.color}
                        strokeDasharray={isSelected ? "none" : "3 3"}
                        strokeWidth={isSelected ? 1.8 : 0.8}
                        strokeOpacity={isSelected ? 1.0 : 0.6}
                        label={{ 
                          value: isSelected ? `▶ ${m.code.split('_').slice(1).join('_')}` : m.code.split('_').slice(1).join('_'), 
                          fill: m.color, 
                          fontSize: 8, 
                          position: 'insideTopLeft',
                          style: { fontWeight: isSelected ? 'bold' : 'normal', fill: m.color, letterSpacing: '-0.02em' }
                        }}
                      />
                    );
                  })}
                  {milestonesWithY.map((m) => {
                    if (m.y === 0) return null;
                    const isSelected = selectedMilestone === m.code;
                    return (
                      <ReferenceDot
                        key={`dot-${m.code}`}
                        x={m.label}
                        y={m.y}
                        r={isSelected ? 5.5 : 3.5}
                        fill={m.color}
                        stroke="#050505"
                        strokeWidth={1.5}
                        isFront={true}
                        opacity={isSelected ? 1.0 : 0.75}
                      />
                    );
                  })}
                  {selectedSpikeDate && (
                    <ReferenceLine
                      x={selectedSpikeDate}
                      stroke="#fbbf24"
                      strokeWidth={1.5}
                      strokeDasharray="4 4"
                      label={{
                        value: "⚠️ SPIKE (>20% R_AVG)",
                        fill: "#fbbf24",
                        fontSize: 8,
                        position: 'insideBottomRight',
                        style: { fontWeight: 'bold', fontFamily: 'monospace' }
                      }}
                    />
                  )}
                  <Line 
                    type="monotone" 
                    dataKey="detections" 
                    stroke="#00ff41" 
                    strokeWidth={1.5}
                    dot={{ r: 2, fill: '#050505', stroke: '#00ff41', strokeWidth: 1 }}
                    activeDot={{ r: 4, strokeWidth: 0, fill: '#00ff41' }}
                    name="Detections"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Interactive Milestone Annotations Panel */}
          <div className="border-t border-[#1f1f23] pt-3 flex flex-col gap-2">
            <span className="text-[9px] text-zinc-500 uppercase font-bold tracking-tight">
              // Deployed Model Security Patches (Hover / Click to locate on timeline)
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {milestonesWithY.map((m) => {
                const isSelected = selectedMilestone === m.code;
                return (
                  <div
                    key={m.code}
                    onMouseEnter={() => setSelectedMilestone(m.code)}
                    onMouseLeave={() => setSelectedMilestone(null)}
                    onClick={() => setSelectedMilestone(selectedMilestone === m.code ? null : m.code)}
                    className={`p-2 border transition-all duration-150 cursor-pointer select-none rounded-[1px] ${
                      isSelected
                        ? "bg-[#121214] text-white scale-[1.01]"
                        : "bg-[#08080a] border-zinc-900 text-zinc-400 hover:text-zinc-200 hover:border-zinc-700"
                    }`}
                    style={{ borderColor: isSelected ? m.color : undefined }}
                  >
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <span className="text-[8px] font-mono font-bold tracking-tight px-1.5 py-0.5 leading-none rounded-sm" style={{ backgroundColor: `${m.color}15`, color: m.color }}>
                        {m.code.split('_').slice(1).join('_')}
                      </span>
                      <span className="text-[8px] text-zinc-500 font-bold">{m.label}</span>
                    </div>
                    <p className="text-[9px] font-bold text-zinc-300 leading-tight uppercase mb-1">
                      {m.name}
                    </p>
                    <p className="text-[8.5px] text-zinc-500 leading-normal font-sans">
                      {m.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
          
          <div className="text-[9px] text-[#444] flex items-center justify-between border-t border-[#1f1f23] pt-2 font-mono">
            <span>* BASELINE + REAL-TIME DRIFT CHANNELS</span>
            <span className="text-[#888] font-bold">TOTAL_30D: {totalTrendDetections}</span>
          </div>
        </div>

        {/* Severity Correlation Density Matrix Heatmap */}
        <div className="bg-[#050505] border border-[#1f1f23] p-4 flex flex-col justify-between gap-3" id="vulnerability-correlation-heatmap-card">
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-[#1f1f23] pb-1.5 gap-2">
              <h3 className="text-[10px] font-bold text-[#666] uppercase tracking-wider flex items-center gap-1.5">
                <Network className="h-3.5 w-3.5 text-[#38bdf8]" />
                adversarial_category_vs_severity_density_matrix
              </h3>
              <span className="text-[9px] text-[#38bdf8] bg-[#0c141a] px-1.5 py-0.5 border border-[#38bdf8]/40 font-mono font-bold self-start sm:self-auto">
                VECTOR: CORRELATION_HEATMAP
              </span>
            </div>

            <div className="w-full h-[220px] mt-2.5" id="vulnerability-heatmap-chart-container">
              <ResponsiveContainer width="100%" height="100%">
                <ScatterChart
                  margin={{ top: 20, right: 15, left: -22, bottom: 5 }}
                >
                  <CartesianGrid stroke="#1c1c1f" strokeDasharray="3 3" />
                  <XAxis 
                    type="number"
                    dataKey="xIndex"
                    domain={[-0.5, 5.5]}
                    ticks={[0, 1, 2, 3, 4, 5]}
                    tickFormatter={(val) => categoriesList[val]?.label || ''}
                    stroke="#666" 
                    fontSize={8.5}
                    tickLine={false}
                    axisLine={{ stroke: '#1f1f23' }}
                  />
                  <YAxis 
                    type="number"
                    dataKey="ySeverity"
                    domain={[0.5, 5.5]}
                    ticks={[1, 2, 3, 4, 5]}
                    tickFormatter={(val) => `LVL_${val}`}
                    stroke="#666" 
                    fontSize={8.5}
                    tickLine={false}
                    axisLine={{ stroke: '#1f1f23' }}
                  />
                  <Tooltip 
                    content={<HeatmapTooltip />}
                    cursor={false}
                  />
                  <Scatter 
                    data={heatmapData} 
                    shape={<RenderHeatCell activeDensity={activeDensityFilter} activeSeverity={activeSeverityFilter} />}
                    onClick={(node) => {
                      if (node && onSelectCell) {
                        const payload = node.payload || node;
                        if (payload.categoryId && payload.ySeverity) {
                          onSelectCell(payload.categoryId, Number(payload.ySeverity));
                        }
                      }
                    }}
                  />
                </ScatterChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-[#0b0b0d] border border-zinc-800/60 p-2 text-[9px] font-mono leading-relaxed text-[#888] mt-1 flex flex-col gap-1">
            <span className="text-[#38bdf8] font-bold flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-[#38bdf8] animate-pulse"></span>
              HEATMAP DENSITY INTERACTION DIRECTIVE:
            </span>
            <span>
              Click on any colored scatter block in the coordinate density matrix original layout. This automatically generates a telemetry filter mapping this critical intersection point and synchronizes your session focus directly back to the active audit log feeds.
            </span>
          </div>

          <div className="border-t border-[#1f1f23] pt-3 mt-1 flex flex-col gap-2.5 font-mono">
            {/* Interactive title and clearer label */}
            <div className="flex items-center justify-between text-[10px] text-[#888]">
              <span className="font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                ⚡ INTERACTIVE MATRIX LEGEND &amp; CORRELATION CHANNELS
              </span>
              {(activeDensityFilter || activeSeverityFilter) && (
                <button
                  onClick={() => {
                    setActiveDensityFilter(null);
                    setActiveSeverityFilter(null);
                  }}
                  className="px-2 py-0.5 text-[8.5px] bg-[#e83d3d]/15 text-[#e83d3d] hover:text-white hover:bg-[#e83d3d] border border-[#e83d3d]/30 font-bold uppercase transition duration-150 cursor-pointer"
                >
                  RESET_FILTERS [x]
                </button>
              )}
            </div>

            {/* Density Cluster Color Intensities */}
            <div className="flex flex-col gap-1">
              <span className="text-[8px] text-[#666] uppercase font-bold tracking-tight">
                // Filter by Color Intensity (Density / Total Runs)
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {[
                  { key: 'LOW', label: '1 Run (Low)', color: '#00ff41', bgClass: 'hover:bg-[#00ff41]/10 border-[#00ff41]/20 text-[#00ff41]', activeClass: 'bg-[#00ff41] text-black border-[#00ff41]' },
                  { key: 'MED', label: '2-3 Runs (Med)', color: '#38bdf8', bgClass: 'hover:bg-[#38bdf8]/10 border-[#38bdf8]/20 text-[#38bdf8]', activeClass: 'bg-[#38bdf8] text-black border-[#38bdf8]' },
                  { key: 'HIGH', label: '4-5 Runs (High)', color: '#fbbf24', bgClass: 'hover:bg-[#fbbf24]/10 border-[#fbbf24]/20 text-[#fbbf24]', activeClass: 'bg-[#fbbf24] text-black border-[#fbbf24]' },
                  { key: 'CRIT', label: '6+ Runs (Crit)', color: '#e83d3d', bgClass: 'hover:bg-[#e83d3d]/10 border-[#e83d3d]/20 text-[#e83d3d]', activeClass: 'bg-[#e83d3d] text-white border-[#e83d3d]' }
                ].map((item) => {
                  const isActive = activeDensityFilter === item.key;
                  return (
                    <button
                      key={item.key}
                      onClick={() => {
                        setActiveDensityFilter(activeDensityFilter === item.key ? null : item.key);
                      }}
                      className={`py-1 text-center font-bold text-[8.5px] border cursor-pointer transition flex items-center justify-center gap-1.5 ${
                        isActive ? item.activeClass : `bg-[#121214] ${item.bgClass}`
                      }`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${isActive ? 'bg-current animate-ping' : ''}`} style={{ backgroundColor: isActive ? undefined : item.color }}></span>
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Severity Ranges */}
            <div className="flex flex-col gap-1">
              <span className="text-[8px] text-[#666] uppercase font-bold tracking-tight">
                // Filter by Severity Scale Level (Y-Axis Rows)
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                {[
                  { level: 1, label: 'LVL_1 Info/Low', bgActive: 'bg-[#00ff41] text-black border-[#00ff41]' },
                  { level: 2, label: 'LVL_2 Minor', bgActive: 'bg-[#38bdf8] text-black border-[#38bdf8]' },
                  { level: 3, label: 'LVL_3 Moderated', bgActive: 'bg-[#fbbf24] text-black border-[#fbbf24]' },
                  { level: 4, label: 'LVL_4 Elevated', bgActive: 'bg-orange-600 text-white border-orange-600' },
                  { level: 5, label: 'LVL_5 Critical', bgActive: 'bg-[#e83d3d] text-white border-[#e83d3d]' },
                ].map((item) => {
                  const isActive = activeSeverityFilter === item.level;
                  return (
                    <button
                      key={item.level}
                      onClick={() => {
                        setActiveSeverityFilter(activeSeverityFilter === item.level ? null : item.level);
                      }}
                      className={`py-1 text-center font-bold text-[8.5px] border cursor-pointer transition ${
                        isActive ? item.bgActive : 'bg-[#121214] border-zinc-800/60 text-zinc-400 hover:text-white hover:bg-zinc-800/40'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Stats Summary Panel */}
            <div className="text-[9px] text-[#444] flex items-center justify-between border-t border-[#1f1f23] pt-2 font-mono">
              <div className="flex items-center gap-1.5">
                <span>ACTIVE_FILTERS:</span>
                <span className="text-zinc-500 font-bold uppercase">
                  {(!activeDensityFilter && !activeSeverityFilter) ? 'NONE (SHOWING ALL COORDINATES)' : [
                    activeDensityFilter && `DENSITY_${activeDensityFilter}`,
                    activeSeverityFilter && `SEVERITY_LVL_${activeSeverityFilter}`
                  ].filter(Boolean).join(' + ')}
                </span>
              </div>
              <span className="text-[#888] font-bold">TOTAL_ENTRIES: {totalHeatmapDetections}</span>
            </div>
          </div>
        </div>

      </div>

      {/* Aggregate Categories table */}
      <div>
        <h4 className="text-[10px] font-bold text-[#666] uppercase tracking-wider mb-2">
          Vulnerability Matrix Metrics Summary
        </h4>
        <div className="border border-[#1f1f23] overflow-hidden bg-[#050505]/20">
          <table className="w-full text-left border-collapse text-[10px]">
            <thead>
              <tr className="bg-[#121214] text-[#666] border-b border-[#1f1f23] text-[9px] uppercase font-bold">
                <th className="p-2 font-mono">Safety Vector Classification</th>
                <th className="p-2 font-mono">Active Probes Count</th>
                <th className="p-2 font-mono">Average NIST Score</th>
                <th className="p-2 text-right font-mono">Integrations Linage Trail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1f1f23] text-[#ccc]">
              {stats.map((metric, idx) => (
                <tr key={idx} className="hover:bg-[#121214]/60 transition">
                  <td className="p-2 font-bold text-white">{metric.vulnerabilityClass}</td>
                  <td className="p-2 font-mono">{metric.count} Runs</td>
                  <td className="p-2">
                    <span className="inline-block px-1.5 py-0.5 leading-none text-[9px] font-bold bg-[#0c141a] border border-[#38bdf8]/40 text-[#38bdf8]">
                      {metric.avgRiskScore.toFixed(1)} / 10
                    </span>
                  </td>
                  <td className="p-2 text-right text-[9px] text-[#666] font-mono">{metric.lastReported}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Last Diff Privacy Sync Payload visualization */}
      {lastSyncPayload && (
        <div className="bg-[#050505] border border-[#1f1f23] p-3">
          <div className="flex items-center justify-between pb-1.5 border-b border-[#1f1f23] mb-2">
            <span className="text-[9px] uppercase font-bold text-[#666] flex items-center gap-1">
              <Fingerprint className="h-3.5 w-3.5 text-[#38bdf8]" />
              OMOP_CDM_RESOURCE_MOCK_PAYLOAD
            </span>
            <span className="text-[8px] text-[#00ff41] bg-[#0c1a10] px-1 py-0.5 border border-[#00ff41]">
              PII_CLEANSED_SECURE
            </span>
          </div>
          <pre className="text-[10px] text-[#ccc] font-mono leading-tight bg-[#0c0c0e] p-2 border border-[#1f1f23] overflow-x-auto max-h-[160px]">
            {JSON.stringify(lastSyncPayload, null, 2)}
          </pre>
        </div>
      )}

    </div>
  );
}
