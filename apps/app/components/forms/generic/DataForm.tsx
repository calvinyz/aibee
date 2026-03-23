'use client';

import { useState, useEffect } from 'react';
import { DataFormProps } from './types';
import FormField from './FormField';

export default function DataForm<T extends Record<string, any>>({
  mode,
  config,
  data,
  onDataChange,
  loading = false,
  className = '',
}: DataFormProps<T>) {
  const [formData, setFormData] = useState<Partial<T>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Initialize form data
  useEffect(() => {
    if (mode === 'create') {
      // Initialize with default values
      const defaultData: Partial<T> = {};
      config.fields.forEach(field => {
        if (field.type === 'checkbox') {
          defaultData[field.key as keyof T] = false as any;
        }
      });
      setFormData(defaultData);
    } else if (data) {
      setFormData({ ...data });
    }
  }, [mode, data, config]);

  const validateField = (fieldKey: string, value: any) => {
    const field = config.fields.find(f => f.key === fieldKey);
    if (!field) return null;

    // Required field validation
    if (field.required && (!value || (typeof value === 'string' && value.trim() === ''))) {
      return `${field.label} is required`;
    }

    // Custom field validation
    if (field.validation && value) {
      return field.validation(value);
    }

    return null;
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    config.fields.forEach(field => {
      // Skip conditional fields that shouldn't be shown
      if (field.conditional && !field.conditional(formData)) {
        return;
      }

      const error = validateField(field.key, formData[field.key as keyof T]);
      if (error) {
        newErrors[field.key] = error;
      }
    });

    // Form-level validation
    if (config.validation) {
      const formErrors = config.validation(formData as T);
      Object.assign(newErrors, formErrors);
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleFieldChange = (fieldKey: string, value: any) => {
    const newFormData = { ...formData, [fieldKey]: value };
    setFormData(newFormData);

    // Clear field error when user starts typing
    if (errors[fieldKey]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[fieldKey];
        return newErrors;
      });
    }

    // Notify parent of data changes with validation status
    if (onDataChange) {
      const isValid = validateFormData(newFormData);
      onDataChange(newFormData, isValid);
    }
  };

  const validateFormData = (dataToValidate: Partial<T>): boolean => {
    const newErrors: Record<string, string> = {};

    config.fields.forEach(field => {
      // Skip conditional fields that shouldn't be shown
      if (field.conditional && !field.conditional(dataToValidate)) {
        return;
      }

      const error = validateField(field.key, dataToValidate[field.key as keyof T]);
      if (error) {
        newErrors[field.key] = error;
      }
    });

    // Form-level validation
    if (config.validation) {
      const formErrors = config.validation(dataToValidate as T);
      Object.assign(newErrors, formErrors);
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Notify parent of initial data and validation status
  useEffect(() => {
    if (onDataChange) {
      const isValid = validateFormData(formData);
      onDataChange(formData, isValid);
    }
  }, [formData]); // Only run on mount

  const getTitle = () => {
    switch (mode) {
      case 'create':
        return `Create New ${config.title}`;
      case 'edit':
        return `Edit ${config.title}`;
      case 'display':
        return config.title;
      default:
        return config.title;
    }
  };

  return (
    <div className={`bg-white ${className}`}>
      <div className="p-6">
        {/* Header */}
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-gray-900">{getTitle()}</h2>
        </div>

        {/* Form */}
        <div className="space-y-6">
          {config.fields.map(field => {
            // Skip conditional fields that shouldn't be shown
            if (field.conditional && !field.conditional(formData)) {
              return null;
            }

            return (
              <FormField
                key={field.key}
                field={field}
                value={formData[field.key as keyof T]}
                onChange={(value) => handleFieldChange(field.key, value)}
                error={errors[field.key]}
                disabled={mode === 'display' || loading}
                mode={mode}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}