"""
LLM feedback generator using Qwen2.5-0.5B-Instruct.
Used ONLY for generating human-readable resume improvement suggestions,
not for calculating the ATS score itself.
"""

from __future__ import annotations
import logging
from typing import Optional, List, Dict
import torch
from transformers import AutoModelForCausalLM, AutoTokenizer, pipeline

logger = logging.getLogger(__name__)

_MODEL_NAME = "Qwen/Qwen2.5-0.5B-Instruct"
_instance: Optional["LLMFeedback"] = None


class LLMFeedback:
    """Singleton wrapper around Qwen LLM for feedback generation."""

    def __init__(self) -> None:
        logger.info("Loading LLM for feedback: %s …", _MODEL_NAME)
        
        # Load small instruct model. 0.5B fits comfortably in memory.
        self.tokenizer = AutoTokenizer.from_pretrained(_MODEL_NAME)
        self.model = AutoModelForCausalLM.from_pretrained(
            _MODEL_NAME, 
            torch_dtype=torch.float32, # CPU friendly
            device_map="cpu",
            low_cpu_mem_usage=True
        )
        
        self.pipe = pipeline(
            "text-generation",
            model=self.model,
            tokenizer=self.tokenizer,
            max_new_tokens=200,
            do_sample=True,
            temperature=0.7,
            top_p=0.9,
        )
        logger.info("LLM loaded.")

    def generate_suggestions(
        self, 
        ats_score: int, 
        missing_skills: List[str], 
        weaknesses: List[str]
    ) -> List[Dict[str, str]]:
        """
        Generate exactly 3 actionable suggestions.
        Returns format: [{"title": "...", "reason": "..."}, ...]
        """
        # If the resume is basically perfect or empty, handle gracefully
        if not weaknesses and not missing_skills:
            return [{"title": "Keep it up", "reason": "Your resume is highly optimized."}]

        prompt = (
            f"<|im_start|>system\n"
            f"You are an expert technical recruiter providing resume feedback. "
            f"Keep your answers concise and professional. Do NOT use markdown. "
            f"Return exactly 3 bullet points starting with '* '.\n<|im_end|>\n"
            f"<|im_start|>user\n"
            f"Resume Score: {ats_score}/100\n"
            f"Missing Skills: {', '.join(missing_skills[:5])}\n"
            f"Weaknesses: {', '.join(weaknesses)}\n"
            f"Provide 3 actionable tips to improve this resume.\n<|im_end|>\n"
            f"<|im_start|>assistant\n"
        )

        try:
            output = self.pipe(prompt)[0]["generated_text"]
            # Extract just the assistant response
            response = output.split("<|im_start|>assistant\n")[-1].strip()
            
            # Parse bullet points
            lines = [line.strip().lstrip("*").lstrip("-").strip() for line in response.split("\n") if line.strip()]
            suggestions = []
            
            for line in lines:
                if ":" in line:
                    title, reason = line.split(":", 1)
                    suggestions.append({"title": title.strip(), "reason": reason.strip()})
                else:
                    # Fallback if LLM didn't format with a colon
                    words = line.split()
                    title = " ".join(words[:4]) + "..."
                    suggestions.append({"title": title, "reason": line})

            # Ensure we have max 3
            return suggestions[:3]
        except Exception as e:
            logger.error("LLM generation failed: %s", e)
            return [
                {"title": "Add missing skills", "reason": f"Consider adding: {', '.join(missing_skills[:3])}"},
                {"title": "Improve weaknesses", "reason": "Address formatting and impact metric gaps."},
            ]


def get_llm_feedback() -> LLMFeedback:
    global _instance
    if _instance is None:
        _instance = LLMFeedback()
    return _instance
