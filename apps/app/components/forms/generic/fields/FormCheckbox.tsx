'use client';

import { FormFieldProps } from '../types';

export default function FormCheckbox({ field, value, onChange, error, disabled }: FormFieldProps) {
  return (
    <div className="flex items-center space-x-3">
      <input
        type="checkbox"
        checked={!!value}
        onChange={(e) => onChange(e.target.checked)}
        disabled={disabled}
        className={`h-4 w-4 rounded transition-colors ${
          error
            ? 'text-red-600 border-red-300 focus:ring-red-200'
            : 'text-blue-600 border-gray-300 focus:ring-blue-200'
        } ${
          disabled
            ? 'bg-gray-50 cursor-not-allowed'
            : 'bg-white focus:ring-2'
        }`}
      />
      <span className={`text-sm ${disabled ? 'text-gray-500' : 'text-gray-700'}`}>
        {field.label}
      </span>
    </div>
  );
}