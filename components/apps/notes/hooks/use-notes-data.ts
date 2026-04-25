"use client";

import { useEffect, useState } from "react";
import { Note as NoteType } from "@/lib/notes/types";
import { withDisplayCreatedAtForNotes } from "@/lib/notes/display-created-at";
import {
  getPublicNotes,
  getSessionNotes,
  subscribe,
} from "@/lib/notes/store";

export function useNotesData() {
  const [notes, setNotes] = useState<NoteType[]>([]);
  const [notesForFallback, setNotesForFallback] = useState<NoteType[]>([]);
  const [sessionIdForSidebar, setSessionIdForSidebar] = useState<string>("");
  const [sessionNotesForSidebar, setSessionNotesForSidebar] = useState<NoteType[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    function load() {
      const sessionId =
        typeof window !== "undefined"
          ? localStorage.getItem("session_id")
          : null;

      const publicNotes = getPublicNotes();
      const sessionNotes = getSessionNotes(sessionId);
      const normalizedSessionNotes = withDisplayCreatedAtForNotes(sessionNotes);

      const allNotes = [...publicNotes, ...sessionNotes];
      const uniqueBySlug = new Map<string, NoteType>();
      for (const note of allNotes) {
        uniqueBySlug.set(note.slug, note);
      }

      setSessionIdForSidebar(sessionId ?? "");
      setSessionNotesForSidebar(normalizedSessionNotes);
      setNotes(withDisplayCreatedAtForNotes(publicNotes));
      setNotesForFallback(
        withDisplayCreatedAtForNotes(Array.from(uniqueBySlug.values()))
      );
      setLoading(false);
    }

    load();
    return subscribe(load);
  }, []);

  return {
    loading,
    notes,
    notesForFallback,
    sessionIdForSidebar,
    sessionNotesForSidebar,
  };
}
