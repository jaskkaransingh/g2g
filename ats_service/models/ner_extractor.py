"""
Zero-shot Named Entity Recognition using GLiNER.
Used to extract skills, job titles, education, and years of experience.
"""

from __future__ import annotations
import logging
from typing import Optional, Dict, List, Set
from gliner import GLiNER

logger = logging.getLogger(__name__)

_MODEL_NAME = "urchade/gliner_medium-v2.1"
_instance: Optional["NERExtractor"] = None

# We ask GLiNER to find these entity types in the text.
_LABELS = [
    "Skill",
    "Programming Language",
    "Framework",
    "Tool",
    "Job Title",
    "Company",
    "University",
    "Degree",
    "Certification",
    "Duration",
]

class NERExtractor:
    """Singleton wrapper around GLiNER for resume entity extraction."""

    def __init__(self) -> None:
        logger.info("Loading GLiNER model: %s …", _MODEL_NAME)
        # Using CPU. For GLiNER, medium is quite fast even on CPU.
        self._model = GLiNER.from_pretrained(_MODEL_NAME, load_onnx_model=False)
        logger.info("GLiNER loaded.")

    def extract(self, text: str) -> Dict[str, List[str]]:
        """
        Extract entities from text.
        Returns a dict mapping label to a list of unique string values.
        """
        if not text.strip():
            return {label: [] for label in _LABELS}

        # GLiNER works best on chunked text if it's very long, 
        # but for resumes (usually < 2000 words), passing it directly is mostly fine.
        # We limit to first 10,000 chars to avoid memory blowouts.
        text = text[:10000]

        entities = self._model.predict_entities(text, _LABELS, flat_ner=True, threshold=0.4)
        
        results: Dict[str, Set[str]] = {label: set() for label in _LABELS}
        for ent in entities:
            label = ent["label"]
            val = ent["text"].strip()
            if len(val) > 1: # ignore single char noise
                results[label].add(val)

        return {k: sorted(list(v)) for k, v in results.items()}


def get_ner_extractor() -> NERExtractor:
    global _instance
    if _instance is None:
        _instance = NERExtractor()
    return _instance
