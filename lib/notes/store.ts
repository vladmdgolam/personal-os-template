"use client";

import { Note } from "./types";
import { SEED_NOTES } from "./seed";

const SESSION_NOTES_KEY = "session_notes";

type Listener = () => void;
const listeners = new Set<Listener>();

function notify() {
  for (const listener of listeners) {
    try {
      listener();
    } catch {
      // ignore
    }
  }
}

export function subscribe(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function readSessionNotes(): Note[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(SESSION_NOTES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as Note[];
  } catch {
    return [];
  }
}

function writeSessionNotes(notes: Note[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(SESSION_NOTES_KEY, JSON.stringify(notes));
    notify();
  } catch (error) {
    console.error("Failed to persist session notes:", error);
  }
}

export function getPublicNotes(): Note[] {
  // Sorted newest first to match the original Supabase query.
  return [...SEED_NOTES].sort(
    (a, b) =>
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
}

export function getSessionNotes(sessionId: string | null | undefined): Note[] {
  if (!sessionId) return [];
  return readSessionNotes().filter((note) => note.session_id === sessionId);
}

export function getNoteBySlug(slug: string): Note | null {
  const seed = SEED_NOTES.find((note) => note.slug === slug);
  if (seed) return seed;
  return readSessionNotes().find((note) => note.slug === slug) ?? null;
}

export function insertSessionNote(note: Note): void {
  if (note.public) return;
  const all = readSessionNotes();
  all.push(note);
  writeSessionNotes(all);
}

export function updateSessionNote(
  id: string,
  sessionId: string,
  updates: Partial<Pick<Note, "title" | "content" | "emoji">>
): void {
  const all = readSessionNotes();
  const next = all.map((note) =>
    note.id === id && note.session_id === sessionId
      ? { ...note, ...updates }
      : note
  );
  writeSessionNotes(next);
}

export function deleteSessionNote(id: string, sessionId: string): void {
  const all = readSessionNotes();
  const next = all.filter(
    (note) => !(note.id === id && note.session_id === sessionId)
  );
  writeSessionNotes(next);
}
