import nltk

# Default chunking grammar
DEFAULT_GRAMMAR = r"""
    NP: {<DT>?<JJ>*<NN.*>+}          # Noun Phrase: optional determiner, adjectives, nouns
    VP: {<MD>?<VB.*>+<RP>?}          # Verb Phrase: optional modal, verbs, optional particle
    PP: {<IN><NP>}                   # Prepositional Phrase: preposition followed by noun phrase
"""

def tree_to_dict(tree):
    """
    Recursively converts an NLTK Tree structure to a JSON-serializable dictionary.
    """
    if isinstance(tree, nltk.Tree):
        return {
            "type": "node",
            "label": tree.label(),
            "children": [tree_to_dict(child) for child in tree]
        }
    else:
        return {
            "type": "leaf",
            "word": tree[0],
            "tag": tree[1]
        }

def chunk_text(sentence, grammar=None):
    """
    Chunks a sentence using NLTK RegexpParser based on a grammar.
    Extracts noun, verb, and prepositional phrases, and outputs a JSON tree.
    """
    if not sentence:
        return {
            "tree_data": {},
            "phrases": {"NP": [], "VP": [], "PP": []},
            "bracketed_text": "",
            "grammar_used": ""
        }

    # Use default grammar if none is provided
    if not grammar:
        grammar = DEFAULT_GRAMMAR

    # Tokenize
    try:
        words = nltk.word_tokenize(sentence)
    except Exception:
        import re
        words = re.findall(r'\b\w+\b|[^\w\s]', sentence)

    # POS Tagging
    try:
        tagged = nltk.pos_tag(words)
    except Exception:
        tagged = [(w, 'NN') for w in words]

    # Parse Chunk Tree
    try:
        parser = nltk.RegexpParser(grammar)
        chunk_tree = parser.parse(tagged)
    except Exception as e:
        # Fallback to a single sentence tree if grammar fails
        chunk_tree = nltk.Tree('S', [nltk.Tree('NP', tagged)])

    # Extract Phrases
    phrases = {"NP": [], "VP": [], "PP": []}
    
    for subtree in chunk_tree.subtrees():
        label = subtree.label()
        if label in phrases:
            phrase_words = [token[0] for token in subtree.leaves()]
            phrase_text = " ".join(phrase_words)
            phrases[label].append(phrase_text)

    # Convert tree to nested dictionary structure
    tree_data = tree_to_dict(chunk_tree)
    
    # Bracketed text representation
    bracketed = str(chunk_tree).replace('\n', ' ').replace('  ', ' ')

    return {
        "tree_data": tree_data,
        "phrases": phrases,
        "bracketed_text": bracketed,
        "grammar_used": grammar.strip()
    }
