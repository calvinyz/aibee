'use client';

import { useState, useEffect } from 'react';
import type { AppClass, Tutorial } from '@/lib/db/types';
import { ChevronRightIcon, ChevronDownIcon } from '@heroicons/react/24/outline';

interface ClassItemProps {
  class: AppClass;
  isSelected: boolean;
  isExpanded: boolean;
  onSelect: () => void;
  onToggleExpand: () => void;
  onTutorialSelect: (tutorialId: string) => void;
  selectedTutorial: string | null;
}

export default function ClassItem({
  class: cls,
  isSelected,
  isExpanded,
  onSelect,
  onToggleExpand,
  onTutorialSelect,
  selectedTutorial,
}: ClassItemProps) {
  const [tutorials, setTutorials] = useState<Tutorial[]>([]);
  const [loading, setLoading] = useState(false);

  // Fetch tutorials when class is expanded
  useEffect(() => {
    if (isExpanded && tutorials.length === 0) {
      fetchTutorials();
    }
  }, [isExpanded]);

  const fetchTutorials = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/classes/${cls.id}/tutorials`);
      if (response.ok) {
        const data = await response.json();
        setTutorials(data.tutorials);
      }
    } catch (error) {
      console.error('Failed to fetch tutorials:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-1">
      {/* Class Item */}
      <div
        className={`flex items-center p-2 rounded-lg cursor-pointer transition-colors ${
          isSelected
            ? 'bg-blue-100 text-blue-700'
            : 'text-gray-700 hover:bg-gray-100'
        }`}
      >
        {/* Expand/Collapse Button */}
        <button
          onClick={onToggleExpand}
          className="p-1 rounded hover:bg-gray-200 mr-1"
        >
          {isExpanded ? (
            <ChevronDownIcon className="w-4 h-4" />
          ) : (
            <ChevronRightIcon className="w-4 h-4" />
          )}
        </button>

        {/* Class Selection Button */}
        <button
          onClick={onSelect}
          className="flex-1 text-left text-sm font-medium"
        >
          {cls.title}
        </button>

        {/* Selection Indicator */}
        {isSelected && (
          <div className="w-2 h-2 bg-blue-600 rounded-full" />
        )}
      </div>

      {/* Tutorials List */}
      {isExpanded && (
        <div className="ml-6 space-y-1">
          {loading ? (
            <div className="text-xs text-gray-500 py-1">Loading tutorials...</div>
          ) : tutorials.length === 0 ? (
            <div className="text-xs text-gray-500 py-1">No tutorials yet</div>
          ) : (
            tutorials.map((tutorial) => (
              <button
                key={tutorial.id}
                onClick={() => onTutorialSelect(tutorial.id)}
                className={`block w-full text-left p-2 rounded text-sm transition-colors ${
                  selectedTutorial === tutorial.id
                    ? 'bg-blue-50 text-blue-600 font-medium'
                    : 'text-gray-600 hover:bg-gray-50'
                }`}
              >
                <div className="flex items-center">
                  <div
                    className={`w-2 h-2 rounded-full mr-2 ${
                      selectedTutorial === tutorial.id ? 'bg-blue-600' : 'bg-gray-400'
                    }`}
                  />
                  {tutorial.title}
                </div>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}