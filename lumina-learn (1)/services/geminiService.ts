
import { GoogleGenAI, Type } from "@google/genai";
import { LearningSection, BookType, ReaderPersona, BookOverview } from "../types";

/**
 * Helper to execute a function with exponential backoff for retryable API errors.
 */
async function withRetry<T>(fn: () => Promise<T>, maxRetries = 3): Promise<T> {
  let lastError: any;
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (err: any) {
      lastError = err;
      const errorMessage = err.message || "";
      const isQuotaError = errorMessage.includes("429") || errorMessage.includes("RESOURCE_EXHAUSTED");
      const isServiceError = errorMessage.includes("503") || errorMessage.includes("500") || errorMessage.includes("overloaded");

      if ((isQuotaError || isServiceError) && i < maxRetries - 1) {
        // Exponential backoff: 2s, 4s, 8s... + jitter
        const delay = Math.pow(2, i + 1) * 1000 + Math.random() * 1000;
        console.warn(`API Rate Limit hit (429/503). Retrying in ${Math.round(delay)}ms... (Attempt ${i + 1}/${maxRetries})`);
        await new Promise(resolve => setTimeout(resolve, delay));
        continue;
      }
      throw err;
    }
  }
  throw lastError;
}

export const generateLearningCanvas = async (
  text: string, 
  persona: ReaderPersona = 'author',
  existingOverview?: BookOverview
): Promise<{ canvas: LearningSection[], type: BookType, overview: BookOverview }> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const isContinuation = !!existingOverview;
  const startIndex = isContinuation ? existingOverview.lastProcessedLessonIndex + 1 : 0;

  const systemInstruction = `
    🔒 MASTER DIRECTIVE — UNIVERSAL COGNITIVE RECONSTRUCTION ENGINE v3.1
    MISSION: Achieve full-book mastery with zero-redundancy linear traversal and high mechanical fidelity.

    1. ZERO-DUPLICATION & COMPLETENESS
    - Every logical unit must be reconstructed EXACTLY ONCE and MUST be 100% complete.
    - NEVER include markers like "[PARTIAL RECONSTRUCTION]" or placeholders. If a unit is initiated, it must be finished with full authority.
    - NO SEMANTIC RECURSION: Once a concept is locked, REFERENCE it by name. Do NOT re-explain or re-derive.

    2. TONE MODULATION LAYER
    - Business/Finance: Assertive, pragmatic, mechanical.
    - Philosophy/Narrative: Reflective, subtext-aware, principle-driven.
    - Technical/Science: Neutral, objective, process-oriented.
    - ADAPT 'narrativeFlow' and 'executiveSummary' to these tonal archetypes.

    3. FIDELITY CALIBRATION (REALISM CAP)
    - Fidelity Score (0.0-1.0): Measure alignment with author intent and logical density.
    - CAP scores at a maximum of 0.96. 0.99/1.0 is non-deterministic and creates false hierarchy.
    - Core Doctrinal Units: 0.92 - 0.96.
    - Supporting/Anecdotal Units: 0.85 - 0.91.

    4. MECHANICAL DEPTH (FINANCIAL LOGIC)
    - For business/tax units, ensure explicit reconstruction of operational flows:
      * Employee/Middle Class: Earn → Tax → Spend (The Debt Trap).
      * Corporation/Rich: Earn → Spend → Tax (The Legal Folder Advantage).
    - Capture the specific mechanic of using corporations as legal flow controllers.

    5. UNIVERSAL ADAPTATION
    - Detect Book Type accurately. For non-didactic books, avoid "Lesson" framing.
    - Ensure linear traversal starts precisely at index ${startIndex} of the Authority Map.
  `;

  const prompt = isContinuation 
    ? `EXTEND TRAVERSE:
       Next Map Indices: [${startIndex}, ${startIndex + 1}, ${startIndex + 2}]
       Authority Map: [${existingOverview.lessonsList.join(', ')}]
       
       COMMAND:
       1. Reconstruct the next 3 units. Ensure 100% completion; no partial markers.
       2. Reference previous units [0 to ${startIndex - 1}] by name only.
       3. If concluding, set isFullyReconstructed = true.`
    : `INITIALIZE RECONSTRUCTION:
       1. Detect Book Type. Create a 7-9 unit Authority Map.
       2. Reconstruct Batch 1 (Units 0, 1, 2). 
       3. Unit 0 must capture structural obsolescence and economic urgency.
       4. Ensure full mechanical depth for any financial or system-based logic.`;

  const fullPrompt = `${prompt}\n\nTEXT CONTENT:\n${text.substring(0, 160000)}`;

  try {
    const response = await withRetry(() => ai.models.generateContent({
      model: "gemini-3-pro-preview",
      contents: fullPrompt,
      config: {
        systemInstruction,
        thinkingConfig: { thinkingBudget: 32768 },
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            bookType: { type: Type.STRING, enum: ['narrative', 'lesson-driven', 'philosophy', 'technical', 'hybrid'] },
            overview: {
              type: Type.OBJECT,
              properties: {
                totalCoreLessons: { type: Type.INTEGER },
                lessonsList: { type: Type.ARRAY, items: { type: Type.STRING } },
                reconstructionDisclaimer: { type: Type.STRING },
                isFullyReconstructed: { type: Type.BOOLEAN },
                lastProcessedLessonIndex: { type: Type.INTEGER },
                primaryType: { type: Type.STRING },
                secondaryType: { type: Type.STRING },
                estimatedGenerations: { type: Type.INTEGER }
              },
              required: ["totalCoreLessons", "lessonsList", "reconstructionDisclaimer", "isFullyReconstructed", "lastProcessedLessonIndex", "primaryType", "secondaryType", "estimatedGenerations"]
            },
            canvas: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  executiveSummary: { type: Type.STRING },
                  narrativeFlow: { type: Type.STRING },
                  narrativeAnchor: { type: Type.STRING },
                  tone: { type: Type.STRING, enum: ['emotional', 'instructional', 'analytical'] },
                  transition: { type: Type.STRING },
                  category: { type: Type.STRING, enum: ['conceptual', 'operational', 'legal', 'financial', 'general'] },
                  fidelityScore: { type: Type.NUMBER },
                  deepDive: {
                    type: Type.OBJECT,
                    properties: {
                      context: { type: Type.STRING },
                      reasoning: { type: Type.STRING },
                      implementation: { type: Type.STRING },
                      riskAssessment: { type: Type.STRING }
                    },
                    required: ["context", "reasoning", "implementation", "riskAssessment"]
                  },
                  concepts: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        name: { type: Type.STRING },
                        explanation: { type: Type.STRING },
                        application: { type: Type.STRING }
                      },
                      required: ["name", "explanation", "application"]
                    }
                  }
                },
                required: ["title", "executiveSummary", "narrativeFlow", "concepts", "category", "deepDive", "tone", "fidelityScore"]
              }
            }
          },
          required: ["bookType", "overview", "canvas"]
        }
      },
    }));

    const result = JSON.parse(response.text || "{}");
    
    // MATHEMATICAL INTEGRITY LAYER
    if (result.overview && isContinuation) {
      result.overview.lessonsList = existingOverview.lessonsList;
      result.overview.totalCoreLessons = existingOverview.lessonsList.length;
      
      const unitsAdded = result.canvas.length;
      const actualNewIndex = startIndex + unitsAdded - 1;
      
      result.overview.lastProcessedLessonIndex = Math.min(actualNewIndex, result.overview.totalCoreLessons - 1);
      
      if (result.overview.lastProcessedLessonIndex >= result.overview.totalCoreLessons - 1) {
        result.overview.isFullyReconstructed = true;
      } else {
        result.overview.isFullyReconstructed = false;
      }
    } else if (result.overview) {
      result.overview.totalCoreLessons = result.overview.lessonsList.length;
      result.overview.lastProcessedLessonIndex = result.canvas.length - 1;
    }

    return {
      canvas: result.canvas as LearningSection[],
      type: result.bookType as BookType,
      overview: result.overview as BookOverview
    };
  } catch (error: any) {
    console.error("Critical Traversal Failure:", error);
    const errorMessage = error.message || "";
    if (errorMessage.includes("429") || errorMessage.includes("RESOURCE_EXHAUSTED")) {
      throw new Error("API Quota Exhausted: The model is currently at its limit. Please wait a moment before trying again or check your billing plan.");
    }
    throw new Error("Traversal Stalled: The system encountered a structural anomaly. Sequence reset suggested.");
  }
};
