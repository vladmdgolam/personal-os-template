"use client";

import {
  createContext,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { Note } from "@/lib/notes/types";
import { getSessionNotes, subscribe } from "@/lib/notes/store";

export interface SessionNotes {
  sessionId: string;
  notes: Note[];
  setSessionId: (sessionId: string) => void;
  refreshSessionNotes: () => Promise<void>;
}

export const SessionNotesContext = createContext<SessionNotes>({
  sessionId: "",
  notes: [],
  setSessionId: () => {},
  refreshSessionNotes: async () => {},
});

export function SessionNotesProvider({
  children,
  initialSessionId,
  initialNotes,
}: {
  children: React.ReactNode;
  initialSessionId?: string;
  initialNotes?: Note[];
}) {
  const [sessionId, setSessionId] = useState<string>(initialSessionId ?? "");
  const [notes, setNotes] = useState<Note[]>(initialNotes ?? []);
  const seededSessionIdRef = useRef(initialSessionId ?? "");
  const skipInitialFetchRef = useRef((initialSessionId ?? "").length > 0 && (initialNotes ?? []).length > 0);

  useEffect(() => {
    const seedSessionId = initialSessionId ?? "";
    const seedNotes = initialNotes ?? [];
    const hasSeedData = seedSessionId.length > 0 || seedNotes.length > 0;
    if (!hasSeedData) return;

    if (seededSessionIdRef.current !== seedSessionId) {
      seededSessionIdRef.current = seedSessionId;
      setSessionId(seedSessionId);
      setNotes(seedNotes);
      return;
    }

    if (seedNotes.length > 0) {
      setNotes((current) => (current.length === 0 ? seedNotes : current));
    }
  }, [initialSessionId, initialNotes]);

  const refreshSessionNotes = useCallback(async () => {
    if (sessionId) {
      setNotes(getSessionNotes(sessionId));
    }
  }, [sessionId]);

  useEffect(() => {
    if (skipInitialFetchRef.current) {
      skipInitialFetchRef.current = false;
      return;
    }

    refreshSessionNotes();
  }, [refreshSessionNotes, sessionId]);

  // Keep notes in sync when the store mutates from elsewhere (sidebar deletes,
  // note edits in other tabs, etc.)
  useEffect(() => {
    if (!sessionId) return;
    return subscribe(() => {
      setNotes(getSessionNotes(sessionId));
    });
  }, [sessionId]);

  return (
    <SessionNotesContext.Provider
      value={{
        sessionId,
        notes,
        setSessionId,
        refreshSessionNotes,
      }}
    >
      {children}
    </SessionNotesContext.Provider>
  );
}
