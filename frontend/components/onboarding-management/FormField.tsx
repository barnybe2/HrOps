// FormField.tsx
'use client';

import { ReactNode } from 'react';
import { AlertCircle } from 'lucide-react';

interface FormFieldProps {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: string;
  required?: boolean;
  children: ReactNode;
  className?: string;
}

export default function FormField({
  label,
  htmlFor,
  error,
  hint,
  required = false,
  children,
  className = '',
}: FormFieldProps) {
  return (
    <div className={`mb-4 ${className}`}>
      <label 
        htmlFor={htmlFor}
        className="block text-xs font-bold text-slate-800 uppercase tracking-wide mb-1.5"
      >
        {label}
        {required && <span className="text-red-500 ml-1">*</span>}
      </label>
      
      <div className="relative">
        {children}
        
        {/* Error indicator on input */}
        {error && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
            <AlertCircle size={16} className="text-red-500" />
          </div>
        )}
      </div>
      
      {/* Hint text */}
      {hint && !error && (
        <p className="mt-1.5 text-[11px] text-slate-500">{hint}</p>
      )}
      
      {/* Error message */}
      {error && (
        <div className="mt-1.5 flex items-start gap-1.5 animate-in slide-in-from-top-1">
          <AlertCircle size={12} className="text-red-500 mt-0.5 flex-shrink-0" />
          <p className="text-[11px] font-medium text-red-600 leading-tight">{error}</p>
        </div>
      )}
    </div>
  );
}

// Input wrapper components for consistent styling
interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: boolean;
}

export function FormInput({ error, className = '', ...props }: InputProps) {
  return (
    <input
      className={`w-full border rounded-lg px-3 py-2.5 text-sm font-medium outline-none transition-all ${
        error 
          ? 'border-red-300 bg-red-50/30 text-red-900 placeholder:text-red-300 focus:border-red-500 focus:ring-2 focus:ring-red-200' 
          : 'border-slate-300 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-200'
      } ${className}`}
      {...props}
    />
  );
}

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  error?: boolean;
}

export function FormSelect({ error, className = '', children, ...props }: SelectProps) {
  return (
    <select
      className={`w-full border rounded-lg px-3 py-2.5 text-sm font-medium outline-none transition-all appearance-none bg-white ${
        error 
          ? 'border-red-300 bg-red-50/30 text-red-900 focus:border-red-500 focus:ring-2 focus:ring-red-200' 
          : 'border-slate-300 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-200'
      } ${className}`}
      {...props}
    >
      {children}
    </select>
  );
}

interface TextAreaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: boolean;
}

export function FormTextArea({ error, className = '', ...props }: TextAreaProps) {
  return (
    <textarea
      className={`w-full border rounded-lg px-3 py-2.5 text-sm font-medium outline-none transition-all resize-none ${
        error 
          ? 'border-red-300 bg-red-50/30 text-red-900 placeholder:text-red-300 focus:border-red-500 focus:ring-2 focus:ring-red-200' 
          : 'border-slate-300 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-200'
      } ${className}`}
      {...props}
    />
  );
}