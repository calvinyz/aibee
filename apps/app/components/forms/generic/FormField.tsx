'use client';

import { FormFieldConfig, FormFieldProps } from './types';
import FormInput from './fields/FormInput';
import FormTextarea from './fields/FormTextarea';
import FormSelect from './fields/FormSelect';
import FormCheckbox from './fields/FormCheckbox';
import FormUrl from './fields/FormUrl';

interface FormFieldWrapperProps extends FormFieldProps {
  mode: 'display' | 'create' | 'edit';
}

export default function FormField({ field, value, onChange, error, disabled, mode }: FormFieldWrapperProps) {
  const renderField = () => {
    const fieldProps = { field, value, onChange, error, disabled };

    switch (field.type) {
      case 'text':
        return <FormInput {...fieldProps} />;
      case 'textarea':
        return <FormTextarea {...fieldProps} />;
      case 'select':
        return <FormSelect {...fieldProps} />;
      case 'checkbox':
        return <FormCheckbox {...fieldProps} />;
      case 'url':
        return <FormUrl {...fieldProps} />;
      default:
        return <FormInput {...fieldProps} />;
    }
  };

  const renderDisplayValue = () => {
    if (field.type === 'checkbox') {
      return (
        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
          value ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
        }`}>
          {value ? '✓ Yes' : '✗ No'}
        </span>
      );
    }

    if (field.type === 'select' && field.options) {
      const option = field.options.find(opt => opt.value === value);
      return <span className="text-gray-900">{option?.label || value || '-'}</span>;
    }

    if (field.type === 'url' && value) {
      return (
        <a
          href={value}
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 hover:text-blue-800 underline break-all"
        >
          {value}
        </a>
      );
    }

    if (field.type === 'textarea' && value) {
      return <div className="text-gray-900 whitespace-pre-wrap">{value}</div>;
    }

    return <span className="text-gray-900">{value || '-'}</span>;
  };

  // For checkbox fields, we handle the layout differently
  if (field.type === 'checkbox') {
    return (
      <div className="space-y-1">
        {mode === 'display' ? (
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium text-gray-700">
              {field.label}
              {field.required && mode !== 'display' && <span className="text-red-500 ml-1">*</span>}
            </label>
            {renderDisplayValue()}
          </div>
        ) : (
          renderField()
        )}

        {field.description && (
          <p className="text-xs text-gray-500">{field.description}</p>
        )}

        {error && (
          <p className="text-xs text-red-600">{error}</p>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-1">
      <label className="block text-sm font-medium text-gray-700">
        {field.label}
        {field.required && mode !== 'display' && <span className="text-red-500 ml-1">*</span>}
      </label>

      {mode === 'display' ? (
        <div className="min-h-[2.5rem] flex items-start py-2">
          {renderDisplayValue()}
        </div>
      ) : (
        renderField()
      )}

      {field.description && (
        <p className="text-xs text-gray-500">{field.description}</p>
      )}

      {error && (
        <p className="text-xs text-red-600">{error}</p>
      )}
    </div>
  );
}