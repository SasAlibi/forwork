export interface FontFile {
  file: File;
  id: string;
  name: string;
}

export interface GeneratedPreview {
  id: string;
  fontName: string;
  imageUrl: string;
  blob: Blob;
  fileName: string;
}

export interface ProcessingStatus {
  total: number;
  current: number;
  isProcessing: boolean;
}