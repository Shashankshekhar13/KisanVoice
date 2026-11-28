"""Keyword retrieval (TF-IDF) over the markdown knowledge base. No API key, no downloads."""
import re
from dataclasses import dataclass
from pathlib import Path

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

KB_DIR = Path(__file__).resolve().parents[3] / "knowledge_base" / "documents"


@dataclass
class Chunk:
    doc_id: str
    title: str
    section: str
    text: str


def load_chunks(kb_dir: Path = KB_DIR) -> list[Chunk]:
    chunks = []
    for path in sorted(kb_dir.glob("*.md")):
        raw = path.read_text(encoding="utf-8")
        m = re.match(r"#\s+(.+)", raw)
        title = m.group(1).strip() if m else path.stem
        parts = re.split(r"^##\s+(.+)$", raw, flags=re.M)
        for heading, body in zip(parts[1::2], parts[2::2]):
            if body.strip():
                chunks.append(Chunk(path.stem, title, heading.strip(), body.strip()))
    return chunks


class Retriever:
    def __init__(self, chunks: list[Chunk] | None = None):
        self.chunks = chunks if chunks is not None else load_chunks()
        self.vec = TfidfVectorizer(ngram_range=(1, 2), sublinear_tf=True,
                                   token_pattern=r"(?u)[\w\u0900-\u097F]+")
        self.matrix = (self.vec.fit_transform(
            [f"{c.title} {c.section} {c.text}" for c in self.chunks]) if self.chunks else None)

    def search(self, query: str, top_k: int = 3, doc_id: str | None = None, min_score: float = 0.05):
        if not self.chunks:
            return []
        sims = cosine_similarity(self.vec.transform([query]), self.matrix)[0]
        out = []
        for i in sorted(range(len(sims)), key=lambda k: sims[k], reverse=True):
            if sims[i] < min_score:
                break
            if doc_id and self.chunks[i].doc_id != doc_id:
                continue
            out.append((self.chunks[i], float(sims[i])))
            if len(out) == top_k:
                break
        return out

    def sections(self, doc_id: str) -> dict[str, str]:
        return {c.section: c.text for c in self.chunks if c.doc_id == doc_id}

    def title(self, doc_id: str) -> str:
        return next((c.title for c in self.chunks if c.doc_id == doc_id), doc_id)
