"""
pdf_generator.py

Converts a plain-text tailored resume (produced by groq_service.generate_tailored_resume)
into a clean, ATS-friendly PDF using reportlab.

ATS (Applicant Tracking System) parsers work best with:
  - Single-column layouts with simple flowing text
  - Standard fonts (Helvetica, Times, etc.)
  - No tables, text boxes, images, or multi-column tricks
  - Clear section headers followed by body text

This module provides two public functions:
  1. parse_resume_sections()  – splits the plain text into (header, lines) tuples
  2. generate_resume_pdf()    – builds the PDF from those sections
"""

from __future__ import annotations

from typing import List, Tuple

# ---------------------------------------------------------------------------
# reportlab imports
# ---------------------------------------------------------------------------
# SimpleDocTemplate  – high-level "pour content into pages" builder
# Paragraph          – the primary flowable for text with rich styling
# Spacer             – adds vertical whitespace between flowables
# HRFlowable         – draws a thin horizontal line (we use it under headers)
# getSampleStyleSheet – provides built-in base styles we can customise
# ParagraphStyle      – lets us create/override individual text styles
# enums               – alignment constants (TA_LEFT, TA_CENTER, etc.)
# units               – convenience constants: inch, cm, mm, etc.
from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import LETTER
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import (
    HRFlowable,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
)

# ---------------------------------------------------------------------------
# Constants – easy to tweak in one place
# ---------------------------------------------------------------------------

# Page margins (0.75 inch keeps content well within the printable area
# while maximising usable space – a common resume convention).
PAGE_MARGIN = 0.75 * inch

# Font choices – Helvetica is a built-in reportlab font so it needs no
# embedding.  It's also one of the most reliably parsed fonts by ATS
# systems because it maps directly to a standard PDF base-14 font.
FONT_NAME = "Helvetica"
FONT_NAME_BOLD = "Helvetica-Bold"

# Font sizes
HEADER_FONT_SIZE = 13.5  # Section headers (EXPERIENCE, SKILLS, …)
BODY_FONT_SIZE = 10.5    # Regular body text
BULLET_FONT_SIZE = 10.5  # Bullet-point items

# Leading = line height.  A leading of ~1.35× the font size gives a
# comfortable, readable density without wasting vertical space.
BODY_LEADING = 14
BULLET_LEADING = 14

# Spacing (in points) inserted *above* each section header to visually
# separate sections.  14 pt ≈ one blank line at body-text size.
SPACE_BEFORE_HEADER = 14

# Bullet indentation: the bullet character sits at `leftIndent` and the
# wrapped text hangs at `firstLineIndent` relative to that.  Together
# they create a classic "hanging indent" look.
BULLET_LEFT_INDENT = 12   # How far the whole block shifts right
BULLET_FIRST_LINE = -10   # Negative = the first line (with the bullet)
                           # sticks out to the left of subsequent lines

# Characters we recognise as bullet markers at the start of a line.
BULLET_MARKERS = ("-", "•", "–", "◦", "*", "‣")


# ===================================================================
# 1. Section Parser
# ===================================================================

def parse_resume_sections(text: str) -> List[Tuple[str, List[str]]]:
    """Parse a plain-text resume into a list of (section_name, content_lines) tuples.

    **Header detection rule**: a line is treated as a section header when
    *every alphabetic character* on that line is uppercase, the line is
    reasonably short (≤60 chars – long body lines that happen to be
    upper-case are unlikely to be headers), and the line contains at
    least one letter.

    Args:
        text: The full plain-text resume.  Section headers are expected
              to be ALL CAPS lines (e.g. "SUMMARY", "EXPERIENCE").

    Returns:
        A list of tuples.  Each tuple is ``(section_name, lines)`` where
        *section_name* is the header string (or ``""`` for content that
        appears before any header) and *lines* is a list of non-empty,
        stripped body-text strings belonging to that section.

    Examples:
        >>> sections = parse_resume_sections("SUMMARY\\nGreat dev.\\n\\nSKILLS\\nPython")
        >>> sections[0]
        ('SUMMARY', ['Great dev.'])
        >>> sections[1]
        ('SKILLS', ['Python'])
    """

    # Edge case: empty / whitespace-only input → nothing to parse
    if not text or not text.strip():
        return []

    sections: List[Tuple[str, List[str]]] = []
    current_header: str = ""      # "" means "no header seen yet"
    current_lines: List[str] = []

    for raw_line in text.splitlines():
        line = raw_line.strip()

        # Skip blank lines – they don't carry content and would just
        # create empty entries in the body-line lists.
        if not line:
            continue

        if _is_section_header(line):
            # Flush the previous section (if it has any content)
            # before starting a new one.
            if current_lines or current_header:
                sections.append((current_header, current_lines))
            current_header = line
            current_lines = []
        else:
            current_lines.append(line)

    # Don't forget the last section after the loop ends.
    if current_lines or current_header:
        sections.append((current_header, current_lines))

    return sections


def _is_section_header(line: str) -> bool:
    """Return True if *line* looks like an ALL-CAPS section header.

    Criteria:
      1. The line contains at least one alphabetic character.
      2. Every alphabetic character is uppercase.
      3. The line is short (≤60 characters) – this avoids treating a
         long body sentence written in caps as a header.
    """
    if len(line) > 60:
        return False
    has_alpha = False
    for ch in line:
        if ch.isalpha():
            has_alpha = True
            if ch.islower():
                return False  # lowercase letter → not a header
    return has_alpha  # must have at least one letter


# ===================================================================
# 2. PDF Generator
# ===================================================================

def generate_resume_pdf(tailored_resume_text: str, output_path: str) -> str:
    """Build an ATS-friendly PDF from a plain-text tailored resume.

    The function parses the text into sections (via ``parse_resume_sections``),
    then lays out each section with reportlab flowables:

    - **Section headers** are rendered in Helvetica-Bold at 13.5 pt with
      extra space above and a subtle horizontal rule below.
    - **Body text** is rendered in Helvetica at 10.5 pt.
    - **Bullet lines** (starting with ``-``, ``•``, etc.) get hanging
      indentation so wrapped text aligns neatly.

    Args:
        tailored_resume_text: The full plain-text resume produced by
            ``groq_service.generate_tailored_resume()``.
        output_path: Filesystem path where the PDF will be saved
            (e.g. ``"output/resume.pdf"``).

    Returns:
        The *output_path* string, for convenient chaining.

    Raises:
        ValueError: If the input text is empty or produces no parseable
            sections.
    """

    # ------------------------------------------------------------------
    # Input validation
    # ------------------------------------------------------------------
    if not tailored_resume_text or not tailored_resume_text.strip():
        raise ValueError(
            "tailored_resume_text is empty — nothing to generate a PDF from."
        )

    sections = parse_resume_sections(tailored_resume_text)

    if not sections:
        raise ValueError(
            "Parsing produced no sections — the resume text may be "
            "malformed or contain only whitespace."
        )

    # ------------------------------------------------------------------
    # Build custom paragraph styles
    # ------------------------------------------------------------------
    # We start from the built-in stylesheet and then define our own
    # named styles on top of it.  This keeps things organised and
    # avoids re-creating style objects for every paragraph.
    styles = getSampleStyleSheet()

    # Style for section headers (EXPERIENCE, SKILLS, …)
    style_header = ParagraphStyle(
        "ResumeHeader",
        parent=styles["Heading2"],      # inherit sensible defaults
        fontName=FONT_NAME_BOLD,
        fontSize=HEADER_FONT_SIZE,
        leading=HEADER_FONT_SIZE + 4,   # slightly more than font size
        spaceBefore=SPACE_BEFORE_HEADER, # gap above each new section
        spaceAfter=2,                    # tight gap before the rule
        textColor=colors.HexColor("#1a1a1a"),  # near-black for readability
        alignment=TA_LEFT,
    )

    # Style for regular body lines
    style_body = ParagraphStyle(
        "ResumeBody",
        parent=styles["Normal"],
        fontName=FONT_NAME,
        fontSize=BODY_FONT_SIZE,
        leading=BODY_LEADING,
        spaceBefore=1,
        spaceAfter=1,
        textColor=colors.HexColor("#222222"),
        alignment=TA_LEFT,
    )

    # Style for bullet-point lines — identical to body but with a
    # hanging indent so the bullet character sits to the left of
    # the wrapped text block.
    style_bullet = ParagraphStyle(
        "ResumeBullet",
        parent=style_body,
        fontSize=BULLET_FONT_SIZE,
        leading=BULLET_LEADING,
        leftIndent=BULLET_LEFT_INDENT,
        firstLineIndent=BULLET_FIRST_LINE,
    )

    # ------------------------------------------------------------------
    # Create the document template
    # ------------------------------------------------------------------
    # SimpleDocTemplate handles page breaks, margins, and the build()
    # loop that converts a list of Flowable objects into PDF pages.
    doc = SimpleDocTemplate(
        output_path,
        pagesize=LETTER,
        topMargin=PAGE_MARGIN,
        bottomMargin=PAGE_MARGIN,
        leftMargin=PAGE_MARGIN,
        rightMargin=PAGE_MARGIN,
        title="Tailored Resume",
        author="ATS Resume Builder",
    )

    # ------------------------------------------------------------------
    # Assemble the story (list of flowables)
    # ------------------------------------------------------------------
    # In reportlab, a "story" is simply a Python list of Flowable
    # objects (Paragraph, Spacer, HRFlowable, etc.) that get rendered
    # in order, flowing across pages as needed.
    story: list = []

    for idx, (header, lines) in enumerate(sections):
        # --- Section header ---
        if header:
            # Add extra vertical space before headers (except the very
            # first section, which is already at the top of the page).
            if idx > 0:
                story.append(Spacer(1, SPACE_BEFORE_HEADER))

            # Render the header text.  We use xml-escaped text in
            # Paragraph because reportlab's Paragraph interprets a
            # limited subset of HTML/XML for inline styling.
            story.append(Paragraph(_escape_xml(header), style_header))

            # A thin horizontal rule below the header gives a subtle
            # visual separator without confusing ATS parsers (it's just
            # a drawn line, not a table border).
            story.append(
                HRFlowable(
                    width="100%",
                    thickness=0.5,            # half a point — very subtle
                    color=colors.HexColor("#999999"),  # light grey
                    spaceBefore=1,
                    spaceAfter=6,             # breathing room before body text
                )
            )

        # --- Body lines ---
        for line in lines:
            if _is_bullet_line(line):
                # Normalise the bullet character to a consistent bullet
                # point (•) for a polished look, then render with the
                # hanging-indent style.
                cleaned = _normalise_bullet(line)
                story.append(Paragraph(_escape_xml(cleaned), style_bullet))
            else:
                story.append(Paragraph(_escape_xml(line), style_body))

    # ------------------------------------------------------------------
    # Build the PDF
    # ------------------------------------------------------------------
    # doc.build() iterates through the story, lays out each flowable,
    # and writes the finished pages to the output file.
    doc.build(story)

    return output_path


# ===================================================================
# 3. Private Helper Utilities
# ===================================================================

def _escape_xml(text: str) -> str:
    """Escape characters that have special meaning in reportlab's XML parser.

    reportlab's ``Paragraph`` uses a mini-XML parser internally, so raw
    ``<``, ``>``, and ``&`` in the resume text would break rendering.
    """
    text = text.replace("&", "&amp;")   # ampersand MUST be first
    text = text.replace("<", "&lt;")
    text = text.replace(">", "&gt;")
    return text


def _is_bullet_line(line: str) -> bool:
    """Return True if *line* starts with a recognised bullet marker."""
    for marker in BULLET_MARKERS:
        if line.startswith(marker):
            return True
    return False


def _normalise_bullet(line: str) -> str:
    """Replace the leading bullet marker with a consistent '•' character.

    This handles lines like ``"- Built REST APIs"`` or ``"* Led a team"``
    and converts them to ``"• Built REST APIs"`` / ``"• Led a team"``
    for visual consistency in the PDF.
    """
    for marker in BULLET_MARKERS:
        if line.startswith(marker):
            # Strip the marker and any whitespace immediately after it,
            # then prepend the standard bullet.
            remainder = line[len(marker):].lstrip()
            return f"•  {remainder}"
    return line  # fallback: return unchanged
