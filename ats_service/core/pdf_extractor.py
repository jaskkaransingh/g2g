"""
PDF text extraction utilities.
Tries pdfplumber first for clean structured layout text, falls back to PyMuPDF.
"""

import io
import logging
import pdfplumber
import fitz  # PyMuPDF

logger = logging.getLogger(__name__)

def extract_text_from_pdf_bytes(pdf_bytes: bytes) -> str:
    """
    Extract text from PDF bytes.
    First attempts pdfplumber for better layout preservation,
    falls back to PyMuPDF if it fails.
    """
    text = ""
    try:
        with pdfplumber.open(io.BytesIO(pdf_bytes)) as pdf:
            pages = []
            for page in pdf.pages:
                page_text = page.extract_text(layout=True)
                if page_text:
                    pages.append(page_text)
            text = "\n\n".join(pages)
            
        if not text.strip():
            raise ValueError("pdfplumber returned empty text")
            
    except Exception as e:
        logger.warning("pdfplumber failed (%s), falling back to PyMuPDF...", e)
        try:
            doc = fitz.open(stream=pdf_bytes, filetype="pdf")
            pages = []
            for page in doc:
                pages.append(page.get_text("text"))
            text = "\n\n".join(pages)
        except Exception as e2:
            logger.error("Both extractors failed: %s", e2)
            return ""

    return text.strip()
