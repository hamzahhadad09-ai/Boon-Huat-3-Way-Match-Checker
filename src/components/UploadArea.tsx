import React, { useState, useRef } from "react";
import { File, Loader2 } from "lucide-react";
import { motion } from "motion/react";

interface UploadAreaProps {
  onUpload: (files: File[]) => Promise<void>;
  isUploading: boolean;
  uploadProgress?: { current: number; total: number } | null;
  extractionError?: string | null;
  onRetry?: () => void;
}

export function UploadArea({ onUpload, isUploading, uploadProgress, extractionError, onRetry }: UploadAreaProps) {
  const [isDragActive, setIsDragActive] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const traverseEntry = async (entry: any, files: File[]): Promise<void> => {
    if (entry.isFile) {
      return new Promise((resolve) => {
        entry.file((file: File) => {
          files.push(file);
          resolve();
        });
      });
    } else if (entry.isDirectory) {
      const dirReader = entry.createReader();
      return new Promise((resolve) => {
        const readAllEntries = async () => {
          let allEntries: any[] = [];
          const readEntries = () => {
            dirReader.readEntries(async (entries: any[]) => {
              if (entries.length === 0) {
                const promises = allEntries.map(e => traverseEntry(e, files));
                await Promise.all(promises);
                resolve();
              } else {
                allEntries = allEntries.concat(entries);
                readEntries();
              }
            });
          };
          readEntries();
        };
        readAllEntries();
      });
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);

    if (isUploading) return;

    let files: File[] = [];
    if (e.dataTransfer.items) {
      const promises: Promise<void>[] = [];
      for (let i = 0; i < e.dataTransfer.items.length; i++) {
        const item = e.dataTransfer.items[i];
        if (item.kind === "file") {
          const entry = typeof item.webkitGetAsEntry === "function" ? item.webkitGetAsEntry() : null;
          if (entry) {
            promises.push(traverseEntry(entry, files));
          } else {
            const file = item.getAsFile();
            if (file) files.push(file);
          }
        }
      }
      await Promise.all(promises);
    } else {
      files = Array.from(e.dataTransfer.files);
    }

    if (files.length > 0) {
      await handleFileSelection(files);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      await handleFileSelection(Array.from(e.target.files));
    }
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleFileSelection = async (files: File[]) => {
    setValidationError(null);
    const validExtensions = ["pdf", "jpg", "jpeg", "png", "webp"];
    const validMimes = ["application/pdf", "image/jpeg", "image/jpg", "image/png", "image/webp", "application/x-pdf"];
    
    const validFiles = files.filter(file => {
      const ext = file.name.split('.').pop()?.toLowerCase() || '';
      return validExtensions.includes(ext) || validMimes.includes(file.type);
    });
    
    if (validFiles.length === 0) {
      setValidationError("Please upload valid PDF, JPEG, PNG, or WEBP invoice files.");
      return;
    }
    
    if (validFiles.length !== files.length) {
      setValidationError(`Skipped ${files.length - validFiles.length} unsupported file(s). Uploading ${validFiles.length} valid invoice(s).`);
    }
    
    await onUpload(validFiles);
  };

  const openFileDialog = () => {
    if (!isUploading && fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto">
      {validationError && (
        <div className="mb-4 p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs rounded-lg flex items-center justify-between">
          <span>{validationError}</span>
          <button
            onClick={() => setValidationError(null)}
            className="text-amber-600 dark:text-amber-400 font-bold hover:underline ml-2"
          >
            ✕
          </button>
        </div>
      )}
      {extractionError && (
        <div className="mb-4 p-4 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex-1">
            <h4 className="text-sm font-bold text-red-800 dark:text-red-300 mb-1">Extraction Failed</h4>
            <p className="text-xs text-red-700 dark:text-red-400">{extractionError}</p>
          </div>
          {onRetry && (
            <button
              onClick={onRetry}
              className="px-4 py-2 bg-red-100 dark:bg-red-900/50 text-red-700 dark:text-red-300 rounded text-xs font-bold hover:bg-red-200 dark:hover:bg-red-800/60 transition-colors whitespace-nowrap"
            >
              Retry Extraction
            </button>
          )}
        </div>
      )}
      <div
        className={`relative w-full rounded-[12px] border-2 border-dashed transition-all duration-200 p-[32px] text-center
          ${isDragActive ? "border-amber-500 dark:border-purple-400 bg-amber-50 dark:bg-purple-900/30" : "border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950/60 hover:border-amber-400 dark:hover:border-purple-500"}
          ${isUploading ? "opacity-75 cursor-not-allowed" : "cursor-pointer"}`}
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={openFileDialog}
      >
        <input
          type="file"
          className="hidden"
          ref={fileInputRef}
          onChange={handleFileChange}
          accept="application/pdf, image/jpeg, image/png, image/webp, .pdf, .jpg, .jpeg, .png, .webp"
          disabled={isUploading}
          multiple
        />
        
        <div className="flex flex-col items-center justify-center space-y-4">
          {isUploading ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex flex-col items-center"
            >
              <div className="relative w-16 h-16 flex items-center justify-center mb-4">
                <File className="w-12 h-12 text-slate-300 dark:text-slate-600" />
                <motion.div
                  className="absolute left-0 w-full h-[2px] bg-amber-500 dark:bg-purple-500 shadow-[0_0_8px_rgba(245,158,11,0.8)] dark:shadow-[0_0_8px_rgba(168,85,247,0.8)]"
                  animate={{ y: [-16, 16, -16] }}
                  transition={{ repeat: Infinity, duration: 1.5, ease: "linear" }}
                />
              </div>
              <h3 className="text-lg font-medium text-slate-900 dark:text-slate-100">Reading Invoices...</h3>
              {uploadProgress ? (
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                  Processing {uploadProgress.current} of {uploadProgress.total}...
                </p>
              ) : (
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Extracting details, please wait</p>
              )}
            </motion.div>
          ) : (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col items-center"
            >
              <div className="text-[32px] mb-[12px]">
                📄
              </div>
              <h3 className="text-[16px] font-semibold text-slate-900 dark:text-slate-100">Upload Invoices</h3>
              <p className="text-slate-600 dark:text-slate-400 mt-[4px] mb-[12px] max-w-sm mx-auto leading-relaxed text-[14px]">
                Drag and drop your invoices here, or <span className="text-amber-700 dark:text-purple-400 font-medium hover:underline cursor-pointer" onClick={(e) => { e.stopPropagation(); openFileDialog(); }}>browse files</span>.
              </p>
              <div className="flex items-center gap-4 text-[12px] text-slate-500 dark:text-slate-400 font-medium">
                <div className="flex items-center gap-1.5">
                  <File className="w-4 h-4" />
                  <span>Supports PDF, JPEG, PNG</span>
                </div>
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}
