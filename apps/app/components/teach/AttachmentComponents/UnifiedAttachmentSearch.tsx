"use client";

import { useState, useEffect } from "react";
import { Search, Plus, Filter, BookOpen, Rocket, ClipboardList } from "lucide-react";

export interface SearchResult {
  id: string;
  type: 'material' | 'project' | 'assignment';
  title: string;
  description?: string | null;
  lastUpdated: string;
  metadata?: Record<string, any>;
}

interface UnifiedAttachmentSearchProps {
  onSelectItem: (item: SearchResult) => void;
  selectedItems: string[]; // Array of selected item IDs
  className?: string;
}

const typeIcons = {
  material: <BookOpen className="w-5 h-5" />,
  project: <Rocket className="w-5 h-5" />,
  assignment: <ClipboardList className="w-5 h-5" />
};

const typeLabels = {
  material: "Material",
  project: "Project",
  assignment: "Assignment"
};

export default function UnifiedAttachmentSearch({
  onSelectItem,
  selectedItems,
  className = ""
}: UnifiedAttachmentSearchProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState<string>("all");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);

  // Debounced search
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (searchQuery.trim()) {
        performSearch(searchQuery, selectedType);
      } else {
        setResults([]);
        setShowDropdown(false);
      }
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [searchQuery, selectedType]);

  const performSearch = async (query: string, type: string) => {
    setIsLoading(true);
    try {
      const searchType = type === 'all' ? 'all' : type;
      const response = await fetch(
        `/api/search/content?q=${encodeURIComponent(query)}&type=${searchType}`
      );

      if (response.ok) {
        const data = await response.json();
        setResults(data.results || []);
        setShowDropdown(true);
      }
    } catch (error) {
      console.error('Search error:', error);
      setResults([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectItem = (item: SearchResult) => {
    if (!selectedItems.includes(item.id)) {
      onSelectItem(item);
    }
    setSearchQuery("");
    setResults([]);
    setShowDropdown(false);
  };

  const getItemSubtitle = (item: SearchResult) => {
    switch (item.type) {
      case 'material':
        return item.metadata?.materialType ? `${item.metadata.materialType} • ${item.metadata.url ? 'External' : 'Internal'}` : 'Material';
      case 'project':
        return 'Project';
      case 'assignment':
        return item.metadata?.responseType ? `${item.metadata.responseType} response` : 'Assignment';
      default:
        return '';
    }
  };

  return (
    <div className={`relative ${className}`}>
      {/* Search Header */}
      <div className="flex items-center space-x-2 mb-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
          <input
            type="text"
            placeholder="Search content to add..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
          {isLoading && (
            <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
              <div className="animate-spin rounded-full h-4 w-4 border-2 border-blue-500 border-t-transparent"></div>
            </div>
          )}
        </div>

        <select
          value={selectedType}
          onChange={(e) => setSelectedType(e.target.value)}
          className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
        >
          <option value="all">All Types</option>
          <option value="material">Materials</option>
          <option value="project">Projects</option>
          <option value="assignment">Assignments</option>
        </select>
      </div>

      {/* Search Results Dropdown */}
      {showDropdown && (
        <div className="absolute top-full left-0 right-0 z-50 bg-white border border-gray-200 rounded-lg shadow-lg max-h-64 overflow-y-auto">
          {results.length === 0 ? (
            <div className="p-4 text-gray-500 text-center">
              {isLoading ? 'Searching...' : 'No results found'}
            </div>
          ) : (
            <div className="p-2">
              {results.map((item) => {
                const isSelected = selectedItems.includes(item.id);
                return (
                  <button
                    key={item.id}
                    onClick={() => handleSelectItem(item)}
                    disabled={isSelected}
                    className={`w-full text-left p-3 rounded-lg transition-colors ${
                      isSelected
                        ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                        : 'hover:bg-gray-50'
                    }`}
                  >
                    <div className="flex items-start space-x-3">
                      <span className="text-gray-500 flex-shrink-0">{typeIcons[item.type]}</span>
                      <div className="flex-1 min-w-0">
                        <h4 className="font-medium truncate">
                          {item.title}
                          {isSelected && <span className="ml-2 text-xs">(Already selected)</span>}
                        </h4>
                        <p className="text-sm text-gray-600 truncate">
                          {getItemSubtitle(item)}
                        </p>
                        {item.description && (
                          <p className="text-xs text-gray-500 mt-1 line-clamp-2">
                            {item.description}
                          </p>
                        )}
                      </div>
                      <div className="text-xs text-gray-400">
                        {new Date(item.lastUpdated).toLocaleDateString()}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}