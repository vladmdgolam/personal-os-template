"use client";

import { useState, useEffect, useCallback } from "react";
import { Photo, Collection } from "@/types/photos";
import { SEED_PHOTOS, SEED_COLLECTIONS } from "./seed";

const FAVORITES_STORAGE_KEY = "photosFavorites";

interface UsePhotosResult {
  photos: Photo[];
  collections: Collection[];
  loading: boolean;
  error: string | null;
  toggleFavorite: (photoId: string) => void;
  refetch: () => Promise<void>;
}

interface UsePhotosOptions {
  enabled?: boolean;
}

function loadFavorites(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const saved = localStorage.getItem(FAVORITES_STORAGE_KEY);
    if (saved) {
      return new Set(JSON.parse(saved));
    }
  } catch {
    // Ignore parse errors
  }
  return new Set();
}

function saveFavorites(favorites: Set<string>): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify([...favorites]));
}

export function usePhotos(options?: UsePhotosOptions): UsePhotosResult {
  const enabled = options?.enabled ?? true;
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState<string | null>(null);

  const fetchPhotos = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const currentFavorites = loadFavorites();
      const transformedPhotos: Photo[] = SEED_PHOTOS
        .slice()
        .sort(
          (a, b) =>
            new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
        )
        .map((photo) => ({
          ...photo,
          isFavorite: currentFavorites.has(photo.id),
        }));

      setPhotos(transformedPhotos);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to load photos";
      setError(message);
      console.error("Error loading photos:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!enabled) {
      setLoading(false);
      return;
    }
    fetchPhotos();
  }, [enabled, fetchPhotos]);

  const toggleFavorite = useCallback((photoId: string) => {
    const nextFavorites = loadFavorites();
    if (nextFavorites.has(photoId)) {
      nextFavorites.delete(photoId);
    } else {
      nextFavorites.add(photoId);
    }
    saveFavorites(nextFavorites);

    setPhotos((prev) =>
      prev.map((photo) =>
        photo.id === photoId
          ? { ...photo, isFavorite: !photo.isFavorite }
          : photo
      )
    );
  }, []);

  return {
    photos,
    collections: SEED_COLLECTIONS,
    loading,
    error,
    toggleFavorite,
    refetch: fetchPhotos,
  };
}
