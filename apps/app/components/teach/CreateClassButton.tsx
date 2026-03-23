'use client';

import { useState } from 'react';
import CreateClassModal from '../ui/CreateClassModal';

interface CreateClassButtonProps {
  onCreate: () => void;
}

export default function CreateClassButton({ onCreate }: CreateClassButtonProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleCreateSuccess = () => {
    setIsModalOpen(false);
    onCreate();
  };

  return (
    <>
      <button
        onClick={() => setIsModalOpen(true)}
        className="w-full px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium"
      >
        Create Class
      </button>

      <CreateClassModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onCreate={handleCreateSuccess}
      />
    </>
  );
}