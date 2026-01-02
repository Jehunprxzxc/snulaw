import { GoogleGenAI } from "@google/genai";
import { GEMINI_MODEL, SYSTEM_INSTRUCTION } from '../constants';

// Initialize the API client
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

interface GeneratedResult {
  titleSuffix: string;
  content: string;
}

export const generateLectureNotes = async (
  base64Audio: string,
  mimeType: string
): Promise<GeneratedResult> => {
  try {
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: mimeType,
              data: base64Audio
            }
          },
          {
            text: "위 오디오는 로스쿨 민법 강의입니다. 시스템 지시에 따라 교과서 페이지를 반드시 표기하고, 내용을 절대 요약하지 말고 최대한 길고 자세하게 서술하십시오. 오디오의 모든 뉘앙스와 예시를 교과서 문체로 옮겨 적으십시오."
          }
        ]
      },
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        temperature: 0.2,
        // Set a thinking budget to encourage the model to plan the comprehensive structure and recall details.
        // Also maximize output tokens to allow for very long texts.
        thinkingConfig: { thinkingBudget: 2048 },
        maxOutputTokens: 65536,
      }
    });

    const fullText = response.text || "";
    
    // Parse the response based on the instruction
    const lines = fullText.split('\n');
    let titleSuffix = "강의내용";
    let contentStartIndex = 0;

    // Look for SUMMARY: line
    for (let i = 0; i < Math.min(lines.length, 5); i++) {
      const line = lines[i].trim();
      if (line.startsWith('SUMMARY:')) {
        titleSuffix = line.replace('SUMMARY:', '').trim();
        contentStartIndex = i + 1;
        break;
      }
    }

    // Reassemble content removing the summary line
    let bodyContent = lines.slice(contentStartIndex).join('\n').trim();

    // Fallback if content is empty
    if (!bodyContent) {
      return { titleSuffix: "분석_오류", content: fullText };
    }

    // Post-processing: Enforce plain text by removing markdown bold syntax
    bodyContent = bodyContent.replace(/\*\*(.*?)\*\*/g, "'$1'"); // Replace **bold** with 'bold'
    bodyContent = bodyContent.replace(/__(.*?)__/g, "'$1'"); // Replace __bold__ with 'bold'
    
    // Explicitly prepend the title to the body content as requested
    const finalContent = `${titleSuffix}\n\n${bodyContent}`;

    return {
      titleSuffix,
      content: finalContent
    };

  } catch (error) {
    console.error("Gemini API Error:", error);
    throw new Error("강의 자료 생성 중 오류가 발생했습니다. 파일 길이나 형식을 확인해주세요.");
  }
};
