'use client';

import { useState, useRef } from 'react';
import { Check, Pipette } from 'lucide-react';

const PRESET_COLORS = [
  '#ef4444', '#dc2626', '#b91c1c',
  '#f97316', '#ea580c', '#c2410c',
  '#f59e0b', '#d97706', '#b45309',
  '#eab308', '#ca8a04', '#a16207',
  '#84cc16', '#65a30d', '#4d7c0f',
  '#22c55e', '#16a34a', '#15803d',
  '#10b981', '#059669', '#047857',
  '#14b8a6', '#0d9488', '#0f766e',
  '#06b6d4', '#0891b2', '#0e7490',
  '#0ea5e9', '#0284c7', '#0369a1',
  '#3b82f6', '#2563eb', '#1d4ed8',
  '#6366f1', '#4f46e5', '#4338ca',
  '#8b5cf6', '#7c3aed', '#6d28d9',
  '#a855f7', '#9333ea', '#7e22ce',
  '#d946ef', '#c026d3', '#a21caf',
  '#ec4899', '#db2777', '#be185d',
  '#f43f5e', '#e11d48', '#be123c',
  '#78716c', '#64748b', '#475569',
  '#334155', '#1e293b', '#0f172a',
];

interface ColorPaletteProps {
  value: string;
  onChange: (color: string) => void;
}

export default function ColorPalette({ value, onChange }: ColorPaletteProps) {
  const [showCustom, setShowCustom] = useState(false);
  const colorInputRef = useRef<HTMLInputElement>(null);

  const handleNativePickerClick = () => {
    colorInputRef.current?.click();
  };

  const handleNativeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onChange(e.target.value);
  };

  const isCustomColor = value && !PRESET_COLORS.includes(value);

  return (
    <div>
      {/* Preset swatches */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(9, 1fr)',
          gap: '5px',
          padding: '10px',
          backgroundColor: '#f8fafc',
          borderRadius: '8px',
          border: '1px solid #e2e8f0',
        }}
      >
        {PRESET_COLORS.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => onChange(c)}
            style={{
              width: '100%',
              aspectRatio: '1',
              minWidth: '24px',
              minHeight: '24px',
              borderRadius: '5px',
              backgroundColor: c,
              border:
                value === c
                  ? '2.5px solid #0a0f1a'
                  : '1.5px solid transparent',
              cursor: 'pointer',
              transition: 'all 0.12s ease',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              outline: 'none',
              boxShadow:
                value === c
                  ? '0 0 0 2px #fff, 0 0 0 4px #0a0f1a'
                  : '0 1px 2px rgba(0,0,0,0.08)',
            }}
            onMouseEnter={(e) => {
              if (value !== c) {
                e.currentTarget.style.transform = 'scale(1.15)';
                e.currentTarget.style.zIndex = '1';
              }
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'scale(1)';
              e.currentTarget.style.zIndex = '0';
            }}
          >
            {value === c && (
              <Check size={12} color="#ffffff" strokeWidth={3} />
            )}
          </button>
        ))}
      </div>

      {/* Custom color picker row */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          marginTop: '10px',
          padding: '10px 12px',
          backgroundColor: '#f8fafc',
          borderRadius: '8px',
          border: '1px solid #e2e8f0',
        }}
      >
        {/* Native color input (hidden, triggered by button) */}
        <input
          ref={colorInputRef}
          type="color"
          value={value || '#3b82f6'}
          onChange={handleNativeChange}
          style={{
            position: 'absolute',
            opacity: 0,
            width: 0,
            height: 0,
            overflow: 'hidden',
          }}
        />

        {/* Custom picker button */}
        <button
          type="button"
          onClick={handleNativePickerClick}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            padding: '7px 14px',
            borderRadius: '6px',
            border: '1px solid #cbd5e1',
            backgroundColor: '#ffffff',
            fontSize: '12px',
            fontWeight: '600',
            color: '#1e293b',
            cursor: 'pointer',
            transition: 'all 0.15s',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = '#f1f5f9';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = '#ffffff';
          }}
        >
          <Pipette size={13} color="#64748b" />
          Custom Color
        </button>

        {/* Preview */}
        {value && (
          <>
            <div
              style={{
                width: '28px',
                height: '28px',
                borderRadius: '6px',
                backgroundColor: value,
                border: '1px solid rgba(0,0,0,0.1)',
                flexShrink: 0,
                boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
              }}
            />
            <span
              style={{
                fontSize: '12px',
                fontWeight: '600',
                color: '#64748b',
                fontFamily: 'monospace',
              }}
            >
              {value}
            </span>
            {isCustomColor && (
              <span
                style={{
                  fontSize: '10px',
                  fontWeight: '600',
                  color: '#8b5cf6',
                  padding: '2px 6px',
                  backgroundColor: '#ede9fe',
                  borderRadius: '4px',
                }}
              >
                Custom
              </span>
            )}
          </>
        )}

        {/* Clear */}
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            style={{
              fontSize: '11px',
              fontWeight: '600',
              color: '#dc2626',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              padding: '4px 8px',
              borderRadius: '4px',
              marginLeft: 'auto',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = '#fee2e2';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = 'transparent';
            }}
          >
            Clear
          </button>
        )}
      </div>
    </div>
  );
}