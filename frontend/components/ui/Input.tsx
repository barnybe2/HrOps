import React from 'react';

interface InputProps {
  label: string;
  type?: string;
  placeholder?: string;
  value?: string;
  onChange?: (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => void;
}

export default function Input({
  label,
  type = 'text',
  placeholder,
  value,
  onChange,
}: InputProps) {
  return (
    <div className="space-y-2">
      <label className="text-sm text-white">
        {label}
      </label>

      <input
        type={type}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        className="
          w-full
          rounded-xl
          border
          border-white/10
          bg-white/5
          px-4
          py-3
          text-white
          outline-none
          transition
          placeholder:text-slate-500
          focus:border-blue-500
        "
      />
    </div>
  );
}