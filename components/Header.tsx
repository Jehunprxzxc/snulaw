import React from 'react';

const Header: React.FC = () => {
  return (
    <header className="bg-slate-900 text-white py-6 shadow-md">
      <div className="max-w-4xl mx-auto px-4">
        <h1 className="text-2xl font-bold tracking-tight">민법 강의록 생성기 (Lecture to Text)</h1>
        <p className="mt-2 text-slate-300 text-sm">
          강의 음성 파일을 업로드하면, 교과서 스타일의 상세한 텍스트 학습 자료로 변환합니다.
        </p>
      </div>
    </header>
  );
};

export default Header;
