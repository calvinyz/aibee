import { FormConfig } from '../generic/types';
import { Project } from '@/lib/db/schema';

export const projectFormConfig: FormConfig<Project> = {
  title: 'Project',
  fields: [
    {
      key: 'title',
      label: 'Project Title',
      type: 'text',
      required: true,
      placeholder: 'Enter project title...',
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
      placeholder: 'Enter project description...',
      rows: 4,
      validation: (value: string) => {
        if (value && value.length > 500) {
          return 'Description must be less than 500 characters';
        }
        return null;
      }
    },
    {
      key: 'isPublic',
      label: 'Make Public',
      type: 'checkbox',
      description: 'Allow other users to view this project'
    }
  ],
  validation: (data: Project) => {
    const errors: Record<string, string> = {};

    // Add any form-level validation if needed

    return errors;
  }
};