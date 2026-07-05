"""
resume_parser.py

Utility functions for extracting plain text from uploaded resume files.

Supported formats:
- PDF (.pdf)
- Microsoft Word (.docx)
"""

from io import BytesIO
import re

import pdfplumber
from docx import Document


def extract_text_from_pdf(file_bytes: bytes) -> str:
    """
    Extract plain text from a PDF document.

    Parameters
    ----------
    file_bytes : bytes
        Raw bytes of the uploaded PDF file.

    Returns
    -------
    str
        Extracted text from all pages in the PDF.

    Raises
    ------
    ValueError
        If the PDF is corrupted, unreadable, or contains no extractable text
        (for example, a scanned/image-based PDF).
    """

    try:
        extracted_pages = []

        with pdfplumber.open(BytesIO(file_bytes)) as pdf:
            for page in pdf.pages:
                page_text = page.extract_text()

                if page_text:
                    extracted_pages.append(page_text.strip())

        extracted_text = "\n\n".join(extracted_pages).strip()

        if not extracted_text:
            raise ValueError(
                "No readable text was found in the PDF. "
                "The file may be scanned or image-based. "
                "Please upload a text-based PDF."
            )

        # Clean up (cid:XXX) artifacts using regex (common in custom/embedded PDF fonts)
        extracted_text = re.sub(r"\(cid:\d+\)", "•", extracted_text)

        return extracted_text

    except ValueError:
        raise

    except Exception as e:
        raise ValueError(
            f"Unable to read the PDF file. "
            f"The file may be corrupted or invalid.\nDetails: {str(e)}"
        ) from e


def extract_text_from_docx(file_bytes: bytes) -> str:
    """
    Extract plain text from a Microsoft Word (.docx) document.

    This function extracts text from:
    - Paragraphs
    - Tables (all rows and cells)

    Parameters
    ----------
    file_bytes : bytes
        Raw bytes of the uploaded DOCX file.

    Returns
    -------
    str
        Extracted plain text.

    Raises
    ------
    ValueError
        If the DOCX file is corrupted, unreadable,
        or contains no readable text.
    """

    try:
        document = Document(BytesIO(file_bytes))

        extracted_text = []

        # -------------------------
        # Extract paragraphs
        # -------------------------
        for paragraph in document.paragraphs:
            text = paragraph.text.strip()

            if text:
                extracted_text.append(text)

        # -------------------------
        # Extract tables
        # -------------------------
        for table in document.tables:
            for row in table.rows:
                row_text = []

                for cell in row.cells:
                    cell_text = cell.text.strip()

                    if cell_text:
                        row_text.append(cell_text)

                if row_text:
                    extracted_text.append(" | ".join(row_text))

        final_text = "\n".join(extracted_text).strip()

        if not final_text:
            raise ValueError(
                "No readable text was found in the DOCX file."
            )

        return final_text

    except ValueError:
        raise

    except Exception as e:
        raise ValueError(
            f"Unable to read the DOCX file. "
            f"The file may be corrupted or invalid.\nDetails: {str(e)}"
        ) from e


def extract_resume_text(filename: str, file_bytes: bytes) -> str:
    """
    Main entry point for extracting text from a resume.

    The function automatically detects the file type using
    the filename extension and calls the appropriate parser.

    Supported formats:
    - .pdf
    - .docx

    Parameters
    ----------
    filename : str
        Original uploaded filename.

    file_bytes : bytes
        Raw file bytes.

    Returns
    -------
    str
        Extracted plain text from the resume.

    Raises
    ------
    ValueError
        If the file format is unsupported.
    """

    extension = filename.lower().split(".")[-1]

    if extension == "pdf":
        return extract_text_from_pdf(file_bytes)

    if extension == "docx":
        return extract_text_from_docx(file_bytes)

    raise ValueError(
        f"Unsupported file format: '.{extension}'. "
        "Please upload a PDF (.pdf) or Word (.docx) resume."
    )