"""
Singleton embedder using BAAI/bge-base-en-v1.5 via sentence-transformers.
Returns L2-normalised numpy arrays suitable for cosine similarity.
"""

from __future__ import annotations
import logging
from typing import Optional, Union, List
import numpy as np
from sentence_transformers import SentenceTransformer
from sklearn.metrics.pairwise import cosine_similarity as _cos_sim

logger = logging.getLogger(__name__)

_MODEL_NAME = "BAAI/bge-base-en-v1.5"
_instance: Optional["Embedder"] = None


class Embedder:
    """Thread-safe singleton wrapper around the BGE embedding model."""

    def __init__(self) -> None:
        logger.info("Loading BGE embedding model: %s …", _MODEL_NAME)
        self._model = SentenceTransformer(_MODEL_NAME, device="cpu")
        logger.info("BGE model loaded.")

    # ── Public API ────────────────────────────────────────────────────────────

    def embed(self, texts: Union[str, List[str]]) -> np.ndarray:
        """
        Embed one or many texts.
        Returns a 2-D array of shape (N, D), L2-normalised.
        Single strings are returned as shape (1, D).
        """
        if isinstance(texts, str):
            texts = [texts]
        # BGE models benefit from the query prefix during retrieval
        embeddings = self._model.encode(
            texts,
            normalize_embeddings=True,
            show_progress_bar=False,
            batch_size=32,
        )
        return embeddings  # np.ndarray (N, D) float32

    def similarity(self, a: Union[str, List[str]], b: Union[str, List[str]]) -> np.ndarray:
        """
        Cosine similarity matrix between two sets of texts.
        Returns shape (len(a), len(b)).
        """
        emb_a = self.embed(a)
        emb_b = self.embed(b)
        return _cos_sim(emb_a, emb_b)

    def pairwise_score(self, text_a: str, text_b: str) -> float:
        """Scalar cosine similarity in [0, 1] between two texts."""
        score = self.similarity(text_a, text_b)[0, 0]
        return float(np.clip(score, 0.0, 1.0))


def get_embedder() -> Embedder:
    """Return the singleton Embedder, creating it on first call."""
    global _instance
    if _instance is None:
        _instance = Embedder()
    return _instance
