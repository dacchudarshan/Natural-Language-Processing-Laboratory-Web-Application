import nltk

# Human-readable descriptions for Penn Treebank POS tags
TAG_DESCRIPTIONS = {
    'CC': 'Coordinating conjunction',
    'CD': 'Cardinal number',
    'DT': 'Determiner',
    'EX': 'Existential there',
    'FW': 'Foreign word',
    'IN': 'Preposition/subordinating conjunction',
    'JJ': 'Adjective',
    'JJR': 'Adjective, comparative',
    'JJS': 'Adjective, superlative',
    'LS': 'List item marker',
    'MD': 'Modal',
    'NN': 'Noun, singular or mass',
    'NNS': 'Noun, plural',
    'NNP': 'Proper noun, singular',
    'NNPS': 'Proper noun, plural',
    'PDT': 'Predeterminer',
    'POS': 'Possessive ending',
    'PRP': 'Personal pronoun',
    'PRP$': 'Possessive pronoun',
    'RB': 'Adverb',
    'RBR': 'Adverb, comparative',
    'RBS': 'Adverb, superlative',
    'RP': 'Particle',
    'SYM': 'Symbol',
    'TO': 'to',
    'UH': 'Interjection',
    'VB': 'Verb, base form',
    'VBD': 'Verb, past tense',
    'VBG': 'Verb, gerund or present participle',
    'VBN': 'Verb, past participle',
    'VBP': 'Verb, non-3rd person singular present',
    'VBZ': 'Verb, 3rd person singular present',
    'WDT': 'Wh-determiner',
    'WP': 'Wh-pronoun',
    'WP$': 'Possessive wh-pronoun',
    'WRB': 'Wh-adverb'
}

def tag_text(text):
    """
    Tags text with POS tags using NLTK and categorizes them with color codes.
    Returns the tagged words list and category frequency statistics.
    """
    if not text:
        return {"tagged_words": [], "statistics": {"nouns": 0, "verbs": 0, "adjectives": 0, "adverbs": 0, "others": 0, "total": 0}}

    # Tokenize
    try:
        words = nltk.word_tokenize(text)
    except Exception:
        import re
        words = re.findall(r'\b\w+\b|[^\w\s]', text)

    # POS Tag
    try:
        tagged = nltk.pos_tag(words)
    except Exception:
        tagged = [(w, 'NN') for w in words]

    tagged_words = []
    
    # Categories counts
    nouns = 0
    verbs = 0
    adjectives = 0
    adverbs = 0
    others = 0

    for word, tag in tagged:
        # Normalize category
        category = 'other'
        color_class = 'bg-secondary' # Default gray
        
        if tag.startswith('NN'):
            category = 'noun'
            color_class = 'badge-noun' # Blue custom styling
            nouns += 1
        elif tag.startswith('VB'):
            category = 'verb'
            color_class = 'badge-verb' # Green custom styling
            verbs += 1
        elif tag.startswith('JJ'):
            category = 'adjective'
            color_class = 'badge-adjective' # Orange custom styling
            adjectives += 1
        elif tag.startswith('RB') or tag == 'WRB':
            category = 'adverb'
            color_class = 'badge-adverb' # Purple custom styling
            adverbs += 1
        else:
            others += 1

        desc = TAG_DESCRIPTIONS.get(tag, 'Punctuation or Other')
        
        tagged_words.append({
            "word": word,
            "tag": tag,
            "description": desc,
            "category": category,
            "color_class": color_class
        })

    total = len(tagged)

    return {
        "tagged_words": tagged_words,
        "statistics": {
            "nouns": nouns,
            "verbs": verbs,
            "adjectives": adjectives,
            "adverbs": adverbs,
            "others": others,
            "total": total
        }
    }
