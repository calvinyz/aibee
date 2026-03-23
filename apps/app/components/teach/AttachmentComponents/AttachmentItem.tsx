"use client";

import { ChevronUp, ChevronDown, X, GripVertical, BookOpen, Rocket, ClipboardList } from "lucide-react";

export interface AttachmentItem {
  id: string;
  type: 'material' | 'project' | 'assignment';
  title: string;
  description?: string | null;
  displayOrder: number;
  metadata?: {
    url?: string;
    materialType?: string;
    dueDate?: string;
    responseType?: string;
    instructions?: string;
    jsonData?: object;
  };
}

interface AttachmentItemProps {
  item: AttachmentItem;
  index: number;
  total: number;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onRemove: () => void;
  isDragging?: boolean;
  dragHandleRef?: React.RefObject<HTMLDivElement>;
}

const typeIcons = {
  material: <BookOpen className="w-5 h-5" />,
  project: <Rocket className="w-5 h-5" />,
  assignment: <ClipboardList className="w-5 h-5" />
};

const typeColors = {
  material: "bg-blue-50 border-blue-200",
  project: "bg-green-50 border-green-200",
  assignment: "bg-orange-50 border-orange-200"
};

export default function AttachmentItem({
  item,
  index,
  total,
  onMoveUp,
  onMoveDown,
  onRemove,
  isDragging = false,
  dragHandleRef
}: AttachmentItemProps) {
  const getItemDetails = () => {
    switch (item.type) {
      case 'material':
        return {
          subtitle: item.metadata?.materialType || 'Material',
          details: item.metadata?.url ? 'External resource' : 'Internal content'
        };
      case 'project':
        return {
          subtitle: 'Project',
          details: 'Interactive workspace'
        };
      case 'assignment':
        return {
          subtitle: item.metadata?.responseType ? `${item.metadata.responseType} response` : 'Assignment',
          details: item.metadata?.dueDate ? `Due: ${new Date(item.metadata.dueDate).toLocaleDateString()}` : 'No due date'
        };
      default:
        return { subtitle: '', details: '' };
    }
  };

  const { subtitle, details } = getItemDetails();

  return (
    <div
      className={`
        relative border rounded-lg transition-all duration-200
        ${typeColors[item.type]}
        ${isDragging ? 'shadow-lg rotate-2 scale-105' : 'hover:shadow-sm'}
      `}
    >
      <div className="flex items-center p-3 space-x-3">
        {/* Drag Handle */}
        <div
          ref={dragHandleRef}
          className="cursor-grab active:cursor-grabbing text-gray-400 hover:text-gray-600"
        >
          <GripVertical className="w-4 h-4" />
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start space-x-2">
            <span className="text-gray-500 flex-shrink-0">{typeIcons[item.type]}</span>
            <div className="flex-1 min-w-0">
              <h4 className="font-medium text-gray-900 truncate">
                {item.title}
              </h4>
              <p className="text-sm text-gray-600">
                {subtitle}
              </p>
              {item.description && (
                <p className="text-xs text-gray-500 mt-1 line-clamp-2">
                  {item.description}
                </p>
              )}
              {details && (
                <p className="text-xs text-gray-400 mt-1">
                  {details}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Reorder Controls */}
        <div className="flex flex-col space-y-1">
          <button
            onClick={onMoveUp}
            disabled={index === 0}
            className={`
              p-1 rounded transition-colors
              ${index === 0
                ? 'text-gray-300 cursor-not-allowed'
                : 'text-gray-600 hover:text-gray-900 hover:bg-white'
              }
            `}
            title="Move up"
          >
            <ChevronUp className="w-4 h-4" />
          </button>
          <button
            onClick={onMoveDown}
            disabled={index === total - 1}
            className={`
              p-1 rounded transition-colors
              ${index === total - 1
                ? 'text-gray-300 cursor-not-allowed'
                : 'text-gray-600 hover:text-gray-900 hover:bg-white'
              }
            `}
            title="Move down"
          >
            <ChevronDown className="w-4 h-4" />
          </button>
        </div>

        {/* Remove Button */}
        <button
          onClick={onRemove}
          className="p-1 text-red-400 hover:text-red-600 hover:bg-white rounded transition-colors"
          title="Remove"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Order Indicator */}
      <div className="absolute -top-2 -left-2 bg-white border border-gray-300 rounded-full w-6 h-6 flex items-center justify-center text-xs font-semibold text-gray-600">
        {index + 1}
      </div>
    </div>
  );
}