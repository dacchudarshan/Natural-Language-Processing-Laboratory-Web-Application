import re
import time
import nltk
from collections import Counter

def preprocess_text(text, remove_stops=True, remove_punct=True, remove_nums=True, lowercase=True):
    """
    Performs real-time text preprocessing including sentence and word tokenization,
    lowercasing, stopword, punctuation, and number removal.
    """
    start_time = time.time()
    
    if not text:
        return {
            "original_text": "",
            "tokens": [],
            "clean_tokens": [],
            "lowercase_text": "",
            "word_count": 0,
            "char_count": 0,
            "sentence_count": 0,
            "sentences": [],
            "word_frequencies": [],
            "token_distribution": {"stopwords": 0, "punctuation": 0, "numbers": 0, "words": 0},
            "processing_time_ms": 0.0
        }

    # Basic stats
    char_count = len(text)
    
    # Sentence tokenization
    try:
        sentences = nltk.sent_tokenize(text)
    except Exception:
        # Fallback if nltk sent_tokenize fails
        sentences = [s.strip() for s in re.split(r'[.!?]+', text) if s.strip()]
    sentence_count = len(sentences)

    # Word tokenization
    try:
        raw_tokens = nltk.word_tokenize(text)
    except Exception:
        # Fallback word tokenization
        raw_tokens = re.findall(r'\b\w+\b|[^\w\s]', text)

    # Lowercase text representation
    lowercase_text = text.lower() if lowercase else text
    
    # Load stopwords
    try:
        stop_words = set(nltk.corpus.stopwords.words('english'))
    except Exception:
        stop_words = set()

    # Track classification of each token for distribution
    stopwords_count = 0
    punctuation_count = 0
    numbers_count = 0
    words_count = 0

    clean_tokens = []
    
    for token in raw_tokens:
        token_lower = token.lower()
        
        # Determine token type
        is_punct = not re.match(r'^\w+$', token)
        is_num = token.isdigit() or (token_lower.startswith('0x') == False and re.match(r'^\d+(\.\d+)?$', token) is not None)
        is_stop = token_lower in stop_words

        if is_punct:
            punctuation_count += 1
        elif is_num:
            numbers_count += 1
        elif is_stop:
            stopwords_count += 1
            words_count += 1
        else:
            words_count += 1

        # Filtering logic for clean tokens
        keep = True
        if remove_stops and is_stop:
            keep = False
        if remove_punct and is_punct:
            keep = False
        if remove_nums and is_num:
            keep = False

        if keep:
            if lowercase:
                clean_tokens.append(token_lower)
            else:
                clean_tokens.append(token)

    # Word count of original text (based on space split or alphanumeric tokens)
    word_count = len([t for t in raw_tokens if re.match(r'^\w+$', t) and not t.isdigit()])

    # Word Frequency Chart Data (using clean tokens)
    freq_counter = Counter([t.lower() for t in clean_tokens if re.match(r'^\w+$', t)])
    most_common = freq_counter.most_common(15)
    word_frequencies = [{"word": w, "count": c} for w, c in most_common]

    # Token Distribution Chart Data
    token_distribution = {
        "stopwords": stopwords_count,
        "punctuation": punctuation_count,
        "numbers": numbers_count,
        "words": words_count - stopwords_count # Content words only
    }

    processing_time_ms = (time.time() - start_time) * 1000

    return {
        "original_text": text,
        "tokens": raw_tokens,
        "clean_tokens": clean_tokens,
        "lowercase_text": lowercase_text,
        "word_count": word_count,
        "char_count": char_count,
        "sentence_count": sentence_count,
        "sentences": sentences,
        "word_frequencies": word_frequencies,
        "token_distribution": token_distribution,
        "processing_time_ms": round(processing_time_ms, 3)
    }
