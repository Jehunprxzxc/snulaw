import React, { useState, useRef } from 'react';
import Header from './components/Header';
import AudioUploader from './components/AudioUploader';
import NoteDisplay from './components/NoteDisplay';
import { fileToBase64 } from './utils/fileUtils';
import { generateLectureNotes } from './services/geminiService';
import { AppStatus, ProcessedNote, UploadedFile } from './types';
import JSZip from 'jszip';

function App() {
  const [status, setStatus] = useState<AppStatus>(AppStatus.IDLE);
  const [projectName, setProjectName] = useState<string>("");
  const [processedNotes, setProcessedNotes] = useState<ProcessedNote[]>([]);
  const [pendingFiles, setPendingFiles] = useState<UploadedFile[]>([]);
  const [processingIndex, setProcessingIndex] = useState<number>(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleFilesSelect = (files: File[]) => {
    const newFiles = files.map(file => ({
      file,
      id: Math.random().toString(36).substr(2, 9)
    }));
    setPendingFiles(newFiles);
    setProcessedNotes([]);
    setProcessingIndex(0);
    setErrorMsg(null);
  };

  const startProcessing = async () => {
    if (!projectName.trim()) {
      alert("파일을 저장할 프로젝트 이름(예: '거북이')을 입력해주세요.");
      return;
    }
    if (pendingFiles.length === 0) return;

    setStatus(AppStatus.PROCESSING);
    
    const results: ProcessedNote[] = [];

    // Process sequentially
    for (let i = 0; i < pendingFiles.length; i++) {
      setProcessingIndex(i);
      const fileData = pendingFiles[i];
      try {
        const base64Data = await fileToBase64(fileData.file);
        const { titleSuffix, content } = await generateLectureNotes(base64Data, fileData.file.type);
        
        // Remove extension from original filename for the prefix
        const originalNameWithoutExt = fileData.file.name.replace(/\.[^/.]+$/, "");
        
        // Final Title Logic: [ProjectName] [OriginalFileName] ([GeneratedSummary])
        // We store the suffix here, NoteDisplay and Zip logic will combine them
        const finalTitleSuffix = `${originalNameWithoutExt} (${titleSuffix})`;

        results.push({
          originalFileName: fileData.file.name,
          generatedTitle: finalTitleSuffix,
          content: content,
          timestamp: new Date()
        });
        
        // Update state progressively
        setProcessedNotes(prev => [...prev, {
          originalFileName: fileData.file.name,
          generatedTitle: finalTitleSuffix,
          content: content,
          timestamp: new Date()
        }]);

      } catch (error: any) {
        console.error(`Error processing ${fileData.file.name}:`, error);
        results.push({
          originalFileName: fileData.file.name,
          generatedTitle: `${fileData.file.name} (처리실패)`,
          content: `오류 발생: ${error.message}`,
          timestamp: new Date()
        });
        setProcessedNotes(prev => [...prev, {
          originalFileName: fileData.file.name,
          generatedTitle: `${fileData.file.name} (처리실패)`,
          content: `오류 발생: ${error.message}`,
          timestamp: new Date()
        }]);
      }
    }

    setStatus(AppStatus.COMPLETED);
  };

  const handleDownloadAllZip = async () => {
    const zip = new JSZip();
    
    // Create a folder name simply based on project name to avoid confusion with mismatched ranges
    const folderName = `${projectName} 강의록 모음`;
    
    const folder = zip.folder(folderName);

    processedNotes.forEach((note) => {
      // Filename format: [ProjectName] [OriginalFile+Summary].txt
      // note.generatedTitle already contains "[OriginalFile] ([Summary])"
      const fileName = `${projectName} ${note.generatedTitle}.txt`;
      // Clean invalid chars
      const safeFileName = fileName.replace(/[\/\\?%*:|"<>]/g, '-');
      folder?.file(safeFileName, note.content);
    });

    const content = await zip.generateAsync({ type: "blob" });
    const url = URL.createObjectURL(content);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${folderName}.zip`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleReset = () => {
    setStatus(AppStatus.IDLE);
    setProcessedNotes([]);
    setPendingFiles([]);
    setProjectName("");
    setProcessingIndex(0);
    setErrorMsg(null);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Header />
      
      <main className="flex-1 w-full max-w-4xl mx-auto px-4 py-8">
        
        {status === AppStatus.IDLE && (
          <div className="space-y-6">
            <div className="bg-white p-8 rounded-lg shadow-sm border border-slate-200">
              <h2 className="text-xl font-bold text-slate-800 mb-4">강의록 일괄 생성</h2>
              <p className="text-slate-600 mb-6">
                변환할 강의 오디오 파일들을 선택하세요. (안정성을 위해 최대 6개 권장)<br/>
                <span className="text-sm text-slate-500">
                  * 파일명은 원본 파일명을 그대로 사용하며, 내용은 심화 학습용 줄글로 변환됩니다.<br/>
                  * <strong>판례번호 Hallucination 방지</strong> 및 <strong>Plain Text(볼드체 제거)</strong> 모드가 적용됩니다.
                </span>
              </p>
              
              <div className="mb-6">
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  프로젝트 이름 (파일 제목 접두어)
                </label>
                <input 
                  type="text"
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  placeholder="예: 거북이, 민법연습"
                  className="w-full px-4 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none bg-white text-slate-900"
                />
                <p className="mt-1 text-xs text-slate-500">
                  입력 예시: '거북이' 입력 시 → 파일명 '거북이 11-1 (주제).txt' 로 저장됨
                </p>
              </div>

              <AudioUploader onFilesSelect={handleFilesSelect} disabled={false} />

              {pendingFiles.length > 0 && (
                <div className="mt-6">
                  <h3 className="font-semibold text-slate-700 mb-2">선택된 파일 ({pendingFiles.length}개)</h3>
                  <ul className="bg-slate-50 rounded border border-slate-200 divide-y divide-slate-200 max-h-40 overflow-y-auto">
                    {pendingFiles.map((f, idx) => (
                      <li key={idx} className="px-4 py-2 text-sm text-slate-600 flex justify-between">
                        <span className="truncate">{f.file.name}</span>
                        <span className="text-slate-400">{(f.file.size / (1024*1024)).toFixed(1)} MB</span>
                      </li>
                    ))}
                  </ul>
                  <button
                    onClick={startProcessing}
                    className="mt-4 w-full bg-slate-900 text-white py-3 rounded-lg font-semibold hover:bg-slate-800 transition-colors shadow-md"
                  >
                    일괄 변환 시작하기 (최대 6개)
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {status === AppStatus.PROCESSING && (
          <div className="bg-white p-10 rounded-lg shadow-sm border border-slate-200 text-center">
            <div className="w-16 h-16 border-4 border-slate-200 border-t-indigo-600 rounded-full animate-spin mx-auto mb-6"></div>
            <h3 className="text-xl font-bold text-slate-800 mb-2">강의록 작성 중...</h3>
            <p className="text-slate-600">
              현재 <span className="font-bold text-indigo-600">{processingIndex + 1}</span> / {pendingFiles.length} 번째 파일을 처리하고 있습니다.
            </p>
            <p className="text-sm text-slate-400 mt-2">
              파일당 약 1~2분이 소요됩니다. 품질 유지를 위해 천천히 진행됩니다.
            </p>
            <div className="mt-6 w-full bg-slate-100 rounded-full h-2.5">
              <div 
                className="bg-indigo-600 h-2.5 rounded-full transition-all duration-500" 
                style={{ width: `${((processingIndex) / pendingFiles.length) * 100}%` }}
              ></div>
            </div>
            {processedNotes.length > 0 && (
              <div className="mt-8 text-left">
                <p className="text-sm font-semibold text-slate-500 mb-2">완료된 작업:</p>
                <ul className="space-y-1">
                  {processedNotes.map((note, idx) => (
                    <li key={idx} className="text-sm text-green-700">✓ {projectName} {note.generatedTitle}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {status === AppStatus.COMPLETED && (
          <div className="space-y-6">
            <div className="bg-white p-6 rounded-lg shadow-sm border border-slate-200 flex flex-col md:flex-row justify-between items-center gap-4">
              <div>
                <h2 className="text-xl font-bold text-slate-800">작업 완료 ({processedNotes.length}개)</h2>
                <p className="text-slate-500 text-sm mt-1">모든 파일이 심화 강의록으로 변환되었습니다.</p>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={handleDownloadAllZip}
                  className="px-6 py-2.5 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700 transition-colors shadow-sm flex items-center gap-2"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path></svg>
                  ZIP 일괄 다운로드
                </button>
                <button
                  onClick={handleReset}
                  className="px-4 py-2.5 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 font-medium"
                >
                  새 프로젝트
                </button>
              </div>
            </div>

            <div className="space-y-4">
              {processedNotes.map((note, idx) => (
                <NoteDisplay 
                  key={idx} 
                  note={note} 
                  fullTitle={`${projectName} ${note.generatedTitle}`}
                />
              ))}
            </div>
          </div>
        )}

      </main>

      <footer className="bg-slate-100 py-6 border-t border-slate-200">
        <div className="max-w-4xl mx-auto px-4 text-center text-slate-400 text-sm">
          <p>© {new Date().getFullYear()} Legal Lecture Scribe.</p>
        </div>
      </footer>
    </div>
  );
}

export default App;