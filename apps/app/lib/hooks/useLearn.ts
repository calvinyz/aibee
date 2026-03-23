'use client';

import { useState, useEffect, useCallback } from 'react';
import type {
  AppClass,
  ClassData,
  TutorialData,
  ClassJoinResult,
  StudentClasses,
  TeacherClasses,
} from '@/lib/db/types';

// Hook for fetching student classes
export function useStudentClasses() {
  const [state, setState] = useState<StudentClasses>({
    classes: [],
    loading: true,
    error: null,
  });

  const fetchClasses = useCallback(async () => {
    try {
      setState(prev => ({ ...prev, loading: true, error: null }));
      const response = await fetch('/api/classes?type=student');

      if (!response.ok) {
        throw new Error('Failed to fetch classes');
      }

      const data = await response.json();
      setState(prev => ({ ...prev, classes: data.classes, loading: false }));
    } catch (error) {
      setState(prev => ({
        ...prev,
        error: error instanceof Error ? error.message : 'Unknown error',
        loading: false,
      }));
    }
  }, []);

  useEffect(() => {
    fetchClasses();
  }, [fetchClasses]);

  return { ...state, refetch: fetchClasses };
}

// Hook for fetching teacher classes
export function useTeacherClasses() {
  const [state, setState] = useState<TeacherClasses>({
    classes: [],
    loading: true,
    error: null,
  });

  const fetchClasses = useCallback(async () => {
    try {
      setState(prev => ({ ...prev, loading: true, error: null }));
      const response = await fetch('/api/classes?type=teacher');

      if (!response.ok) {
        throw new Error('Failed to fetch classes');
      }

      const data = await response.json();
      setState(prev => ({ ...prev, classes: data.classes, loading: false }));
    } catch (error) {
      setState(prev => ({
        ...prev,
        error: error instanceof Error ? error.message : 'Unknown error',
        loading: false,
      }));
    }
  }, []);

  useEffect(() => {
    fetchClasses();
  }, [fetchClasses]);

  return { ...state, refetch: fetchClasses };
}

// Hook for fetching class data
export function useClassData(classId: string | null) {
  const [data, setData] = useState<ClassData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchClassData = useCallback(async () => {
    if (!classId) {
      setData(null);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const response = await fetch(`/api/classes/${classId}`);

      if (!response.ok) {
        throw new Error('Failed to fetch class data');
      }

      const classData = await response.json();
      setData(classData);
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  }, [classId]);

  useEffect(() => {
    fetchClassData();
  }, [fetchClassData]);

  return { data, loading, error, refetch: fetchClassData };
}

// Hook for fetching tutorial data
export function useTutorialData(tutorialId: string | null) {
  const [data, setData] = useState<TutorialData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchTutorialData = useCallback(async () => {
    if (!tutorialId) {
      setData(null);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      // Fetch tutorial details from the tutorials API
      const response = await fetch(`/api/tutorials/${tutorialId}`);

      if (!response.ok) {
        throw new Error('Failed to fetch tutorial data');
      }

      const tutorialData = await response.json();
      setData(tutorialData);
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  }, [tutorialId]);

  useEffect(() => {
    fetchTutorialData();
  }, [fetchTutorialData]);

  return { data, loading, error, refetch: fetchTutorialData };
}

// Hook for joining a class
export function useJoinClass() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const joinClass = useCallback(async (classCode: string): Promise<ClassJoinResult | null> => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch('/api/classes/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ classCode: classCode.toUpperCase() }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to join class');
      }

      const result = await response.json();
      return result;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      setError(errorMessage);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  return { joinClass, loading, error };
}

// Hook for creating a class
export function useCreateClass() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createClass = useCallback(async (title: string, description?: string): Promise<AppClass | null> => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch('/api/classes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, description }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to create class');
      }

      const result = await response.json();
      return result.class;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      setError(errorMessage);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  return { createClass, loading, error };
}