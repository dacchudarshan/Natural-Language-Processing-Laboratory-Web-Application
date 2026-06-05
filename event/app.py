import os
import sys
import json
import time
import sqlite3
import datetime
import traceback
from flask import Flask, render_template, request, jsonify

# Flask initialization
app = Flask(__name__)
DB_PATH = os.path.join(os.path.abspath(os.path.dirname(__file__)), "nlp_lab.db")

# Thread-safe in-memory log list for user visibility
system_logs = []

def log_event(level, message):
    timestamp = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S.%f")[:-3]
    log_entry = f"[{timestamp}] {level.upper()}: {message}"
    print(log_entry)
    system_logs.append(log_entry)
    # Keep only the last 150 logs
    if len(system_logs) > 150:
        system_logs.pop(0)

# Initialize database
def init_db():
    try:
        conn = sqlite3.connect(DB_PATH)
        cursor = conn.cursor()
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS history (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                timestamp TEXT DEFAULT CURRENT_TIMESTAMP,
                experiment_type TEXT NOT NULL,
                input_text TEXT NOT NULL,
                output_data TEXT NOT NULL,
                execution_time_ms REAL NOT NULL
            )
        """)
        conn.commit()
        conn.close()
        log_event("info", "SQLite Database initialized successfully.")
    except Exception as e:
        log_event("error", f"Database initialization failed: {str(e)}")

# Database Operations
def add_history(experiment_type, input_text, output_data, execution_time_ms):
    try:
        conn = sqlite3.connect(DB_PATH)
        cursor = conn.cursor()
        # Convert output_data to JSON string if it's a dict/list
        if isinstance(output_data, (dict, list)):
            output_str = json.dumps(output_data)
        else:
            output_str = str(output_data)
            
        cursor.execute(
            "INSERT INTO history (experiment_type, input_text, output_data, execution_time_ms) VALUES (?, ?, ?, ?)",
            (experiment_type, input_text, output_str, execution_time_ms)
        )
        conn.commit()
        conn.close()
        log_event("info", f"Saved experiment '{experiment_type}' to history database. Execution time: {execution_time_ms:.2f}ms")
    except Exception as e:
        log_event("error", f"Failed to save experiment to history: {str(e)}")

def get_history(search_query=None, limit=50):
    try:
        conn = sqlite3.connect(DB_PATH)
        conn.row_factory = sqlite3.Row
        cursor = conn.cursor()
        if search_query:
            query = "%" + search_query + "%"
            cursor.execute(
                "SELECT * FROM history WHERE input_text LIKE ? OR experiment_type LIKE ? ORDER BY timestamp DESC LIMIT ?",
                (query, query, limit)
            )
        else:
            cursor.execute("SELECT * FROM history ORDER BY timestamp DESC LIMIT ?", (limit,))
        
        rows = cursor.fetchall()
        history_list = []
        for r in rows:
            # Try to load output_data as JSON
            try:
                out_json = json.loads(r["output_data"])
            except Exception:
                out_json = r["output_data"]
                
            history_list.append({
                "id": r["id"],
                "timestamp": r["timestamp"],
                "experiment_type": r["experiment_type"],
                "input_text": r["input_text"],
                "output_data": out_json,
                "execution_time_ms": r["execution_time_ms"]
            })
        conn.close()
        return history_list
    except Exception as e:
        log_event("error", f"Failed to retrieve history: {str(e)}")
        return []

def delete_history_item(item_id):
    try:
        conn = sqlite3.connect(DB_PATH)
        cursor = conn.cursor()
        cursor.execute("DELETE FROM history WHERE id = ?", (item_id,))
        conn.commit()
        conn.close()
        log_event("info", f"Deleted history item ID {item_id}.")
        return True
    except Exception as e:
        log_event("error", f"Failed to delete history item {item_id}: {str(e)}")
        return False

def clear_all_history():
    try:
        conn = sqlite3.connect(DB_PATH)
        cursor = conn.cursor()
        cursor.execute("DELETE FROM history")
        conn.commit()
        conn.close()
        log_event("info", "Cleared all history logs from database.")
        return True
    except Exception as e:
        log_event("error", f"Failed to clear history: {str(e)}")
        return False


# Setup NLP packages (NLTK and spaCy)
def setup_nlp():
    log_event("info", "Setting up NLP resources...")
    
    # Download NLTK datasets
    import nltk
    nltk_packages = [
        'punkt', 
        'stopwords', 
        'words', 
        'wordnet', 
        'averaged_perceptron_tagger',
        'averaged_perceptron_tagger_eng',
        'omw-1.4'
    ]
    for package in nltk_packages:
        try:
            log_event("info", f"Verifying NLTK package '{package}'...")
            nltk.download(package, quiet=True)
        except Exception as e:
            log_event("warning", f"NLTK package '{package}' failed to download: {str(e)}")
            
    # Load spaCy Model (en_core_web_sm)
    try:
        log_event("info", "Verifying spaCy 'en_core_web_sm' model...")
        import spacy
        try:
            spacy.load("en_core_web_sm")
            log_event("info", "spaCy model loaded successfully.")
        except OSError:
            log_event("info", "spaCy model 'en_core_web_sm' not found. Attempting download...")
            import subprocess
            subprocess.run([sys.executable, "-m", "spacy", "download", "en_core_web_sm"], check=True)
            log_event("info", "spaCy model 'en_core_web_sm' downloaded and verified.")
    except Exception as e:
        log_event("error", f"Failed to set up spaCy: {str(e)}")


# Trigger initial setup
init_db()
setup_nlp()

# Import core modules
sys.path.append(os.path.abspath(os.path.dirname(__file__)))
from modules.preprocessing import preprocess_text
from modules.morphology import analyze_word, generate_morphology
from modules.stemming import compare_stem_lemma, get_comparison_explanation
from modules.postagger import tag_text
from modules.chunker import chunk_text

# HTML Route
@app.route('/')
def index():
    return render_template('index.html')

# API Route: Preprocessing
@app.route('/api/preprocess', methods=['POST'])
def api_preprocess():
    try:
        start_time = time.time()
        data = request.get_json() or {}
        text = data.get("text", "")
        
        remove_stops = data.get("remove_stops", True)
        remove_punct = data.get("remove_punct", True)
        remove_nums = data.get("remove_nums", True)
        lowercase = data.get("lowercase", True)

        res = preprocess_text(
            text, 
            remove_stops=remove_stops, 
            remove_punct=remove_punct, 
            remove_nums=remove_nums, 
            lowercase=lowercase
        )
        
        exec_time = (time.time() - start_time) * 1000
        res["processing_time_ms"] = round(exec_time, 3)
        
        add_history("preprocessing", text[:100], res, exec_time)
        return jsonify({"status": "success", "data": res})
    except Exception as e:
        log_event("error", f"Preprocessing API failed: {str(e)}\n{traceback.format_exc()}")
        return jsonify({"status": "error", "message": str(e)}), 500

# API Route: Morphological Analysis
@app.route('/api/morph-analysis', methods=['POST'])
def api_morph_analysis():
    try:
        start_time = time.time()
        data = request.get_json() or {}
        word = data.get("word", "")
        
        if not word or " " in word.strip():
            return jsonify({"status": "error", "message": "Morphological analysis requires a single word."}), 400

        res = analyze_word(word)
        
        exec_time = (time.time() - start_time) * 1000
        res["processing_time_ms"] = round(exec_time, 3)
        
        add_history("morph_analysis", word, res, exec_time)
        return jsonify({"status": "success", "data": res})
    except Exception as e:
        log_event("error", f"Morphological Analysis API failed: {str(e)}\n{traceback.format_exc()}")
        return jsonify({"status": "error", "message": str(e)}), 500

# API Route: Morphological Generation
@app.route('/api/morph-generation', methods=['POST'])
def api_morph_generation():
    try:
        start_time = time.time()
        data = request.get_json() or {}
        word = data.get("word", "")
        
        if not word or " " in word.strip():
            return jsonify({"status": "error", "message": "Morphological generation requires a single root word."}), 400

        res = generate_morphology(word)
        
        exec_time = (time.time() - start_time) * 1000
        output_summary = {
            "root_word": word,
            "generations_count": len(res),
            "generations": res[:5] # Log only a summary to db
        }
        
        add_history("morph_generation", word, output_summary, exec_time)
        return jsonify({"status": "success", "data": res, "processing_time_ms": round(exec_time, 3)})
    except Exception as e:
        log_event("error", f"Morphological Generation API failed: {str(e)}\n{traceback.format_exc()}")
        return jsonify({"status": "error", "message": str(e)}), 500

# API Route: Stemming and Lemmatization
@app.route('/api/stemming', methods=['POST'])
def api_stemming():
    try:
        start_time = time.time()
        data = request.get_json() or {}
        text = data.get("text", "")

        comparison = compare_stem_lemma(text)
        explanation = get_comparison_explanation()
        
        exec_time = (time.time() - start_time) * 1000
        res = {
            "comparison": comparison,
            "explanation": explanation,
            "processing_time_ms": round(exec_time, 3)
        }
        
        add_history("stemming", text[:100], res, exec_time)
        return jsonify({"status": "success", "data": res})
    except Exception as e:
        log_event("error", f"Stemming API failed: {str(e)}\n{traceback.format_exc()}")
        return jsonify({"status": "error", "message": str(e)}), 500

# API Route: POS Tagging
@app.route('/api/pos-tagging', methods=['POST'])
def api_pos_tagging():
    try:
        start_time = time.time()
        data = request.get_json() or {}
        text = data.get("text", "")

        res = tag_text(text)
        
        exec_time = (time.time() - start_time) * 1000
        res["processing_time_ms"] = round(exec_time, 3)
        
        add_history("pos_tagging", text[:100], res, exec_time)
        return jsonify({"status": "success", "data": res})
    except Exception as e:
        log_event("error", f"POS Tagging API failed: {str(e)}\n{traceback.format_exc()}")
        return jsonify({"status": "error", "message": str(e)}), 500

# API Route: Chunking
@app.route('/api/chunking', methods=['POST'])
def api_chunking():
    try:
        start_time = time.time()
        data = request.get_json() or {}
        text = data.get("text", "")
        grammar = data.get("grammar", "")

        res = chunk_text(text, grammar=grammar)
        
        exec_time = (time.time() - start_time) * 1000
        res["processing_time_ms"] = round(exec_time, 3)
        
        add_history("chunking", text[:100], res, exec_time)
        return jsonify({"status": "success", "data": res})
    except Exception as e:
        log_event("error", f"Chunking API failed: {str(e)}\n{traceback.format_exc()}")
        return jsonify({"status": "error", "message": str(e)}), 500

# API Route: Unified Run All Experiments
@app.route('/api/run-all', methods=['POST'])
def api_run_all():
    try:
        start_time = time.time()
        data = request.get_json() or {}
        text = data.get("text", "")
        
        if not text:
            return jsonify({"status": "error", "message": "Text input is required."}), 400

        log_event("info", f"Executing global run for text length: {len(text)}")
        
        # 1. Preprocessing
        preprocess_res = preprocess_text(text)
        
        # 2. Extract first few nouns/verbs/words for Morphological Analysis
        # Let's find 3 unique words with prefix/suffix or just first 3 words
        words_for_morph = []
        clean_words = [t for t in preprocess_res["clean_tokens"] if t.isalpha()]
        for w in clean_words:
            # Look for words ending in ness, ing, ed, er, ful, less, able
            if any(w.endswith(suf) for suf in ['ness', 'ing', 'ed', 'er', 'ful', 'less', 'able']) and w not in words_for_morph:
                words_for_morph.append(w)
            if len(words_for_morph) >= 2:
                break
        # Fill rest with standard words
        for w in clean_words:
            if len(words_for_morph) >= 3:
                break
            if w not in words_for_morph:
                words_for_morph.append(w)
        # Fallback if no clean words
        if not words_for_morph:
            words_for_morph = ["unhappiness", "playing", "misunderstood"]
            
        morph_analysis_res = {}
        for w in words_for_morph[:3]:
            morph_analysis_res[w] = analyze_word(w)
            
        # 3. Morphological Generation on the first root word
        gen_root = "play"
        if words_for_morph:
            # Lemmatize the first word to use as root
            try:
                import nltk
                lemmatizer = nltk.stem.WordNetLemmatizer()
                gen_root = lemmatizer.lemmatize(words_for_morph[0])
            except Exception:
                pass
        morph_gen_res = generate_morphology(gen_root)
        
        # 4. Stemming on the first sentence
        first_sentence = text
        if preprocess_res["sentences"]:
            first_sentence = preprocess_res["sentences"][0]
        stemming_res = {
            "comparison": compare_stem_lemma(first_sentence),
            "explanation": get_comparison_explanation()
        }
        
        # 5. POS Tagging
        pos_res = tag_text(text)
        
        # 6. Chunking on the first sentence
        chunk_res = chunk_text(first_sentence)

        exec_time = (time.time() - start_time) * 1000
        
        global_res = {
            "preprocess": preprocess_res,
            "morph_analysis": {
                "words_analyzed": words_for_morph[:3],
                "results": morph_analysis_res
            },
            "morph_generation": {
                "root_used": gen_root,
                "results": morph_gen_res
            },
            "stemming": stemming_res,
            "pos_tagging": pos_res,
            "chunking": {
                "sentence_used": first_sentence,
                "results": chunk_res
            },
            "processing_time_ms": round(exec_time, 3)
        }
        
        add_history("all_experiments", text[:100], {
            "summary": "Run all experiments successfully.",
            "char_count": len(text),
            "word_count": preprocess_res["word_count"]
        }, exec_time)
        
        return jsonify({"status": "success", "data": global_res})
    except Exception as e:
        log_event("error", f"Run All API failed: {str(e)}\n{traceback.format_exc()}")
        return jsonify({"status": "error", "message": str(e)}), 500

# API Route: Get history logs
@app.route('/api/history', methods=['GET', 'POST', 'DELETE'])
def api_history():
    try:
        if request.method == 'GET':
            query = request.args.get("q", None)
            limit = int(request.args.get("limit", 50))
            hist = get_history(search_query=query, limit=limit)
            return jsonify({"status": "success", "history": hist})
            
        elif request.method == 'DELETE':
            item_id = request.args.get("id")
            if not item_id:
                return jsonify({"status": "error", "message": "ID is required to delete item."}), 400
            success = delete_history_item(int(item_id))
            return jsonify({"status": "success" if success else "error"})
            
        elif request.method == 'POST':
            # Clear all action
            data = request.get_json() or {}
            action = data.get("action")
            if action == 'clear':
                success = clear_all_history()
                return jsonify({"status": "success" if success else "error"})
            return jsonify({"status": "error", "message": "Invalid post action."}), 400
            
    except Exception as e:
        log_event("error", f"History API failed: {str(e)}")
        return jsonify({"status": "error", "message": str(e)}), 500

# API Route: System log retrieval
@app.route('/api/system-logs', methods=['GET'])
def api_system_logs():
    return jsonify({"status": "success", "logs": system_logs})

if __name__ == '__main__':
    # Start web server
    log_event("info", "Starting Natural Language Processing Laboratory Flask server...")
    app.run(host='127.0.0.1', port=5000, debug=True)
