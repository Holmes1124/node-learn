import { randomUUID } from "node:crypto";
import { HttpError } from "../lib/http.js";

export type Note = {
  id: string;
  title: string;
  body: string;
  createdAt: string;
};

const notes = new Map<string, Note>();

export function listNotes(): Note[] {
  return [...notes.values()].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt),
  );
}

export function getNote(id: string): Note {
  const n = notes.get(id);
  if (!n) throw new HttpError(404, "NOT_FOUND", "note not found");
  return n;
}

export function createNote(input: { title: string; body?: string }): Note {
  const title = input.title?.trim();
  if (!title) throw new HttpError(400, "VALIDATION", "title required");
  const note: Note = {
    id: randomUUID(),
    title,
    body: input.body?.trim() ?? "",
    createdAt: new Date().toISOString(),
  };
  notes.set(note.id, note);
  return note;
}

export function deleteNote(id: string): void {
  if (!notes.delete(id))
    throw new HttpError(404, "NOT_FOUND", "note not found");
}
