import os

import fitz  # PyMuPDF
from docx import Document


def extract_text(file_path):

    ext = os.path.splitext(file_path)[1].lower()

    if ext == ".pdf":

        text = ""

        pdf = fitz.open(file_path)

        try:
            for page in pdf:
                text += page.get_text()
        finally:
            pdf.close()

        return text

    elif ext == ".docx":

        doc = Document(file_path)

        text = "\n".join(
            para.text
            for para in doc.paragraphs
        )

        return text

    return ""
