'use client';

import { FormFieldProps } from '../types';

export default function FormTextarea({ field, value, onChange, error, disabled }: FormFieldProps) {
  return (
    <textarea
      value={value || ''}
      onChange={(e) => onChange(e.target.value)}
      placeholder={field.placeholder}
      disabled={disabled}
      rows={field.rows || 4}
      className={`w-full px-3 py-2 border rounded-lg transition-colors resize-vertical ${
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