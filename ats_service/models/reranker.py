"""
Cross-encoder reranker using cross-encoder/ms-marco-MiniLM-L6-v2.
Used to score how well a resume section matches the job description.
"""

from __future__ import annotations
import logging
from typing import Optional, List
import math
import numpy as np
from sentence_transformers.cross_encoder import CrossEncoder

logger = logging.getLogger(__name__)

_MODEL_NAME = "cross-encoder/ms-marco-MiniLM-L6-v2"
_instance: Optional["Reranker"] = None


def _sigmoid(x: float) -> float:
    """Normalise raw cross-encoder logit to [0, 1]."""
    return 1.0 / (1.0 + math.exp(-x))


class Reranker:
    """Singleton wrapper around the ms-marco cross-encoder."""

    def __init__(self) -> None:
        logger.info("Loading cross-encoder model: %s …", _MODEL_NAME)
        self._model = CrossEncoder(_MODEL_NAME, device="cpu", max_length=512)
        logger.info("Cross-encoder loaded.")

    # ── Public API ────────────────────────────────────────────────────────────

    def score_pair(self, query: str, passage: str) -> float:
        """
        Return a relevance score in [0, 100].
        query   — typically the job description
        passage — typically a resume section (experience / projects)
        """
        raw: float = self._model.predict([(query, passage)])[0]
        return float(_sigmoid(raw) * 100)

    def score_pairs(
        self,
        query: str,
        passages: List[str],
    ) -> List[float]:
        """Score a query against multiple passages. Returns list of [0, 100] scores."""
        pairs = [(query, p) for p in passages]
        raws: np.ndarray = self._model.predict(pairs)
        return [float(_sigmoid(r) * 100) for r in raws]


def get_reranker() -> Reranker:
    global _instance
    if _instance is None:
        _instance = Reranker()
    return _instance
