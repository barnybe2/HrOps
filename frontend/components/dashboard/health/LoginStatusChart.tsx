'use client';

import { useState, useEffect } from 'react';
import {
  LineChart,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
} from 'recharts';
import type { LoginTrendItem, TrendRange } from '@/types/dashboard.types';

interface Props {
  loginTrend: LoginTrendItem[];
  trendRange?: TrendRange;
  onRangeChange?: (range: TrendRange) => void;
}

const RANGE_OPTIONS: { value: TrendRange; label: string }[] = [
  { value: '7d', label: '7 Days' },
  { value: '30d', label: '30 Days' },
  { value: '90d', label: '90 Days' },
  { value: 'all', label: 'All Time' },
];

export default function LoginStatusChart({
  loginTrend,
  trendRange = '7d',
  onRangeChange,
}: Props) {
  const [chartWidth, setChartWidth] = useState<number>(0);

  useEffect(() => {
    const updateWidth = () => {
      const el = document.getElementById('login-chart-container');
      if (el) {
        setChartWidth(el.offsetWidth);
      }
    };

    updateWidth();
    window.addEventListener('resize', updateWidth);
    const timeout = setTimeout(updateWidth, 100);

    return () => {
      window.removeEventListener('resize', updateWidth);
      clearTimeout(timeout);
    };
  }, [loginTrend]);

  const handleRangeChange = (range: TrendRange) => {
    if (onRangeChange) {
      onRangeChange(range);
    }
  };

  // Format date for display based on range
  const formatXAxisDate = (dateStr: string): string => {
    const date = new Date(dateStr);
    if (trendRange === 'all' || trendRange === '90d') {
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    }
    return date.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric' });
  };

  return (
    <div
      style={{
        borderRadius: '12px',
        border: '1px solid #e2e8f0',
        backgroundColor: '#ffffff',
        padding: '20px',
        boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
      }}
    >
      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '16px',
          paddingBottom: '14px',
          borderBottom: '1px solid #e2e8f0',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div>
          <h2
            style={{
              fontSize: '16px',
              fontWeight: '700',
              color: '#0f172a',
              margin: 0,
            }}
          >
            Login Activity
          </h2>
          <p
            style={{
              fontSize: '12px',
              fontWeight: '500',
              color: '#475569',
              margin: '2px 0 0 0',
            }}
          >
            Successful vs Failed Logins
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          {/* Range Selector */}
          {onRangeChange && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                backgroundColor: '#f1f5f9',
                padding: '4px',
                borderRadius: '8px',
                border: '1px solid #e2e8f0',
              }}
            >
              {RANGE_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  onClick={() => handleRangeChange(option.value)}
                  style={{
                    padding: '4px 10px',
                    fontSize: '11px',
                    fontWeight: '600',
                    borderRadius: '6px',
                    border: 'none',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                    backgroundColor:
                      trendRange === option.value ? '#ffffff' : 'transparent',
                    color:
                      trendRange === option.value ? '#0f172a' : '#64748b',
                    boxShadow:
                      trendRange === option.value
                        ? '0 1px 3px rgba(0,0,0,0.1)'
                        : 'none',
                  }}
                >
                  {option.label}
                </button>
              ))}
            </div>
          )}

          {/* Legend */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              backgroundColor: '#f0f7ff',
              padding: '4px 10px',
              borderRadius: '6px',
              border: '1px solid #e2e8f0',
            }}
          >
            <span
              style={{
                width: '8px',
                height: '8px',
                borderRadius: '9999px',
                backgroundColor: '#2563eb',
                display: 'inline-block',
              }}
            />
            <span
              style={{ fontSize: '11px', fontWeight: '600', color: '#000000' }}
            >
              Successful
            </span>
          </div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              backgroundColor: '#fef2f2',
              padding: '4px 10px',
              borderRadius: '6px',
              border: '1px solid #e2e8f0',
            }}
          >
            <span
              style={{
                width: '8px',
                height: '8px',
                borderRadius: '9999px',
                backgroundColor: '#ef4444',
                display: 'inline-block',
              }}
            />
            <span
              style={{ fontSize: '11px', fontWeight: '600', color: '#000000' }}
            >
              Failed
            </span>
          </div>
        </div>
      </div>

      {/* Chart */}
      <div id="login-chart-container" style={{ width: '100%', height: '280px' }}>
        {chartWidth > 0 && loginTrend && loginTrend.length > 0 ? (
          <LineChart width={chartWidth} height={280} data={loginTrend}>
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="#e2e8f0"
              vertical={false}
            />

            <XAxis
              dataKey="date"
              tick={{ fontSize: 11, fill: '#475569', fontWeight: 500 }}
              axisLine={{ stroke: '#e2e8f0' }}
              tickLine={false}
              tickFormatter={formatXAxisDate}
              interval={trendRange === 'all' || trendRange === '90d' ? 'preserveStartEnd' : 0}
            />

            <YAxis
              tick={{ fontSize: 11, fill: '#475569', fontWeight: 500 }}
              axisLine={{ stroke: '#e2e8f0' }}
              tickLine={false}
              allowDecimals={false}
            />

            <Tooltip
              contentStyle={{
                backgroundColor: '#0f172a',
                border: 'none',
                borderRadius: '8px',
                color: '#ffffff',
                fontSize: '12px',
                fontWeight: '600',
                padding: '8px 12px',
              }}
              labelStyle={{
                color: '#94a3b8',
                fontSize: '10px',
                marginBottom: '4px',
              }}
              itemStyle={{ color: '#ffffff' }}
              labelFormatter={(label: string) =>
                new Date(label).toLocaleDateString('en-US', {
                  weekday: 'long',
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })
              }
            />

            <Line
              type="monotone"
              dataKey="success"
              name="Successful"
              stroke="#2563eb"
              strokeWidth={2}
              dot={{ r: 3, fill: '#2563eb', stroke: '#ffffff', strokeWidth: 2 }}
              activeDot={{
                r: 5,
                fill: '#2563eb',
                stroke: '#ffffff',
                strokeWidth: 2,
              }}
            />

            <Line
              type="monotone"
              dataKey="failed"
              name="Failed"
              stroke="#ef4444"
              strokeWidth={2}
              dot={{ r: 3, fill: '#ef4444', stroke: '#ffffff', strokeWidth: 2 }}
              activeDot={{
                r: 5,
                fill: '#ef4444',
                stroke: '#ffffff',
                strokeWidth: 2,
              }}
            />
          </LineChart>
        ) : (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              height: '100%',
              fontSize: '13px',
              fontWeight: '500',
              color: '#64748b',
            }}
          >
            No login data available
          </div>
        )}
      </div>
    </div>
  );
}