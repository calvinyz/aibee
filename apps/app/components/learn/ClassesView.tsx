'use client';

import { useState } from 'react';
import { GraduationCap } from 'lucide-react';
import StudentNavigation from './LearnNavigation';
import ClassOverview from './ClassOverview';
import TutorialView from './TutorialView';
import EmptyState from '../ui/EmptyState';

export default function ClassesView() {
  const [selectedClass, setSelectedClass] = useState<string | null>(null);
  const [selectedTutorial, setSelectedTutorial] = useState<string | null>(null);

  const handleClassSelect = (classId: string) => {
    setSelectedClass(classId);
    setSelectedTutorial(null); // Clear tutorial selection when switching classes
  };

  const handleTutorialSelect = (tutorialId: string) => {
    setSelectedTutorial(tutorialId);
  };

  return (
    <div className="flex h-full">
      {/* Left Navigation Panel */}
      <div className="w-1/4 bg-white border-r border-gray-200 overflow-y-auto">
        <StudentNavigation
          selectedClass={selectedClass}
          selectedTutorial={selectedTutorial}
          onClassSelect={handleClassSelect}
          onTutorialSelect={handleTutorialSelect}
        />
      </div>

      {/* Right Content Panel */}
      <div className="flex-1 overflow-y-auto">
        {selectedTutorial ? (
          <TutorialView tutorialId={selectedTutorial} />
        ) : selectedClass ? (
          <ClassOverview classId={selectedClass} />
        ) : (
          <EmptyState
            title="Select a class"
            message="Choose a class from the list to view content or join a class with a class code"
            icon={<GraduationCap className="w-16 h-16" />}
          />
        )}
      </div>
    </div>
  );
}