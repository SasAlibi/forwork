import React, { useState, useCallback } from 'react';
import JSZip from 'jszip';
import { DropZone } from './components/DropZone';
import { FontFile, GeneratedPreview, ProcessingStatus } from './types';
import { generateFontPreview } from './services/fontRenderer';

// Simple check icon
const CheckIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-green-500" viewBox="0 0 20 20" fill="currentColor">
    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
  </svg>
);

// Simple download icon
const DownloadIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
  </svg>
);

const TrashIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
  </svg>
);

export default function App() {
  const [fontFiles, setFontFiles] = useState<FontFile[]>([]);
  const [previews, setPreviews] = useState<GeneratedPreview[]>([]);
  const [status, setStatus] = useState<ProcessingStatus>({ total: 0, current: 0, isProcessing: false });

  const handleFilesDropped = useCallback((files: File[]) => {
    const newFonts: FontFile[] = files.map((file) => ({
      file,
      id: `${file.name}-${Date.now()}-${Math.random()}`,
      name: file.name
    }));
    
    // Append to existing, avoid dupes if possible by name? No, let's allow re-upload.
    setFontFiles((prev) => [...prev, ...newFonts]);
  }, []);

  const handleRemoveFile = (id: string) => {
    setFontFiles((prev) => prev.filter(f => f.id !== id));
    // Also remove any existing preview for this file
    setPreviews((prev) => prev.filter(p => p.id !== id));
  };

  const handleClearAll = () => {
    setFontFiles([]);
    setPreviews([]);
  };

  const handleProcess = async () => {
    if (fontFiles.length === 0) return;

    setStatus({ total: fontFiles.length, current: 0, isProcessing: true });
    setPreviews([]); // Clear previous results

    const newPreviews: GeneratedPreview[] = [];

    // Process sequentially to keep UI responsive and track progress cleanly
    // (Parallelism is possible but sequential is safer for heavy canvas ops on main thread)
    for (let i = 0; i < fontFiles.length; i++) {
      try {
        setStatus(prev => ({ ...prev, current: i + 1 }));
        const preview = await generateFontPreview(fontFiles[i]);
        newPreviews.push(preview);
        // Update previews incrementally so user sees progress
        setPreviews(prev => [...prev, preview]);
      } catch (error) {
        console.error(`Failed to generate preview for ${fontFiles[i].name}`, error);
      }
    }

    setStatus(prev => ({ ...prev, isProcessing: false }));
  };

  const handleDownloadSingle = (preview: GeneratedPreview) => {
    const link = document.createElement('a');
    link.href = preview.imageUrl;
    link.download = preview.fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDownloadAll = async () => {
    if (previews.length === 0) return;

    const zip = new JSZip();
    previews.forEach((preview) => {
      zip.file(preview.fileName, preview.blob);
    });

    try {
      const content = await zip.generateAsync({ type: 'blob' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(content);
      link.download = `font_previews_${Date.now()}.zip`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
      console.error("Failed to zip files", error);
      alert("Failed to create zip file.");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-6 md:p-12 font-sans">
      <div className="max-w-6xl mx-auto space-y-8">
        
        {/* Header */}
        <div className="text-center space-y-2">
          <h1 className="text-3xl md:text-4xl font-bold text-slate-800 tracking-tight">
            Font Preview Generator
          </h1>
          <p className="text-slate-500 max-w-2xl mx-auto">
            Batch generate preview images for TTF/OTF files. Renders random Chinese/English poetry and centers text automatically.
          </p>
        </div>

        {/* Action Area */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 md:p-8 space-y-6">
          <DropZone onFilesDropped={handleFilesDropped} disabled={status.isProcessing} />

          {fontFiles.length > 0 && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row justify-between items-center gap-4 bg-slate-50 p-4 rounded-lg border border-slate-100">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-slate-700">{fontFiles.length} fonts loaded</span>
                  {status.isProcessing && (
                    <span className="text-sm text-indigo-600 animate-pulse">
                      Processing {status.current}/{status.total}...
                    </span>
                  )}
                </div>
                
                <div className="flex gap-3 w-full sm:w-auto">
                  <button
                    onClick={handleClearAll}
                    disabled={status.isProcessing}
                    className="px-4 py-2 text-sm font-medium text-slate-600 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-200 disabled:opacity-50 transition-colors w-full sm:w-auto"
                  >
                    Clear
                  </button>
                  <button
                    onClick={handleProcess}
                    disabled={status.isProcessing}
                    className="px-6 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-wait transition-colors w-full sm:w-auto shadow-sm"
                  >
                    {status.isProcessing ? 'Generating...' : 'Generate Previews'}
                  </button>
                </div>
              </div>

              {/* Simple file list (collapsed if too many, or scrollable) */}
              <div className="max-h-40 overflow-y-auto border border-slate-100 rounded-lg divide-y divide-slate-100 bg-white custom-scrollbar">
                {fontFiles.map((font) => (
                  <div key={font.id} className="flex justify-between items-center p-3 text-sm hover:bg-slate-50">
                     <span className="text-slate-600 truncate max-w-[80%]">{font.name}</span>
                     <button 
                       onClick={() => handleRemoveFile(font.id)} 
                       className="text-slate-400 hover:text-red-500 transition-colors"
                       disabled={status.isProcessing}
                     >
                       <TrashIcon />
                     </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Results Area */}
        {previews.length > 0 && (
          <div className="space-y-6">
             <div className="flex justify-between items-center border-b border-slate-200 pb-4">
               <h2 className="text-xl font-bold text-slate-800">Generated Previews ({previews.length})</h2>
               <button
                 onClick={handleDownloadAll}
                 className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-indigo-700 bg-indigo-50 rounded-lg hover:bg-indigo-100 transition-colors"
               >
                 <DownloadIcon /> Download All (ZIP)
               </button>
             </div>

             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {previews.map((preview) => (
                  <div key={preview.id} className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden group hover:shadow-md transition-shadow">
                    <div className="aspect-[3/2] bg-slate-100 relative overflow-hidden">
                       <img 
                        src={preview.imageUrl} 
                        alt={preview.fontName} 
                        className="w-full h-full object-contain"
                       />
                       <div className="absolute inset-0 bg-black/0 group-hover:bg-black/5 transition-colors" />
                    </div>
                    <div className="p-4 flex justify-between items-center bg-white">
                      <div className="overflow-hidden">
                        <h3 className="font-medium text-slate-800 truncate" title={preview.fontName}>{preview.fontName}</h3>
                        <p className="text-xs text-green-600 flex items-center gap-1 mt-0.5">
                          <CheckIcon /> Ready
                        </p>
                      </div>
                      <button
                        onClick={() => handleDownloadSingle(preview)}
                        className="p-2 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-full transition-colors"
                        title="Download PNG"
                      >
                        <DownloadIcon />
                      </button>
                    </div>
                  </div>
                ))}
             </div>
          </div>
        )}

      </div>
    </div>
  );
}