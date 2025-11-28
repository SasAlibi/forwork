import React, { useCallback } from 'react';

interface DropZoneProps {
  onFilesDropped: (files: File[]) => void;
  disabled?: boolean;
}

export const DropZone: React.FC<DropZoneProps> = ({ onFilesDropped, disabled }) => {
  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      if (disabled) return;

      const droppedFiles = (Array.from(e.dataTransfer.files) as File[]).filter(
        (file) => file.name.toLowerCase().endsWith('.ttf') || file.name.toLowerCase().endsWith('.otf')
      );
      
      if (droppedFiles.length > 0) {
        onFilesDropped(droppedFiles);
      }
    },
    [onFilesDropped, disabled]
  );

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && !disabled) {
      const selectedFiles = (Array.from(e.target.files) as File[]).filter(
        (file) => file.name.toLowerCase().endsWith('.ttf') || file.name.toLowerCase().endsWith('.otf')
      );
      onFilesDropped(selectedFiles);
    }
  };

  return (
    <div
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      className={`border-2 border-dashed rounded-xl p-10 text-center transition-colors duration-200 ease-in-out cursor-pointer group
        ${disabled ? 'opacity-50 cursor-not-allowed border-slate-300 bg-slate-100' : 'border-indigo-300 hover:border-indigo-500 hover:bg-indigo-50 bg-white'}`}
      onClick={() => !disabled && document.getElementById('fileInput')?.click()}
    >
      <input
        type="file"
        id="fileInput"
        multiple
        accept=".ttf,.otf"
        className="hidden"
        onChange={handleFileInput}
        disabled={disabled}
      />
      <div className="flex flex-col items-center gap-3">
        <svg xmlns="http://www.w3.org/2000/svg" className={`h-12 w-12 ${disabled ? 'text-slate-400' : 'text-indigo-500 group-hover:text-indigo-600'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
        </svg>
        <p className={`text-lg font-medium ${disabled ? 'text-slate-500' : 'text-slate-700'}`}>
          {disabled ? 'Processing...' : 'Drag & drop font files here'}
        </p>
        <p className="text-sm text-slate-400">Supports .ttf and .otf</p>
      </div>
    </div>
  );
};