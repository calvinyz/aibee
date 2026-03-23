import { FormConfig } from '../generic/types';
import { UserMaterial } from '@/lib/db/schema';

export const materialFormConfig: FormConfig<UserMaterial> = {
  title: 'Material',
  fields: [
    {
      key: 'title',
      label: 'Title',
      type: 'text',
      required: true,
      placeholder: 'Enter material title...',
      validation: (value: string) => {
        if (value && value.length > 100) {
          return 'Title must be less than 100 characters';
        }
        return null;
      }
    },
    {
      key: 'description',
      label: 'Description',
      type: 'textarea',
      placeholder: 'Describe this material...',
      rows: 3,
      validation: (value: string) => {
        if (value && value.length > 500) {
          return 'Description must be less than 500 characters';
        }
        return null;
      }
    },
    {
      key: 'type',
      label: 'Type',
      type: 'select',
      required: true,
      options: [
        { value: 'video', label: 'Video' },
        { value: 'image', label: 'Image' },
        { value: 'web_link', label: 'Web Link' },
        { value: 'document', label: 'Document' }
      ]
    },
    {
      key: 'url',
      label: 'URL',
      type: 'url',
      placeholder: 'https://example.com',
      conditional: (data: any) => data.type && data.type !== 'document',
      validation: (value: string) => {
        if (!value) return null;
        try {
          new URL(value);
          return null;
        } catch {
          return 'Please enter a valid URL';
        }
      }
    },
    {
      key: 'content',
      label: 'Content',
      type: 'textarea',
      placeholder: 'Enter the document content...',
      rows: 8,
      conditional: (data: any) => data.type === 'document',
      validation: (value: string) => {
        if (value && value.length > 10000) {
          return 'Content must be less than 10,000 characters';
        }
        return null;
      }
    },
    {
      key: 'isPublic',
      label: 'Make Public',
      type: 'checkbox',
      description: 'Allow other users to view this material'
    }
  ],
  validation: (data: UserMaterial) => {
    const errors: Record<string, string> = {};

    // Ensure either URL or content is provided based on type
    if (data.type && data.type !== 'document' && !data.url) {
      errors.url = 'URL is required for this material type';
    }

    if (data.type === 'document' && !data.content) {
      errors.content = 'Content is required for document type';
    }

    return errors;
  }
};