export enum AppStatus {
  IDLE = 'IDLE',
  PROCESSING = 'PROCESSING',
  COMPLETED = 'COMPLETED',
  ERROR = 'ERROR'
}

export interface ProcessedNote {
  originalFileName: string;
  generatedTitle: string; // Used for file naming (e.g., 12-1 (Subject))
  content: string;
  timestamp: Date;
}

export interface UploadedFile {
  file: File;
  id: string;
}
