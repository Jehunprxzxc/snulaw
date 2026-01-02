import React, { useCallback, useState } from 'react';

interface AudioUploaderProps {
  onFilesSelect: (files: File[]) => void;
  disabled: boolean;
}

const AudioUploader: React.FC<AudioUploaderProps> = ({ onFilesSelect, disabled }) => {
  const [dragActive, setDragActive] = useState(false);

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const filesArray = Array.from(e.dataTransfer.files).filter((file: File) => 
        file.type.startsWith('audio/')
      );
      
      if (filesArray.length === 0) {
        alert("오디오 파일만 업로드 가능합니다.");
        return;
      }
      if (filesArray.length > 6) {
        alert("안정적인 변환을 위해 최대 6개의 파일까지만 업로드할 수 있습니다.");
        onFilesSelect(filesArray.slice(0, 6));
      } else {
        onFilesSelect(filesArray);
      }
    }
  }, [onFilesSelect]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files.length > 0) {
      const filesArray = Array.from(e.target.files);
      if (filesArray.length > 6) {
        alert("안정적인 변환을 위해 최대 6개의 파일까지만 업로드할 수 있습니다.");
        onFilesSelect(filesArray.slice(0, 6));
      } else {
        onFilesSelect(filesArray);
      }
    }
  };

  return (
    <div className="w-full">
      <label 
        htmlFor="file-upload"
        className={`relative flex flex-col items-center justify-center w-full h-48 border-2 border-dashed rounded-lg cursor-pointer transition-all duration-300
          ${disabled ? 'opacity-50 cursor-not-allowed bg-slate-100 border-slate-300' : 
            dragActive ? 'border-indigo-500 bg-indigo-50' : 'border-slate-300 bg-white hover:bg-slate-50 hover:border-slate-400'
          }`}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={!disabled ? handleDrop : undefined}
      >
        <div className="flex flex-col items-center justify-center pt-5 pb-6 text-center px-4">
          <svg className="w-10 h-10 mb-4 text-slate-400" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 20 16">
            <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 13h3a3 3 0 0 0 0-6h-.025A5.56 5.56 0 0 0 16 6.5 5.5 5.5 0 0 0 5.207 5.021C5.137 5.017 5.071 5 5 5a4 4 0 0 0 0 8h2.167M10 15V6m0 0L8 8m2-2 2 2"/>
          </svg>
          <p className="mb-2 text-sm text-slate-600 font-semibold">
            {disabled ? '처리 중입니다...' : '파일을 드래그하거나 클릭하여 업로드'}
          </p>
          <p className="text-xs text-slate-500">
            MP3, M4A, WAV (최대 6개 파일 일괄 처리 가능)
          </p>
          <p className="text-xs text-amber-600 mt-2 font-medium">
            * 1시간 이상의 긴 강의는 품질 유지를 위해 나눠서 업로드하는 것을 권장합니다.
          </p>
        </div>
        <input 
          id="file-upload" 
          type="file" 
          accept="audio/*" 
          multiple
          className="hidden" 
          onChange={handleChange}
          disabled={disabled}
        />
      </label>
    </div>
  );
};

export default AudioUploader;
