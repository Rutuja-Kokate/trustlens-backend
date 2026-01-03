import express from "express";
import { z } from "zod";
import { analyzePostSchema } from "../models/post.schema.js";
import { analyzeText } from "../services/textAnalysis.service.js";
import { analyzeTextWithLLM } from "../services/llmAnalysis.service.js";
import { calculateFinalScore } from "../services/scoring.service.js";
import { downloadImage } from "../utils/fetchImage.js";
import { analyzeImageMetadata } from "../services/imageMetadata.service.js";
import { traceImage } from "../services/imageTracing.service.js";
import { calculateImageCredibility } from "../services/imageScoring.service.js";

const router = express.Router();

// Valid verdict values
const VALID_VERDICTS = ["Reliable", "Questionable", "High Risk"];

/**
 * Normalizes verdict to only allow valid values
 * @param {string} verdict - The verdict to normalize
 * @returns {string} Normalized verdict
 */
function normalizeVerdict(verdict) {
  if (typeof verdict === "string" && VALID_VERDICTS.includes(verdict)) {
    return verdict;
  }
  return "High Risk";
}

router.post("/", async (req, res, next) => {
  try {
    // Validate request
    const validatedData = analyzePostSchema.parse(req.body);

    // Analyze text (always performed)
    const textAnalysis = analyzeText(validatedData.text);

    // Normalize text verdict to only allow valid values
    textAnalysis.verdict = normalizeVerdict(textAnalysis.verdict);

    // LLM analysis (with error handling - don't crash if it fails)
    let llmResult = null;
    try {
      llmResult = await analyzeTextWithLLM(validatedData.text);
      console.log("✅ LLM Analysis Result:", JSON.stringify(llmResult, null, 2));
      
      // Merge LLM explanation into textAnalysis
      if (llmResult && llmResult.explanation) {
        textAnalysis.explanation = llmResult.explanation;
      }
    } catch (error) {
      // Log error but continue with rule-based analysis
      console.warn("⚠️ LLM analysis failed, using rule-based analysis only:", error.message);
      // Continue without LLM result
    }

    // Image analysis (only if imageUrl is provided)
    let imageAnalysis = { status: "skipped" };

    if (validatedData.imageUrl) {
      try {
        // Attempt to download image (never throws - returns result object)
        const downloadResult = await downloadImage(validatedData.imageUrl);

        if (downloadResult.success && downloadResult.buffer) {
          // Image downloaded successfully - process it
          try {
            const metadata = analyzeImageMetadata(downloadResult.buffer);
            const tracing = traceImage(downloadResult.buffer);
            const { score: credibilityScore, verdict } = calculateImageCredibility(metadata, tracing);

            imageAnalysis = {
              status: "processed",
              metadata,
              tracing,
              credibilityScore,
              verdict
            };
          } catch (error) {
            // Handle any errors during image processing gracefully
            console.error(`[Image Analysis] Processing error: ${error.message}`);
            imageAnalysis = { status: "skipped" };
          }
        } else {
          // Image download failed - set to "skipped"
          console.warn(`[Image Analysis] Skipped due to download failure: ${downloadResult.error}`);
          imageAnalysis = { status: "skipped" };
        }
      } catch (error) {
        // Extra safety net - should never reach here, but handle just in case
        console.error(`[Image Analysis] Unexpected error: ${error.message}`);
        imageAnalysis = { status: "skipped" };
      }
    }

    // Calculate final score combining text and image analysis
    const finalResult = calculateFinalScore(textAnalysis, imageAnalysis);

    // Return response with textAnalysis (including explanation if LLM succeeded), imageAnalysis, and finalResult
    res.json({
      success: true,
      textAnalysis,
      imageAnalysis,
      finalResult
    });
  } catch (error) {
    // Handle Zod validation errors
    if (error instanceof z.ZodError) {
      const validationError = new Error(error.errors[0].message);
      validationError.statusCode = 400;
      return next(validationError);
    }
    // All other errors go to error handler
    next(error);
  }
});

export default router;
