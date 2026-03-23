"use client";

import { useState, useEffect } from "react";
import { Calendar, Globe, Lock, Clock, ExternalLink, FileText, Code2, GraduationCap, BookOpen, Rocket, ClipboardList, Tag } from "lucide-react";
import { type AttachmentItem } from "./AttachmentComponents/AttachmentItem";

export interface TutorialWithAttachments {
  id: string;
  title: string;
  description: string;
  tags: string[] | null;
  isPublic: boolean;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  attachments: AttachmentItem[];
}

interface TutorialDisplayViewProps {
  tutorialId: string;
  onEdit: () => void;
  onDelete: () => void;
  onOpenInWorkspace?: (tutorialId: string) => void;
  readonly?: boolean; // Hide edit/delete buttons for students
}

const typeIcons = {
  material: <BookOpen className="w-6 h-6" />,
  project: <Rocket className="w-6 h-6" />,
  assignment: <ClipboardList className="w-6 h-6" />
};

const typeLabels = {
  material: "Material",
  project: "Project",
  assignment: "Assignment"
};

export default function TutorialDisplayView({
  tutorialId,
  onEdit,
  onDelete,
  onOpenInWorkspace,
  readonly = false
}: TutorialDisplayViewProps) {
  const [tutorial, setTutorial] = useState<TutorialWithAttachments | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchTutorial = async () => {
      try {
        setLoading(true);
        const response = await fetch(`/api/tutorials/${tutorialId}?includeAttachments=true`);

        if (!response.ok) {
          throw new Error('Failed to fetch tutorial');
        }

        const data = await response.json();
        setTutorial(data.tutorial);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred');
      } finally {
        setLoading(false);
      }
    };

    if (tutorialId) {
      fetchTutorial();
    }
  }, [tutorialId]);

  const getAttachmentIcon = (type: string, metadata?: any) => {
    switch (type) {
      case 'material':
        if (metadata?.url) return <ExternalLink className="w-4 h-4" />;
        return <FileText className="w-4 h-4" />;
      case 'project':
        return <Code2 className="w-4 h-4" />;
      case 'assignment':
        return <FileText className="w-4 h-4" />;
      default:
        return <FileText className="w-4 h-4" />;
    }
  };

  const getAttachmentSubtitle = (attachment: AttachmentItem) => {
    switch (attachment.type) {
      case 'material':
        return attachment.metadata?.materialType || 'Material';
      case 'project':
        return 'Interactive Project';
      case 'assignment':
        return attachment.metadata?.responseType ?
          `${attachment.metadata.responseType} response` :
          'Assignment';
      default:
        return '';
    }
  };

  const getAttachmentDetails = (attachment: AttachmentItem) => {
    switch (attachment.type) {
      case 'material':
        return attachment.metadata?.url ? 'External resource' : 'Internal content';
      case 'project':
        return 'Click to open in workspace';
      case 'assignment':
        return attachment.metadata?.dueDate ?
          `Due: ${new Date(attachment.metadata.dueDate).toLocaleDateString()}` :
          'No due date set';
      default:
        return '';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-8">
        <p className="text-red-600">Error: {error}</p>
      </div>
    );
  }

  if (!tutorial) {
    return (
      <div className="text-center py-8">
        <p className="text-gray-500">Tutorial not found</p>
      </div>
    );
  }

  return (
    <div className="bg-white">
      <div className="p-6">
        {/* Header */}
        <article>
        <header className="mb-8">
          <div className="flex justify-between items-start mb-4">
            <div className="flex-1">
              <div className="flex items-center space-x-3 mb-3">
                <GraduationCap className="w-10 h-10 text-gray-600" />
                <h1 className="text-3xl font-bold text-gray-900">{tutorial.title}</h1>
              </div>
              <p className="text-lg text-gray-600 leading-relaxed mb-4">
                {tutorial.description}
              </p>
              {/* Tags */}
              {tutorial.tags && tutorial.tags.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-6">
                  {tutorial.tags.map((tag, index) => (
                    <span
                      key={index}
                      className="inline-flex items-center px-3 py-1 bg-blue-100 text-blue-800 text-sm rounded-full"
                    >
                      <Tag className="w-3 h-3" /> {tag}
                    </span>
                  ))}
                </div>
              )}
            </div>

          </div>
        </header>

        {/* Divider */}
        <div className="border-b-2 border-gray-200 mb-8"></div>

        {/* Tutorial Content */}
        <section>
          {tutorial.attachments.length === 0 ? (
            <div className="text-center py-8 bg-gray-50 rounded-lg">
              <p className="text-gray-500">No content attached to this tutorial.</p>
            </div>
          ) : (
            <div className="space-y-6">
              {tutorial.attachments.map((attachment, index) => (
                <div
                  key={`${attachment.type}-${attachment.id}-${index}`}
                  className="bg-gray-50 border border-gray-200 rounded-lg p-6"
                >
                  {/* Step Header */}
                  <div className="flex items-start space-x-4 mb-4">
                    <div className="flex-shrink-0">
                      <div className="bg-white border-2 border-blue-500 rounded-full w-8 h-8 flex items-center justify-center text-sm font-semibold text-blue-600">
                        {index + 1}
                      </div>
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <span className="text-gray-600">{typeIcons[attachment.type]}</span>
                        <h3 className="text-xl font-semibold text-gray-900">
                          {attachment.title}
                        </h3>
                        <span className="inline-flex items-center px-2 py-1 bg-blue-100 text-blue-700 text-xs font-medium rounded-full">
                          {getAttachmentIcon(attachment.type, attachment.metadata)}
                          <span className="ml-1">{typeLabels[attachment.type]}</span>
                        </span>
                      </div>

                      {/* Description */}
                      {attachment.description && (
                        <p className="text-gray-600 mb-3 leading-relaxed">
                          {attachment.description}
                        </p>
                      )}

                      {/* Subtitle and Details */}
                      <div className="text-sm text-gray-500 space-y-1">
                        <p className="font-medium">{getAttachmentSubtitle(attachment)}</p>
                        <p>{getAttachmentDetails(attachment)}</p>
                      </div>

                      {/* Special Content for Different Types */}
                      {attachment.type === 'material' && attachment.metadata?.url && (
                        <div className="mt-3">
                          <a
                            href={attachment.metadata.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center text-blue-600 hover:text-blue-800 text-sm"
                          >
                            <ExternalLink className="w-4 h-4 mr-1" />
                            Open Resource
                          </a>
                        </div>
                      )}

                      {attachment.type === 'assignment' && attachment.metadata?.instructions && (
                        <div className="mt-3 p-3 bg-orange-50 border border-orange-200 rounded-lg">
                          <h4 className="font-medium text-orange-900 mb-1">Instructions:</h4>
                          <p className="text-sm text-orange-800">
                            {attachment.metadata.instructions}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

        </section>
      </article>
      </div>
    </div>
  );
}