'use client';

import { useState } from 'react';
import { useCreateClass } from '@/lib/hooks/useLearn';
import { XMarkIcon } from '@heroicons/react/24/outline';

interface CreateClassModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: () => void;
}

export default function CreateClassModal({ isOpen, onClose, onCreate }: CreateClassModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const { createClass, loading, error } = useCreateClass();

  const handleCreate = async () => {
    if (!title.trim()) return;

    const result = await createClass(title.trim(), description.trim() || undefined);

    if (result) {
      onCreate();
      handleClose();
    }
  };

  const handleClose = () => {
    setTitle('');
    setDescription('');
    onClose();
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey && title.trim() && !loading) {
      e.preventDefault();
      handleCreate();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-md relative">
        {/* Close Button */}
        <button
          onClick={handleClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
        >
          <XMarkIcon className="w-6 h-6" />
        </button>

        {/* Modal Header */}
        <h2 className="text-xl font-semibold mb-4">Create New Class</h2>

        {/* Class Title Input */}
        <div className="mb-4">
          <label className="block text-sm font-medium mb-2">Class Title</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onKeyPress={handleKeyPress}
            className="w-full border border-gray-300 rounded-lg p-3"
            placeholder="Enter class title"
            disabled={loading}
          />
        </div>

        {/* Description Input */}
        <div className="mb-4">
          <label className="block text-sm font-medium mb-2">Description (Optional)</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full border border-gray-300 rounded-lg p-3 min-h-[100px] resize-none"
            placeholder="Enter class description"
            disabled={loading}
          />
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-sm text-red-800">{error}</p>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex justify-end space-x-3">
          <button
            onClick={handleClose}
            disabled={loading}
            className="px-4 py-2 text-gray-600 hover:text-gray-800 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={handleCreate}
            disabled={loading || !title.trim()}
            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 min-w-[120px]"
          >
            {loading ? (
              <div className="flex items-center justify-center">
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                Creating...
              </div>
            ) : (
              'Create Class'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}