import nltk
from nltk.stem import PorterStemmer, LancasterStemmer, WordNetLemmatizer
from nltk.corpus import wordnet

def get_wordnet_pos(treebank_tag):
    """
    Maps Penn Treebank POS tags to WordNet POS categories.
    """
    if treebank_tag.startswith('J'):
        return wordnet.ADJ
    elif treebank_tag.startswith('V'):
        return wordnet.VERB
    elif treebank_tag.startswith('N'):
        return wordnet.NOUN
    elif treebank_tag.startswith('R'):
        return wordnet.ADV
    else:
        # Default to noun
        return wordnet.NOUN

def compare_stem_lemma(sentence):
    """
    Splits the sentence into words, tags them, and runs Porter stemmer,
    Lancaster stemmer, and WordNet lemmatizer. Returns a list of comparison metrics.
    """
    if not sentence:
        return []

    # Tokenize and tag POS
    try:
        words = nltk.word_tokenize(sentence)
    except Exception:
        import re
        words = re.findall(r'\b\w+\b', sentence)
        
    try:
        tagged = nltk.pos_tag(words)
    except Exception:
        # Fallback if POS tagger is not loaded
        tagged = [(w, 'N') for w in words]

    porter = PorterStemmer()
    lancaster = LancasterStemmer()
    lemmatizer = WordNetLemmatizer()

    comparison_results = []
    
    for word, tag in tagged:
        # Ignore punctuation/symbols for stemming comparison
        if not word.isalnum():
            continue
            
        p_stem = porter.stem(word)
        l_stem = lancaster.stem(word)
        
        # POS-aware Lemmatization
        wn_pos = get_wordnet_pos(tag)
        lemma = lemmatizer.lemmatize(word, pos=wn_pos)
        
        # Check if stemmers and lemmatizers differ
        differs = (p_stem != lemma) or (l_stem != lemma) or (p_stem != l_stem)
        
        comparison_results.append({
            "word": word,
            "tag": tag,
            "porter": p_stem,
            "lancaster": l_stem,
            "lemma": lemma,
            "differs": differs
        })
        
    return comparison_results

def get_comparison_explanation():
    """
    Returns an educational explanation highlighting differences.
    """
    return {
        "stemming_desc": "Stemming uses simple, rule-based heuristics (like removing 'ing', 'ly', 'ed', 'es') to chop off word endings. It is fast but often results in non-words (e.g. 'studies' -> 'studi').",
        "lemmatization_desc": "Lemmatization uses a vocabulary database (like WordNet) and morphological analysis to return the dictionary form (lemma) of a word. It is highly accurate but slower and requires POS context (e.g. 'studies' -> 'study').",
        "porter_vs_lancaster": "Porter Stemmer is moderate and uses a 5-phase suffix-stripping algorithm. Lancaster Stemmer is much more aggressive and can over-stem, reducing words to short, unintuitive stems (e.g. 'destabilize' -> 'dest')."
    }
