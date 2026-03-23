"use client";

import { useState } from "react";
import AttachmentItem, { type AttachmentItem as AttachmentItemType } from "./AttachmentItem";
import { Trash2, BookOpen, Rocket, ClipboardList } from "lucide-react";

interface AttachmentSequenceListProps {
  attachments: AttachmentItemType[];
  onReorder: (attachments: AttachmentItemType[]) => void;
  onRemove: (index: number) => void;
  onClearAll: () => void;
  className?: string;
}

export default function AttachmentSequenceList({
  attachments,
  onReorder,
  onRemove,
  onClearAll,
  className = ""
}: AttachmentSequenceListProps) {
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);

  const moveItem = (fromIndex: number, toIndex: number) => {
    const newAttachments = [...attachments];
    const [movedItem] = newAttachments.splice(fromIndex, 1);
    newAttachments.splice(toIndex, 0, movedItem);

    // Update display orders
    const updatedAttachments = newAttachments.map((item, index) => ({
      ...item,
      displayOrder: index
    }));

    onReorder(updatedAttachments);
  };

  const handleMoveUp = (index: number) => {
    if (index > 0) {
      moveItem(index, index - 1);
    }
  };

  const handleMoveDown = (index: number) => {
    if (index < attachments.length - 1) {
      moveItem(index, index + 1);
    }
  };

  const handleDragStart = (index: number) => {
    setDraggedIndex(index);
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
  };

  const handleDragOver = (e: React.DragEvent, targetIndex: number) => {
    e.preventDefault();

    if (draggedIndex !== null && draggedIndex !== targetIndex) {
      moveItem(draggedIndex, targetIndex);
      setDraggedIndex(targetIndex);
    }
  };

  if (attachments.length === 0) {
    return (
      <div className={`${className}`}>
        <div className="text-center py-12">
          <BookOpen className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            No content selected
          </h3>
          <p className="text-gray-600 mb-4">
            Search and add materials, projects, or assignments above to build your tutorial sequence.
          </p>
          <div className="flex items-center gap-3 text-sm text-gray-500">
            <span className="flex items-center gap-1"><BookOpen className="w-4 h-4" />Materials</span>
            <span className="flex items-center gap-1"><Rocket className="w-4 h-4" />Projects</span>
            <span className="flex items-center gap-1"><ClipboardList className="w-4 h-4" />Assignments</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`${className}`}>
      {/* Header */}
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold text-gray-900">
          Tutorial Sequence ({attachments.length})
        </h3>
        <div className="flex space-x-2">
          <button
            onClick={onClearAll}
            className="px-3 py-1 text-sm text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors flex items-center space-x-1"
          >
            <Trash2 className="w-4 h-4" />
            <span>Clear All</span>
          </button>
        </div>
      </div>

      {/* Sequence List */}
      <div className="space-y-3">
        {attachments.map((item, index) => (
          <div
            key={`${item.type}-${item.id}`}
            draggable
            onDragStart={() => handleDragStart(index)}
            onDragEnd={handleDragEnd}
            onDragOver={(e) => handleDragOver(e, index)}
            className="transition-all duration-200"
          >
            <AttachmentItem
              item={item}
              index={index}
              total={attachments.length}
              onMoveUp={() => handleMoveUp(index)}
              onMoveDown={() => handleMoveDown(index)}
              onRemove={() => onRemove(index)}
              isDragging={draggedIndex === index}
            />
          </div>
        ))}
      </div>

      {/* Footer */}
      <div className="mt-4 p-3 bg-gray-50 rounded-lg">
        <p className="text-sm text-gray-600">
          <strong>Tutorial Flow:</strong> Content will be displayed in this exact order.
          Use drag handles (⋮⋮) or arrow buttons (↑↓) to reorder items.
        </p>
        <div className="flex items-center space-x-4 mt-2 text-xs text-gray-500">
          <span className="flex items-center gap-1"><BookOpen className="w-3.5 h-3.5" />{attachments.filter(a => a.type === 'material').length} Materials</span>
          <span className="flex items-center gap-1"><Rocket className="w-3.5 h-3.5" />{attachments.filter(a => a.type === 'project').length} Projects</span>
          <span className="flex items-center gap-1"><ClipboardList className="w-3.5 h-3.5" />{attachments.filter(a => a.type === 'assignment').length} Assignments</span>
        </div>
      </div>
    </div>
  );
}