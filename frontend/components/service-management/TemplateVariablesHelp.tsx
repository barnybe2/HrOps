'use client';

import { useState, useEffect } from 'react';
import {
  Info,
  Copy,
  Check,
  Loader2,
  Code,
  Repeat,
  ChevronDown,
  ChevronRight,
  Edit3,
  GripVertical,
} from 'lucide-react';
import {
  getTemplateVariables,
  type TemplateVariable,
} from '@/services/document-generator.service';

interface TemplateVariablesHelpProps {
  serviceTypeCode: string;
}

const sourceConfig: Record<
  string,
  { label: string; color: string; bg: string; border: string }
> = {
  employee: { label: 'Employee', color: '#1d4ed8', bg: '#dbeafe', border: '#93c5fd' },
  organization: { label: 'Organization', color: '#7c3aed', bg: '#ede9fe', border: '#c4b5fd' },
  document: { label: 'Document', color: '#059669', bg: '#dcfce7', border: '#86efac' },
  computed: { label: 'Computed', color: '#d97706', bg: '#fef3c7', border: '#fcd34d' },
  compensation: { label: 'Compensation', color: '#dc2626', bg: '#fee2e2', border: '#fca5a5' },
  position_history: { label: 'Position History', color: '#0891b2', bg: '#cffafe', border: '#67e8f9' },
  user_input: { label: 'User Input', color: '#4338ca', bg: '#e0e7ff', border: '#a5b4fc' },
};

interface LoopGroup {
  key: string;
  label: string;
  description: string;
  loopSyntax: string;
  variables: TemplateVariable[];
}

export default function TemplateVariablesHelp({ serviceTypeCode }: TemplateVariablesHelpProps) {
  const [variables, setVariables] = useState<TemplateVariable[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [activeSource, setActiveSource] = useState<string>('all');
  const [expandedLoops, setExpandedLoops] = useState<Set<string>>(new Set());
  const [loopGroups, setLoopGroups] = useState<LoopGroup[]>([]);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const data = await getTemplateVariables(serviceTypeCode);
        setVariables(data);

        const loopKeys = [...new Set(data.filter((v) => v.loopKey).map((v) => v.loopKey as string))];
        const groups: LoopGroup[] = loopKeys.map((lk) => ({
          key: lk,
          label: lk === 'position_history_list' ? 'Position History (Loop)'
            : lk === 'compensation_history_list' ? 'Compensation History (Loop)' : lk,
          description: lk === 'position_history_list'
            ? 'Repeats for each position record from employee_position_history table'
            : 'Repeats for each compensation record from employee_compensation table',
          loopSyntax: `{{#${lk}}}\n  ...variables inside here...\n{{/${lk}}}`,
          variables: data.filter((v) => v.loopKey === lk),
        }));
        setLoopGroups(groups);
      } catch (error) {
        console.error('Failed to load variables:', error);
      } finally {
        setLoading(false);
      }
    };
    if (serviceTypeCode) load();
  }, [serviceTypeCode]);

  const handleCopy = (key: string) => {
    navigator.clipboard.writeText(`{{${key}}}`);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleCopyLoop = (loopKey: string, vars: TemplateVariable[]) => {
    const snippet = `{{#${loopKey}}}\n${vars.slice(0, 4).map((v) => `  {{${v.key}}}`).join('\n')}\n{{/${loopKey}}}`;
    navigator.clipboard.writeText(snippet);
    setCopiedKey(`loop_${loopKey}`);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const flatVars = variables.filter((v) => !v.loopKey);
  const groupedVariables = flatVars.reduce((acc, v) => {
    if (!acc[v.source]) acc[v.source] = [];
    acc[v.source].push(v);
    return acc;
  }, {} as Record<string, TemplateVariable[]>);

  const filteredVars = activeSource === 'all' ? flatVars : (groupedVariables[activeSource] || []);

  if (loading) {
    return (
      <div style={{ padding: '20px', textAlign: 'center' }}>
        <Loader2 size={24} style={{ animation: 'spin 1s linear infinite', color: '#64748b' }} />
        <style>{`@keyframes spin { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }`}</style>
      </div>
    );
  }

  return (
    <div style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '20px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
        <Info size={18} style={{ color: '#1d4ed8' }} />
        <h4 style={{ margin: 0, fontSize: '14px', fontWeight: '700', color: '#0f172a' }}>
          Available Template Variables
        </h4>
      </div>
      <p style={{ fontSize: '12px', color: '#64748b', marginBottom: '16px' }}>
        These placeholders are replaced with actual data when generating documents. Click to copy.
      </p>

      {/* Loop Groups */}
      {loopGroups.length > 0 && (
        <div style={{ marginBottom: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '10px' }}>
            <Repeat size={14} style={{ color: '#0891b2' }} />
            <h5 style={{ margin: 0, fontSize: '12px', fontWeight: '700', color: '#0891b2', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Loop / Repeating Sections
            </h5>
          </div>

          {loopGroups.map((grp) => {
            const isExpanded = expandedLoops.has(grp.key);
            return (
              <div key={grp.key} style={{ border: '1px solid #67e8f9', borderRadius: '10px', marginBottom: '10px', overflow: 'hidden', backgroundColor: '#ffffff' }}>
                <div
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px', backgroundColor: '#cffafe', cursor: 'pointer' }}
                  onClick={() => {
                    const next = new Set(expandedLoops);
                    isExpanded ? next.delete(grp.key) : next.add(grp.key);
                    setExpandedLoops(next);
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Repeat size={13} style={{ color: '#0891b2' }} />
                    <span style={{ fontSize: '12px', fontWeight: '700', color: '#0891b2' }}>{grp.label}</span>
                    <span style={{ fontSize: '10px', color: '#0e7490', backgroundColor: '#a5f3fc', padding: '1px 6px', borderRadius: '4px', fontWeight: '600' }}>
                      {grp.variables.length} vars
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button
                      onClick={(e) => { e.stopPropagation(); handleCopyLoop(grp.key, grp.variables); }}
                      style={{
                        display: 'flex', alignItems: 'center', gap: '4px',
                        padding: '3px 8px', borderRadius: '5px', border: 'none',
                        backgroundColor: '#0891b2', color: '#ffffff',
                        fontSize: '10px', fontWeight: '700', cursor: 'pointer',
                      }}
                    >
                      {copiedKey === `loop_${grp.key}` ? <Check size={9} /> : <Copy size={9} />}
                      Copy Loop
                    </button>
                    {isExpanded ? <ChevronDown size={14} style={{ color: '#0891b2' }} /> : <ChevronRight size={14} style={{ color: '#0891b2' }} />}
                  </div>
                </div>

                <div style={{ padding: '8px 14px', backgroundColor: '#f0fdff', borderBottom: '1px solid #a5f3fc' }}>
                  <p style={{ margin: '0 0 4px 0', fontSize: '10px', color: '#64748b' }}>{grp.description}</p>
                  <code style={{ fontSize: '10px', color: '#0e7490', whiteSpace: 'pre', display: 'block' }}>{grp.loopSyntax}</code>
                </div>

                {isExpanded && (
                  <div style={{ padding: '10px 14px', display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {grp.variables.map((v) => (
                      <button
                        key={v.key}
                        onClick={() => handleCopy(v.key)}
                        title={v.description}
                        style={{
                          display: 'inline-flex', alignItems: 'center', gap: '5px',
                          padding: '5px 9px', borderRadius: '6px',
                          backgroundColor: '#f0fdff', border: '1px solid #a5f3fc',
                          fontSize: '10px', fontFamily: 'monospace', fontWeight: '600',
                          color: '#0891b2', cursor: 'pointer', transition: 'all 0.15s ease',
                        }}
                        onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#cffafe'; }}
                        onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#f0fdff'; }}
                      >
                        <GripVertical size={8} style={{ color: '#94a3b8' }} />
                        {`{{${v.key}}}`}
                        {copiedKey === v.key ? <Check size={10} style={{ color: '#16a34a' }} /> : <Copy size={10} style={{ color: '#94a3b8' }} />}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Source Filter */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '14px' }}>
        <button
          onClick={() => setActiveSource('all')}
          style={{
            padding: '4px 10px', borderRadius: '5px', fontSize: '10px', fontWeight: '700',
            border: 'none', cursor: 'pointer',
            backgroundColor: activeSource === 'all' ? '#0a0f1a' : '#e2e8f0',
            color: activeSource === 'all' ? '#ffffff' : '#475569',
          }}
        >
          All ({flatVars.length})
        </button>
        {Object.entries(sourceConfig).map(([key, cfg]) => {
          if (!groupedVariables[key]) return null;
          return (
            <button
              key={key}
              onClick={() => setActiveSource(key)}
              style={{
                padding: '4px 10px', borderRadius: '5px', fontSize: '10px', fontWeight: '700',
                border: 'none', cursor: 'pointer',
                backgroundColor: activeSource === key ? '#0a0f1a' : cfg.bg,
                color: activeSource === key ? '#ffffff' : cfg.color,
                transition: 'all 0.2s ease',
              }}
            >
              {cfg.label} ({groupedVariables[key]?.length || 0})
            </button>
          );
        })}
      </div>

      {/* Variables Grid */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '7px', marginBottom: '16px' }}>
        {filteredVars.map((v) => {
          const cfg = sourceConfig[v.source] || sourceConfig.employee;
          return (
            <button
              key={v.key}
              onClick={() => handleCopy(v.key)}
              title={`${v.description}${v.required ? ' (Required)' : ''}\nSource: ${v.field || v.source}`}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: '5px',
                padding: '5px 10px', borderRadius: '6px',
                backgroundColor: v.required ? cfg.bg : '#ffffff',
                border: `1px solid ${v.required ? cfg.border : '#e2e8f0'}`,
                fontSize: '11px', fontFamily: 'monospace', fontWeight: '600',
                color: '#1f2937', cursor: 'pointer', transition: 'all 0.15s ease',
              }}
              onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = cfg.bg; e.currentTarget.style.borderColor = cfg.border; }}
              onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = v.required ? cfg.bg : '#ffffff'; e.currentTarget.style.borderColor = v.required ? cfg.border : '#e2e8f0'; }}
            >
              {v.source === 'user_input' && <Edit3 size={9} style={{ color: cfg.color }} />}
              {`{{${v.key}}}`}
              {v.required && <span style={{ color: '#dc2626', fontSize: '10px' }}>*</span>}
              {copiedKey === v.key ? <Check size={10} style={{ color: '#16a34a' }} /> : <Copy size={10} style={{ color: '#94a3b8' }} />}
            </button>
          );
        })}
      </div>

      {/* Legend */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '14px' }}>
        {Object.entries(sourceConfig).map(([key, cfg]) => (
          <div key={key} style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '10px', color: cfg.color }}>
            <div style={{ width: '8px', height: '8px', borderRadius: '2px', backgroundColor: cfg.bg, border: `1px solid ${cfg.border}` }} />
            {cfg.label}
          </div>
        ))}
      </div>

      {/* Tip */}
      <div style={{ padding: '12px', backgroundColor: '#fffbeb', borderRadius: '8px', border: '1px solid #fde68a' }}>
        <p style={{ margin: 0, fontSize: '11px', color: '#92400e' }}>
          <strong>Tip:</strong> Use <code style={{ backgroundColor: '#fef3c7', padding: '0 3px', borderRadius: '3px' }}>{`{{variable_key}}`}</code> for single values.
          For repeating data use <code style={{ backgroundColor: '#fef3c7', padding: '0 3px', borderRadius: '3px' }}>{`{{#loop_key}}...{{/loop_key}}`}</code>.
          Variables marked <span style={{ color: '#4338ca', fontWeight: '700' }}>User Input</span> are filled by employees at request time.
        </p>
      </div>

      <style>{`@keyframes spin { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }`}</style>
    </div>
  );
}