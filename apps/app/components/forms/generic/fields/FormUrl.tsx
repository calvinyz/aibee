'use client';

import { FormFieldProps } from '../types';

export default function FormUrl({ field, value, onChange, error, disabled }: FormFieldProps) {
  const validateUrl = (url: string) => {
    if (!url) return true; // Allow empty URLs if not required
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  };

  const isValidUrl = validateUrl(value);

  return (
    <div className="space-y-1">
      <input
        type="url"
        value={value || ''}
        onChange={(e) => onChange(e.target.value)}
        placeholder={field.placeholder || "https://example.com"}
        disabled={disabled}
        className={`w-full px-3 py-2 border rounded-lg transition-colors ${
          error || (!isValidUrl && value)
            ? 'border-red-300 focus:border-red-500 focus:ring-red-200'
            : 'border-gray-300 focus:border-blue-500 focus:ring-blue-200'
        } ${
          disabled
            ? 'bg-gray-50 text-gray-500 cursor-not-allowed'
            : 'bg-white text-gray-900 focus:ring-2'
        }`}
      />
      {value && !isValidUrl && (
        <p className="text-xs text-red-600">Please enter a valid URL</p>
      )}
    </div>
  );
}