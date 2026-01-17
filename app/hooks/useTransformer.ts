"use client";

import { useEffect, useRef, useState } from "react";
import { WorkerManager } from "@/lib/workerManager";

interface UseTransformerReturn {
  generateText: (message: string) => Promise<string>;
  isReady: boolean;
  isLoading: boolean;
  error: string | null;
}

export function useTransformer(): UseTransformerReturn {
  const workerRef = useRef<WorkerManager | null>(null);
  const [isReady, setIsReady] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Initialize worker manager
    const manager = new WorkerManager();
    workerRef.current = manager;

    // Initialize the model
    manager
      .initialize()
      .then(() => {
        setIsReady(true);
        setIsLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setIsLoading(false);
      });

    return () => {
      manager.terminate();
    };
  }, []);

  const generateText = async (message: string): Promise<string> => {
    if (!workerRef.current) {
      throw new Error("Worker not initialized");
    }

    try {
      const result = await workerRef.current.generateText(message);
      return result;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Unknown error";
      setError(errorMessage);
      throw err;
    }
  };

  return {
    generateText,
    isReady,
    isLoading,
    error,
  };
}
