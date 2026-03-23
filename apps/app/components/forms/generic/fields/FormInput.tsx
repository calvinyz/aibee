'use client';

import { FormFieldProps } from '../types';

export default function FormInput({ field, value, onChange, error, disabled }: FormFieldProps) {
  return (
    <input
      type="text"
      value={value || ''}
      onChange={(e) => onChange(e.target.value)}
      placeholder={field.placeholder}
      disabled={disabled}
      className={`w-full px-3 py-2 border rounded-lg transition-colors ${
        error
          ? 'border-red-300 focus:border-red-500 focus:ring-red-200'
          : 'border-gray-300 focus:border-blue-500 focus:ring-blue-200'
      } ${
        disabled
          ? 'bg-gray-50 text-gray-500 cursor-not-allowed'
          : 'bg-white text-gray-900 focus:ring-2'
      }`}
    />
  );
}