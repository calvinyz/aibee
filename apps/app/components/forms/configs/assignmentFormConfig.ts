import { FormConfig } from '../generic/types';
import { UserAssignment } from '@/lib/db/schema';

export const assignmentFormConfig: FormConfig<UserAssignment> = {
  title: 'Assignment',
  fields: [
    {
      key: 'title',
      label: 'Title',
      type: 'text',
      required: true,
      placeholder: 'Enter assignment title',
      description: 'A clear, descriptive title for your assignment'
    },
    {
      key: 'description',
      label: 'Description',
      type: 'textarea',
      required: false,
      placeholder: 'Brief description of what this assignment covers (optional)',
      description: 'A short summary that helps students understand the assignment purpose',
      rows: 3
    },
    {
      key: 'instructions',
      label: 'Instructions',
      type: 'textarea',
      required: true,
      placeholder: 'Detailed instructions for completing this assignment',
      description: 'Comprehensive instructions that guide students through the assignment',
      rows: 8
    },
    {
      key: 'responseType',
      label: 'Response Type',
      type: 'select',
      required: true,
      options: [
        { value: 'text', label: 'Text Submission' },
        { value: 'project', label: 'Project Submission' }
      ],
      description: 'How students should submit their work'
    },
    {
      key: 'dueDate',
      label: 'Due Date',
      type: 'date',
      required: false,
      description: 'Optional deadline for this assignment'
    },
    {
      key: 'isPublic',
      label: 'Make Public',
      type: 'checkbox',
      required: false,
      description: 'Make this assignment visible to other users'
    }
  ],
  validation: (data: UserAssignment) => {
    const errors: Record<string, string> = {};

    // Validate due date is in the future
    if (data.dueDate) {
      const dueDate = new Date(data.dueDate);
      const now = new Date();
      if (dueDate <= now) {
        errors.dueDate = 'Due date must be in the future';
      }
    }

    // Validate instructions length
    if (data.instructions && data.instructions.length > 5000) {
      errors.instructions = 'Instructions cannot exceed 5000 characters';
    }

    // Validate title length
    if (data.title && data.title.length > 200) {
      errors.title = 'Title cannot exceed 200 characters';
    }

    // Validate description length
    if (data.description && data.description.length > 1000) {
      errors.description = 'Description cannot exceed 1000 characters';
    }

    return errors;
  }
};