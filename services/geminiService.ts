import { GoogleGenAI, Type, Schema } from "@google/genai";
import { WorksheetData } from '../types';

// Define the schema for the 3-level worksheet structure
const worksheetSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    topic: { type: Type.STRING, description: "The mathematical topic." },
    difficulty: { type: Type.STRING, description: "The general difficulty level inferred from the topic." },
    title: { type: Type.STRING, description: "Title of the worksheet." },
    levels: {
      type: Type.ARRAY,
      description: "Exactly 3 levels of difficulty (Level 1, Level 2, Level 3).",
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING, description: "e.g., 'Level 1'" },
          description: { type: Type.STRING, description: "Brief description." },
          problems: {
            type: Type.ARRAY,
            description: "Exactly 6 mathematical problems (equations) for this level.",
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.INTEGER, description: "Problem number" },
                question: { 
                  type: Type.STRING, 
                  description: "The math equation. MUST use LaTeX BLOCK syntax ($$ ... $$). NEVER use inline ($)." 
                },
                answer: { 
                  type: Type.STRING, 
                  description: "The answer. MUST use LaTeX BLOCK syntax ($$ ... $$)." 
                },
                steps: { 
                  type: Type.ARRAY, 
                  description: "Detailed step-by-step solution.",
                  items: {
                    type: Type.STRING,
                    description: "One step. STRICTLY FORMAT ALL MATH/NUMBERS WITH DOUBLE DOLLAR SIGNS ($$ x $$). NEVER USE SINGLE $."
                  }
                }
              },
              required: ["id", "question", "answer", "steps"]
            }
          }
        },
        required: ["title", "description", "problems"]
      }
    }
  },
  required: ["topic", "difficulty", "title", "levels"]
};

export const generateWorksheet = async (topic: string, instructions?: string): Promise<WorksheetData> => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API Key is missing. Please check your environment configuration.");
  }

  const ai = new GoogleGenAI({ apiKey });

  const prompt = `
    Create a mathematics worksheet for the topic: "${topic}".
    ${instructions ? `\nIMPORTANT TEACHER INSTRUCTIONS/CONSTRAINTS: ${instructions}\n` : ''}
    
    STRUCTURE REQUIREMENTS:
    1. Create exactly 3 LEVELS of difficulty.
    2. Each level must have exactly 6 PROBLEMS.
    
    CRITICAL FORMATTING RULES (LATINX FORM / BLOCK LATEX ONLY):
    - **ABSOLUTELY NO INLINE MATH ($)**: You are strictly FORBIDDEN from using single dollar signs.
    - **USE DISPLAY BLOCK LATEX ($$) FOR EVERYTHING**: Every single mathematical term, variable, number, or equation MUST be wrapped in double dollar signs ($$).
    - **NO PLAIN TEXT MATH**: Do not write "x = 5" in plain text. Write "$$ x = 5 $$".
    - Even for simple numbers in steps, use LaTeX blocks: "Divide by $$ 2 $$".
    
    CORRECT STEP EXAMPLES:
    - "First, subtract $$ 5 $$ from both sides."
    - "We get: $$ 2x = 10 $$"
    - "The solution is $$ x = 5 $$"
    
    INCORRECT EXAMPLES (DO NOT DO THIS):
    - "First, subtract 5 from both sides." (Plain text number)
    - "We get: $ 2x = 10 $" (Inline math - FORBIDDEN)
    - "The solution is x = 5" (Plain text variable)

    CONTENT REQUIREMENTS:
    - Problems: The 'question' field should be strictly the equation/problem wrapped in $$ ... $$.
    - Answers: The final result in LaTeX display mode $$ ... $$.
    - Steps: A clear, logical breakdown.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: worksheetSchema,
        temperature: 0.7, 
      }
    });

    const text = response.text;
    if (!text) {
      throw new Error("No content generated from Gemini.");
    }

    return JSON.parse(text) as WorksheetData;
  } catch (error) {
    console.error("Error generating worksheet:", error);
    throw error;
  }
};