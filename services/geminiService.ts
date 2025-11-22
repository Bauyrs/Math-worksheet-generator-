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
                  description: "The math problem. Use BLOCK ($$) for main equations, and INLINE ($) for variables/text." 
                },
                answer: { 
                  type: Type.STRING, 
                  description: "The answer. Use BLOCK ($$) or INLINE ($) as appropriate." 
                },
                steps: { 
                  type: Type.ARRAY, 
                  description: "Detailed step-by-step solution.",
                  items: {
                    type: Type.STRING,
                    description: "One step. Use INLINE ($) for numbers/vars to ensure text flows/wraps correctly."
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
    
    FORMATTING RULES (LATEX):
    - **USE INLINE MATH ($...$) FOR FLOW**: For variables ($x$), numbers ($5$), or short terms ($2x$) inside a sentence, ALWAYS use single dollar signs. This allows the text to wrap and drop to the next line properly.
    - **USE BLOCK MATH ($$...$$) FOR EMPHASIS**: Use double dollar signs for the main equation or the final answer to center it on its own line.
    - **NO PLAIN TEXT MATH**: Do not write "x = 5" in plain text. Write "$x = 5$" or "$$ x = 5 $$".
    
    CORRECT STEP EXAMPLES (Good Text Flow):
    - "First, subtract $5$ from both sides to isolate the variable." (Uses inline math, text wraps normally)
    - "We get the equation: $$ 2x = 10 $$" (Uses block math for the result)
    - "Finally, divide by $2$ to find that $x = 5$."
    
    INCORRECT EXAMPLES (Bad Flow):
    - "First, subtract $$ 5 $$ from both sides." (This breaks the line at '5' and looks disjointed)

    CONTENT REQUIREMENTS:
    - Problems: Clear mathematical questions.
    - Answers: The final result.
    - Steps: Logical breakdown using inline math for the narrative and block math for key equations.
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