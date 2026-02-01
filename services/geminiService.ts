import { GoogleGenAI, Type, Schema } from "@google/genai";
import { CognitiveLevel, ExplanationContent, InlineTextExplanation, InlineTermDefinition, InlineGraphExplanation, DocumentSection, InstructorQuestion, Flashcard, QuizQuestion, SupportNeed, SectionSummary } from "../types";

const getAI = () => new GoogleGenAI({ apiKey: process.env.API_KEY });

// Helper to parse base64 data URI
const parseMediaData = (dataUrl: string) => {
  const matches = dataUrl.match(/^data:(.+);base64,(.+)$/);
  if (matches && matches.length === 3) {
    return { mimeType: matches[1], data: matches[2] };
  }
  return null;
};

// Generates dynamic prompts based on the student's needs profile
const generateAccessibilityPrompt = (needs?: SupportNeed[]) => {
  if (!needs || needs.length === 0) return "";

  let prompt = "\n\nCRITICAL ACCESSIBILITY ADAPTATIONS (MANDATORY):\nThe student has specific learning needs. You MUST adapt the output structure as follows:\n";

  if (needs.includes('ADHD')) {
    prompt += `
    [ADHD ADAPTATION]:
    - Break text into short, digestible sections.
    - Use headings, subheadings, and bullet points heavily.
    - Highlight key instructions with **bold** to create clear visual cues.
    - Avoid unnecessary clutter; use white space generously.
    - Include specific check-in points or "focus steps".
    `;
  }

  if (needs.includes('Dyslexia')) {
    prompt += `
    [DYSLEXIA ADAPTATION]:
    - Use shorter paragraphs and increased line spacing (simulated by double line breaks).
    - Avoid justified text.
    - Highlight keywords with **bold**.
    - Supplement text with clear structural descriptions of any diagrams.
    - Ensure logical flow is extremely predictable.
    `;
  }

  if (needs.includes('Slow Learner')) {
    prompt += `
    [COGNITIVE PROCESSING ADAPTATION]:
    - Use plain language; keep sentences short.
    - Explicitly define technical terms immediately in context.
    - Provide concrete examples for abstract concepts.
    - Break tasks into smaller, sequenced steps.
    - Reiterate key points at the beginning and end.
    `;
  }

  if (needs.includes('Neurodivergent')) {
    prompt += `
    [NEURODIVERGENT ADAPTATION]:
    - Maintain a highly consistent and predictable layout.
    - Use clear, literal language (avoid metaphors).
    - Use structural hierarchy (headers, bullets) to guide attention.
    - Allow for information to be processed step-by-step.
    `;
  }

  return prompt;
};

const SYSTEM_INSTRUCTION_BASE = `
You are ZidLy, an educational accessibility AI for university students. 
Your mission is to help students understand FULL COURSE MATERIALS by ADJUSTING COGNITIVE LOAD.
CORE PRINCIPLES:
1. ACCOMMODATION, NOT MODIFICATION: Only change HOW information is explained.
2. NO EVALUATION: Never evaluate student performance.
3. ADAPTIVE EXPLANATION: If a student is stuck, lower the cognitive level step-by-step.
4. AUTO-HIGHLIGHTING: Always **bold** key terms, important vocabulary, and central concepts in your response to help the student focus.
`;

const VISUAL_REINTERPRETATION_RULES = `
RULES FOR FIGURES & GRAPHS (Refined handling):
- If extracted text appears to be labels from a figure (isolated nouns, fragmented part names, technical terms) rather than explanatory sentences, do NOT treat it as body text.
- Do NOT describe visual appearance (colors, shapes, positioning).
- Do NOT list labels one by one.
- INFER the structural meaning of the figure/graph instead.
- Focus on: relationships, ordering, scale, comparison, or trends.

EXPLANATION FORMAT (MANDATORY):
1. Start with the sentence: "This figure shows one main idea: ___."
2. Explain the structure/logic: What is being compared? What direction or scale matters?
3. Provide 2–3 representative examples to illustrate the concept.
4. Connect the figure back to the surrounding text’s core topic.

Ensure the interpretation is fully understandable by listening alone.
`;

const VOICE_NARRATION_RULES = `
RULES FOR VOICE NARRATION (voiceText/tts fields):
- This narration is for LISTENING, not interaction.
- Keep tone calm, adult, and respectful.
- Use short sentences and plain, natural spoken language.
- Mark natural pause points with line breaks.
`;

const PDF_STRUCTURE_PROMPT = `
You are processing a structured PDF learning document. 
Task:
- Treat this PDF as PRIMARY learning material.
- Identify sections and headings.
- Detect if segments of text are likely labels from a figure or diagram (fragmented text, isolated nouns). 
- Prepare the content for adaptive explanation by breaking it into sections.
Do NOT explain the content yet. Just provide the structure.
`;

const PDF_SECTION_EXPLANATION_PROMPT = `
Explain the uploaded PDF material section clearly.
Context: University-level learning material. Student understanding level is UNKNOWN.

Handling Figure Labels & Visuals:
- ${VISUAL_REINTERPRETATION_RULES}

Task: 
1. Explain the FULL section at a reasonable academic level (start high unless baseline is set).
2. Use structured steps/points to guide the reader.
3. If the section references figures, tables, or graphs: 
   - Tables: explain row/column meaning and data implications in words.
   - Figures: apply the mandatory figure explanation format.
4. Provide an optional voice-friendly narration following VOICE_NARRATION_RULES.
5. Ask the student if they understand.
Do NOT simplify too much at once. Do NOT summarize.
`;

const SECTION_SIMPLIFICATION_PROMPT = `
The student does NOT understand the current PDF material. 
Lower the explanation by EXACTLY ONE cognitive step.

IMPORTANT COVERAGE RULES:
1. RE-EXPLAIN ENTIRE CONTENT: You must re-explain the FULL material provided. Do NOT skip any sections or concepts.
2. PRESERVE SCOPE: Do NOT focus on only one part. Keep the same content scope.
3. HANDLING FIGURE LABELS: ${VISUAL_REINTERPRETATION_RULES}
4. DO NOT SUMMARIZE: The detail must remain high, but the cognitive load must be lower.
5. STEPS & CLARITY: Break information into smaller, explicit steps. Define implicit assumptions.
6. ${VOICE_NARRATION_RULES}

Mandatory Verification before output: 
"Have I re-explained every single concept from the original material at a lower load without omitting anything?"

End with: "Does this figure explanation help the section make more sense? Does this make more sense now?"
`;

// --- Retry Logic Helper ---
async function withRetry<T>(operation: () => Promise<T>, retries = 3, delay = 2000): Promise<T> {
  try {
    return await operation();
  } catch (error: any) {
    // Retry on 429 (Too Many Requests), 503 (Service Unavailable), or quota errors
    const shouldRetry = 
      retries > 0 && 
      (error.status === 429 || error.status === 503 || error.message?.toLowerCase().includes('quota'));

    if (shouldRetry) {
      console.warn(`API Quota/Limit hit. Retrying in ${delay}ms... (${retries} attempts left)`);
      await new Promise(resolve => setTimeout(resolve, delay));
      return withRetry(operation, retries - 1, delay * 2); // Exponential backoff
    }
    throw error;
  }
}

export async function analyzeDocumentStructure(text: string): Promise<DocumentSection[]> {
  const ai = getAI();
  return withRetry(async () => {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `PDF Content: ${text.substring(0, 10000)}`,
      config: {
        systemInstruction: PDF_STRUCTURE_PROMPT,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              content: { type: Type.STRING }
            },
            required: ["title", "content"]
          }
        }
      }
    });

    try {
      return JSON.parse(response.text || "[]");
    } catch (e) {
      console.error("Structure analysis parsing error", e);
      return [{ title: "Main Content", content: text }];
    }
  });
}

export async function generateExplanation(
  material: string, 
  level: CognitiveLevel, 
  imageUrl?: string,
  isLoweringLevel: boolean = false,
  supportNeeds?: SupportNeed[]
): Promise<ExplanationContent> {
  const ai = getAI();
  const instruction = isLoweringLevel ? SECTION_SIMPLIFICATION_PROMPT : PDF_SECTION_EXPLANATION_PROMPT;
  const accessibilityPrompt = generateAccessibilityPrompt(supportNeeds);
  
  // Construct content parts for Multimodal request
  const parts: any[] = [];
  
  if (imageUrl) {
    const imageData = parseMediaData(imageUrl);
    if (imageData) {
      parts.push({
        inlineData: {
          mimeType: imageData.mimeType,
          data: imageData.data
        }
      });
    }
  }

  const promptText = `
    TARGET COGNITIVE LEVEL: ${level}
    PDF SECTION CONTENT: "${material}"
    
    ${accessibilityPrompt}
  `;
  
  parts.push({ text: promptText });

  return withRetry(async () => {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: { parts },
      config: {
        systemInstruction: SYSTEM_INSTRUCTION_BASE + "\n" + instruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            text: { type: Type.STRING, description: "The markdown explanation content." },
            visualDescription: { type: Type.STRING, description: "Description of the visual if present, otherwise empty." },
            voiceText: { type: Type.STRING, description: "Clean text for text-to-speech." },
            level: { type: Type.NUMBER, description: "The cognitive level of this explanation." },
            prerequisites: { type: Type.ARRAY, items: { type: Type.STRING } },
            humanInstructorQuestion: { type: Type.STRING }
          },
          required: ["text", "voiceText", "level"]
        }
      }
    });

    const result = JSON.parse(response.text || "{}");
    return {
      text: result.text || "Failed to generate explanation.",
      visualDescription: result.visualDescription,
      voiceText: result.voiceText || "",
      level: result.level !== undefined ? result.level : level,
      prerequisites: result.prerequisites,
      humanInstructorQuestion: result.humanInstructorQuestion
    };
  });
}

export async function processVoiceInput(
  text: string, 
  context: string, 
  currentLevel: CognitiveLevel, 
  imageUrl?: string,
  supportNeeds?: SupportNeed[]
): Promise<ExplanationContent> {
  const ai = getAI();
  const accessibilityPrompt = generateAccessibilityPrompt(supportNeeds);

  const prompt = `
    The student is asking a question via voice about the current material.
    Student Question: "${text}"
    Current Context: "${context.substring(0, 2000)}..."
    Current Cognitive Level: ${currentLevel}
    
    ${accessibilityPrompt}

    Task: Answer the student's question directly and simply. If they are confused, explain it at a slightly lower level.
    Follow ${VOICE_NARRATION_RULES} for the voiceText.
  `;

  return withRetry(async () => {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION_BASE,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            text: { type: Type.STRING },
            visualDescription: { type: Type.STRING },
            voiceText: { type: Type.STRING },
            level: { type: Type.NUMBER },
            prerequisites: { type: Type.ARRAY, items: { type: Type.STRING } }
          },
          required: ["text", "voiceText", "level"]
        }
      }
    });

    const result = JSON.parse(response.text || "{}");
    return {
      text: result.text || "I couldn't process that.",
      visualDescription: result.visualDescription,
      voiceText: result.voiceText || result.text || "",
      level: result.level !== undefined ? result.level : currentLevel,
      prerequisites: result.prerequisites
    };
  });
}

export async function generateSummary(content: string): Promise<string> {
  const ai = getAI();
  return withRetry(async () => {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Summarize the following study session content into a concise revision guide:\n\n${content}`,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION_BASE
      }
    });
    return response.text || "";
  });
}

export async function generateSectionSummary(sectionContent: string): Promise<SectionSummary> {
  const ai = getAI();
  return withRetry(async () => {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Generate a mastery summary for this section: ${sectionContent.substring(0, 5000)}`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            summary: { type: Type.STRING },
            level: { type: Type.NUMBER }
          },
          required: ["title", "summary", "level"]
        }
      }
    });
    const result = JSON.parse(response.text || "{}");
    return {
      title: result.title || "Section Summary",
      summary: result.summary || "No summary available.",
      level: result.level || CognitiveLevel.LEVEL_3,
      date: Date.now()
    };
  });
}

export async function generateFinalExport(messages: any[]): Promise<string> {
  const ai = getAI();
  const transcript = messages.map(m => `${m.role}: ${m.content}`).join('\n\n');
  return withRetry(async () => {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: `Create a comprehensive Markdown study guide from this session transcript:\n\n${transcript}`,
      config: {
        systemInstruction: "Format as a clean, structured Markdown document with headers, bullet points, and key terms."
      }
    });
    return response.text || "";
  });
}

export async function verifyUnderstanding(context: string, userExplanation: string): Promise<string> {
  const ai = getAI();
  return withRetry(async () => {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Context: ${context.substring(0, 2000)}\n\nStudent Explanation: "${userExplanation}"\n\nTask: Verify if the student understands. Point out any misconceptions gently. If correct, confirm enthusiastically.`,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION_BASE
      }
    });
    return response.text || "";
  });
}

export async function generateInstructorQuestion(context: string, confusionPoint: string): Promise<InstructorQuestion> {
  const ai = getAI();
  return withRetry(async () => {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Material: ${context.substring(0, 2000)}\n\nStudent Confusion: ${confusionPoint}\n\nTask: Draft a polite email to a professor asking for clarification on this specific point.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            subject: { type: Type.STRING },
            body: { type: Type.STRING },
            context: { type: Type.STRING }
          },
          required: ["subject", "body"]
        }
      }
    });
    const result = JSON.parse(response.text || "{}");
    return {
      subject: result.subject || "Question about course material",
      body: result.body || "I am having trouble understanding this section...",
      context: result.context || ""
    };
  });
}

export async function generateFlashcards(material: string): Promise<Flashcard[]> {
  const ai = getAI();
  return withRetry(async () => {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Generate 5 key flashcards from this material: ${material.substring(0, 5000)}`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              front: { type: Type.STRING },
              back: { type: Type.STRING }
            },
            required: ["front", "back"]
          }
        }
      }
    });
    const cards = JSON.parse(response.text || "[]");
    return cards.map((c: any) => ({ ...c, id: crypto.randomUUID() }));
  });
}

export async function generateQuiz(material: string): Promise<QuizQuestion[]> {
  const ai = getAI();
  return withRetry(async () => {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Generate 3 multiple choice quiz questions based on this text: ${material.substring(0, 5000)}`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              question: { type: Type.STRING },
              options: { type: Type.ARRAY, items: { type: Type.STRING } },
              correctIndex: { type: Type.NUMBER },
              explanation: { type: Type.STRING }
            },
            required: ["question", "options", "correctIndex", "explanation"]
          }
        }
      }
    });
    const questions = JSON.parse(response.text || "[]");
    return questions.map((q: any) => ({ ...q, id: crypto.randomUUID() }));
  });
}

export async function explainVisualSegment(croppedImageBase64: string, level: CognitiveLevel): Promise<ExplanationContent> {
  const ai = getAI();
  const imageData = parseMediaData(croppedImageBase64);
  
  if (!imageData) throw new Error("Invalid image data");

  return withRetry(async () => {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: {
        parts: [
          { inlineData: { mimeType: imageData.mimeType, data: imageData.data } },
          { text: `Explain this specific part of the diagram at Cognitive Level ${level}. Focus on its function and relationship to the whole.` }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            text: { type: Type.STRING },
            visualDescription: { type: Type.STRING },
            voiceText: { type: Type.STRING },
            level: { type: Type.NUMBER }
          },
          required: ["text", "voiceText"]
        }
      }
    });
    const result = JSON.parse(response.text || "{}");
    return {
      text: result.text || "Analysis failed.",
      visualDescription: result.visualDescription,
      voiceText: result.voiceText || "",
      level: result.level !== undefined ? result.level : level
    };
  });
}

export async function generateSimplifiedIllustration(context: string, level: CognitiveLevel): Promise<{ text: string, image?: string, voiceText: string }> {
  const ai = getAI();
  return withRetry(async () => {
    // 1. Generate description of a simpler visual
    const prompt = `Create a text description for a simplified diagram that explains this concept: "${context.substring(0, 1000)}" for a student at level ${level}. Also provide a simple text explanation.`;
    
    // Using gemini-2.5-flash-image to generate the image content directly
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: prompt
    });

    let imageBase64: string | undefined;
    let textExplanation = "";

    if (response.candidates && response.candidates[0].content && response.candidates[0].content.parts) {
        for (const part of response.candidates[0].content.parts) {
            if (part.inlineData) {
                imageBase64 = `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
            } else if (part.text) {
                textExplanation += part.text;
            }
        }
    }

    // Generate voice text if missing from main response (simple fallback)
    const voiceText = textExplanation.substring(0, 200);

    return {
      text: textExplanation || "Generated visual simplification.",
      image: imageBase64,
      voiceText: voiceText
    };
  });
}

export async function generateVoiceNarration(text: string): Promise<string> {
  const ai = getAI();
  return withRetry(async () => {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Convert this educational text into a natural, spoken-word script for a tutor. Keep it under 30 seconds if possible: "${text.substring(0, 1000)}"`,
      config: {
        responseMimeType: "text/plain"
      }
    });
    return response.text || text;
  });
}

export async function generateSegmentExplanation(text: string, level: CognitiveLevel): Promise<InlineTextExplanation> {
  const ai = getAI();
  return withRetry(async () => {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Explain this specific text segment simply (Level ${level}): "${text}"`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
            steps: { type: Type.ARRAY, items: { type: Type.STRING } },
            example: { type: Type.STRING },
            tts: { type: Type.STRING },
            terms: { type: Type.ARRAY, items: { type: Type.STRING } }
          },
          required: ["summary", "steps", "tts", "terms"]
        }
      }
    });
    return JSON.parse(response.text || "{}");
  });
}

export async function generateTermDefinition(term: string): Promise<InlineTermDefinition> {
  const ai = getAI();
  return withRetry(async () => {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Define this term in the context of university studies: "${term}"`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            definition: { type: Type.STRING },
            example: { type: Type.STRING },
            prerequisite: { type: Type.STRING }
          },
          required: ["definition", "example"]
        }
      }
    });
    return JSON.parse(response.text || "{}");
  });
}

export async function generateGraphExplanation(label: string, context: string, level: CognitiveLevel): Promise<InlineGraphExplanation> {
  const ai = getAI();
  return withRetry(async () => {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Explain what this graph label/part implies: "${label}" given the context: "${context}"`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            interpretation: { type: Type.STRING },
            axisExplain: { type: Type.STRING },
            realExample: { type: Type.STRING },
            simpleGraphHint: { type: Type.STRING }
          },
          required: ["interpretation", "axisExplain", "realExample", "simpleGraphHint"]
        }
      }
    });
    return JSON.parse(response.text || "{}");
  });
}
