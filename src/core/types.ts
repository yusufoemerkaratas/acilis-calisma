export type Side = "white" | "black";
export type Nag = "!" | "?" | "!?" | "?!" | "??";

export interface Chapter {
  id: string;
  title: string;
  side: Side;
  summary: string;
  ideas: string[];
  mistakes: string[];
}

export interface BookMove {
  san: string;
  comment: string;
  nag?: Nag;
}

export interface Line {
  id: string;
  chapter: string;
  title: string;
  parent: string | null;
  fromPly: number;
  moves: BookMove[];
  trap?: boolean;
  avoid?: boolean;
}

export interface Repertoire {
  chapters: Chapter[];
  lines: Line[];
}

/** A move on a line's full path, together with the line that defines it. */
export interface PathMove extends BookMove {
  sourceLine: string;
}
