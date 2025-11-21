
export interface Problem {
  id: number;
  question: string;
  answer: string;
  steps: string[]; 
}

export interface Level {
  title: string; 
  description: string;
  problems: Problem[];
}

export interface WorksheetData {
  topic: string;
  difficulty: string;
  title: string;
  levels: Level[];
}
