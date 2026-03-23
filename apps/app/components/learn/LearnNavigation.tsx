'use client';

import { useState } from 'react';
import { useStudentClasses } from '@/lib/hooks/useLearn';
import ClassItem from './ClassItem';
import LoadingSpinner from '../ui/LoadingSpinner';

interface StudentNavigationProps {
  selectedClass: string | null;
  selectedTutorial: string | null;
  onClassSelect: (classId: string) => void;
  onTutorialSelect: (tutorialId: string) => void;
}

export default function StudentNavigation({
  selectedClass,
  selectedTutorial,
  onClassSelect,
  onTutorialSelect,
}: StudentNavigationProps) {
  const { classes, loading, error } = useStudentClasses();
  const [expandedClass, setExpandedClass] = useState<string | null>(null);

  const handleToggleExpand = (classId: string) => {
    setExpandedClass(expandedClass === classId ? null : classId);
  };

  if (loading) {
    return (
      <div className="p-4">
        <LoadingSpinner />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4">
        <div className="text-red-600 text-sm">
          Error loading classes: {error}
        </div>
      </div>
    );
  }

  return (
    <div className="p-4">
      {/* Classes List */}
      <div className="space-y-2">
        {classes.length === 0 ? (
          <div className="text-gray-500 text-sm text-center py-8">
            No classes joined yet.
          </div>
        ) : (
          classes.map((cls) => (
            <ClassItem
              key={cls.id}
              class={cls}
              isSelected={selectedClass === cls.id}
              isExpanded={expandedClass === cls.id}
              onSelect={() => onClassSelect(cls.id)}
              onToggleExpand={() => handleToggleExpand(cls.id)}
              onTutorialSelect={onTutorialSelect}
              selectedTutorial={selectedTutorial}
            />
          ))
        )}
      </div>
    </div>
  );
}