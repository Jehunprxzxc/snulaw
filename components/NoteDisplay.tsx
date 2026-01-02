import React, { useState } from 'react';
import { ProcessedNote } from '../types';

interface NoteDisplayProps {
  note: ProcessedNote;
  fullTitle: string;
}

const NoteDisplay: React.FC<NoteDisplayProps> = ({ note, fullTitle }) => {
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied'>('idle');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(note.content);
      setCopyStatus('copied');
      setTimeout(() => setCopyStatus('idle'), 2000);
    } catch (err) {
      console.error('Failed to copy text: ', err);
    }
  };

  const handleDownload = () => {
    const blob = new Blob([note.content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${fullTitle}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="bg-white rounded-lg shadow border border-slate-200 overflow-hidden mb-6">
      <div className="bg-slate-50 px-4 py-3 border-b border-slate-200 flex justify-between items-center flex-wrap gap-2">
        <div>
          <h3 className="text-md font-bold text-slate-800">{fullTitle}</h3>
          <p className="text-xs text-slate-500">원본파일: {note.originalFileName}</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleCopy}
            className={`px-3 py-1.5 rounded text-xs font-medium transition-colors ${
              copyStatus === 'copied' 
                ? 'bg-green-600 text-white' 
                : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {copyStatus === 'copied' ? '복사됨' : '복사'}
          </button>
          <button
            onClick={handleDownload}
            className="px-3 py-1.5 rounded text-xs font-medium bg-slate-700 text-white hover:bg-slate-600 transition-colors"
          >
            TXT 저장
          </button>
        </div>
      </div>
      
      <div className="p-6 overflow-auto max-h-[300px] bg-white border-b border-slate-100">
        <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-slate-800 max-w-none">
          {note.content}
        </pre>
      </div>
    </div>
  );
};

export default NoteDisplay;
