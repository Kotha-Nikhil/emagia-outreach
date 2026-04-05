"""Load PDF documents into the RAG vector store"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from pathlib import Path
try:
    import PyPDF2
except ImportError:
    print("Installing PyPDF2...")
    os.system(f"{sys.executable} -m pip install PyPDF2")
    import PyPDF2

from app.rag.vector_store import VectorStore
from app.config import settings

DOCS_PATH = settings.rag_docs_path


def extract_text_from_pdf(pdf_path: str) -> str:
    """Extract text from a PDF file"""
    text = []
    try:
        with open(pdf_path, "rb") as f:
            reader = PyPDF2.PdfReader(f)
            for page in reader.pages:
                page_text = page.extract_text()
                if page_text:
                    text.append(page_text)
    except Exception as e:
        print(f"  Error reading {pdf_path}: {e}")
    return "\n\n".join(text)


def chunk_text(text: str, chunk_size: int = 1000, overlap: int = 200) -> list[str]:
    """Split text into overlapping chunks"""
    chunks = []
    start = 0
    while start < len(text):
        end = start + chunk_size
        chunk = text[start:end]
        if chunk.strip():
            chunks.append(chunk)
        start = end - overlap
    return chunks


def load_documents():
    """Load all PDFs from the docs folder into the vector store"""
    print(f"Loading documents from: {DOCS_PATH}")
    
    pdf_files = list(Path(DOCS_PATH).glob("*.pdf"))
    if not pdf_files:
        print(f"No PDF files found in {DOCS_PATH}")
        return
    
    print(f"Found {len(pdf_files)} PDF files")
    
    vector_store = VectorStore()
    
    all_chunks = []
    all_metadatas = []
    all_ids = []
    
    for pdf_path in pdf_files:
        print(f"\nProcessing: {pdf_path.name}")
        
        text = extract_text_from_pdf(str(pdf_path))
        if not text:
            print(f"  No text extracted from {pdf_path.name}")
            continue
        
        print(f"  Extracted {len(text)} characters")
        
        chunks = chunk_text(text)
        print(f"  Created {len(chunks)} chunks")
        
        doc_name = pdf_path.stem
        for i, chunk in enumerate(chunks):
            all_chunks.append(chunk)
            all_metadatas.append({
                "source": pdf_path.name,
                "document": doc_name,
                "chunk_index": i,
                "product_category": doc_name.lower().replace(" ", "_").replace("-", "_"),
            })
            all_ids.append(f"{doc_name}_{i}")
    
    if not all_chunks:
        print("\nNo chunks to add to vector store")
        return
    
    print(f"\nAdding {len(all_chunks)} chunks to vector store...")
    
    try:
        vector_store.add_documents(
            documents=all_chunks,
            metadatas=all_metadatas,
            ids=all_ids,
        )
        print("Successfully added documents to vector store!")
    except Exception as e:
        print(f"Error adding to vector store: {e}")
        raise
    
    print("\nTesting retrieval...")
    results = vector_store.query("accounts receivable management", n_results=3)
    print(f"Found {len(results['documents'][0]) if results['documents'] else 0} results for 'accounts receivable management'")
    
    if results['documents'] and results['documents'][0]:
        print("\nTop result preview:")
        print(results['documents'][0][0][:300] + "...")


if __name__ == "__main__":
    load_documents()
