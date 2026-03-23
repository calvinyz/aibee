export interface FormFieldConfig {
  key: string;
  label: string;
  type: 'text' | 'textarea' | 'select' | 'checkbox' | 'url' | 'date';
  required?: boolean;
  options?: { value: string; label: string }[]; // for select fields
  placeholder?: string;
  validation?: (value: any) => string | null;
  description?: string; // help text
  conditional?: (data: any) => boolean; // show field conditionally
  rows?: number; // for textarea fields
}

export interface FormConfig<T> {
  title: string;
  fields: FormFieldConfig[];
  validation?: (data: T) => Record<string, string>; // form-level validation
}

export interface DataFormProps<T> {
  mode: 'display' | 'create' | 'edit';
  config: FormConfig<T>;
  data?: T;
  onDataChange?: (data: Partial<T>, isValid: boolean) => void;
  loading?: boolean;
  className?: string;
}

export interface FormFieldProps {
  field: FormFieldConfig;
  value: any;
  onChange: (value: any) => void;
  error?: string;
  disabled?: boolean;
}