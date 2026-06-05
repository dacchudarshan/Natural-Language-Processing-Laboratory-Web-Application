# Natural-Language-Processing-Laboratory-Web-Application
Web-based NLP Laboratory using Python, Flask, NLTK, and SQLite for Text Preprocessing, Morphological Analysis, Stemming, Lemmatization, POS Tagging, and Phrase Chunking.

An industry-level, real-time Natural Language Processing (NLP) web laboratory built with Python Flask, NLTK, spaCy, Bootstrap 5, Chart.js, and DataTables.

This application allows students, researchers, and developers to explore, execute, and compare core NLP tasks interactively in a single-page glassmorphic dashboard.

---

## Technical Architecture

The application is structured modularly to separate business logic from the routing and representation layers:

```
NLP_LAB/
│
├── app.py                  # Core Flask Application, Database & NLP initializers
├── requirements.txt        # Package dependencies
├── README.md               # Installation & Run Guide
│
├── modules/
│   ├── preprocessing.py    # Word/Sent Tokenization & Cleaning
│   ├── morphology.py       # Prefix/Suffix Analysis & Inflection Generation
│   ├── stemming.py         # Stemmer Comparison (Porter, Lancaster, WordNet)
│   ├── postagger.py        # POS Tagging and human-readable lexicon details
│   └── chunker.py          # Regexp Shallow Parser & JSON tree serializer
│
├── templates/
│   └── index.html          # Single Page glassmorphic dashboard template
│
└── static/
    ├── css/
    │   └── styles.css      # Dark/Light themes, Glassmorphism, tree layouts
    └── js/
        └── main.js         # AJAX Fetch handlers, Chart.js, DataTables, & PDF/CSV exports
```

---

## Key Features

1. **Text Preprocessing:** Tokenizes, lowercases, and strips stopwords, punctuation, and numbers with real-time token counts, word frequencies, and token distributions plotted in Chart.js.
2. **Morphological Analysis:** Rules-based and lemmatization-backed decomposition of a single word into Prefix, Root Word, and Suffix.
3. **Morphological Generation:** Generates valid English derivations and inflections from a root word, validated using NLTK WordNet, and labels their POS categories inside an interactive DataTable.
4. **Stemming & Lemmatization:** Compares Porter Stemmer, Lancaster Stemmer, and POS-aware WordNet Lemmatization side-by-side.
5. **POS Tagger:** Color-coded grammatical badges (Noun=Blue, Verb=Green, Adjective=Orange, Adverb=Purple) with tooltip descriptions and category count distributions.
6. **Syntactic Chunker:** Parses custom grammars (default NP, VP, PP) and renders collapsible, interactive hierarchical CSS parse trees.
7. **Viva Voce Section:** 6 categories of questions, detailed answers, and structural linguistic explanations.
8. **Extra Utilities:**
   - Light mode toggle with state retention.
   - Result History database utilizing local SQLite storage.
   - Live Server Event Logs console.
   - Export result cards as PDFs.
   - Download token and comparison tables as CSV files.
   - Single-click copy output to clipboard.
   - Example inputs loaded on demand.

---

## Installation & Setup Guide

### Prerequisites
- Python 3.11, 3.12, or 3.13
- Internet connection (for initial NLTK corpora and spaCy model downloads)

### Step 1: Create a Virtual Environment
In the root directory of the project, run:
```bash
python3 -m venv .venv
```

### Step 2: Activate the Virtual Environment
- **On macOS/Linux:**
  ```bash
  source .venv/bin/activate
  ```
- **On Windows (PowerShell):**
  ```powershell
  .venv\Scripts\Activate.ps1
  ```

### Step 3: Install Dependencies
```bash
pip install --upgrade pip
pip install -r requirements.txt
```

---

## Running the Application

To boot up the Flask development server, execute:
```bash
python3 app.py
```

### Server Initialization Note
During the very first launch, the application will automatically:
1. Connect and initialize the local SQLite database (`nlp_lab.db`).
2. Verify and download necessary NLTK datasets (`punkt`, `stopwords`, `words`, `wordnet`, `averaged_perceptron_tagger`, `omw-1.4`).
3. Verify and download the spaCy `en_core_web_sm` model.

Once the console logs display:
```
[INFO] Starting Natural Language Processing Laboratory Flask server...
* Running on http://127.0.0.1:5000
```
Open your web browser and navigate to **`http://127.0.0.1:5000`** to access the dashboard.
