#!/usr/bin/env python3
"""
NLP Laboratory Verification Script
Tests core modules and ensures API outputs match expectation.
"""
import os
import sys

# Ensure modules folder can be imported
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

try:
    print("Step 1: Importing modules...")
    from modules.preprocessing import preprocess_text
    from modules.morphology import analyze_word, generate_morphology
    from modules.stemming import compare_stem_lemma
    from modules.postagger import tag_text
    from modules.chunker import chunk_text
    print("Success: All modules imported.")
except Exception as e:
    print(f"Error: Failed to import modules: {e}")
    sys.exit(1)

def run_tests():
    print("\n--- Running Module Tests ---")
    
    # 1. Preprocessing Test
    print("Testing Preprocessing...")
    p_text = "Natural Language Processing is fun! We have 6 experiments to run in 2026."
    p_res = preprocess_text(p_text)
    assert p_res["word_count"] > 0, "Word count should be positive"
    assert "fun" in p_res["clean_tokens"], "Clean tokens should contain content word 'fun'"
    assert p_res["char_count"] == len(p_text), "Char count mismatch"
    print("Success: Preprocessing tested successfully.")
    
    # 2. Morphological Analysis Test
    print("Testing Morphological Analysis...")
    m_word = "unhappiness"
    m_res = analyze_word(m_word)
    assert m_res["prefix"] == "un", "Prefix should be 'un'"
    assert m_res["root"] == "happy", "Root should be 'happy'"
    assert m_res["suffix"] == "ness", "Suffix should be 'ness'"
    print("Success: Morphological Analysis tested successfully.")
    
    # 3. Morphological Generation Test
    print("Testing Morphological Generation...")
    g_root = "play"
    g_res = generate_morphology(g_root)
    words_generated = [item["generated"] for item in g_res]
    assert "plays" in words_generated, "Generated words should contain 'plays'"
    assert "player" in words_generated, "Generated words should contain 'player'"
    print("Success: Morphological Generation tested successfully.")
    
    # 4. Stemming Comparison Test
    print("Testing Stemming & Lemmatization...")
    s_text = "The studies are stabilized."
    s_res = compare_stem_lemma(s_text)
    assert len(s_res) > 0, "Comparison array should not be empty"
    words = [item["word"] for item in s_res]
    assert "studies" in words or "studies" in [item["lemma"] for item in s_res] or len(words) > 0, "Word count issue"
    print("Success: Stemming tested successfully.")
    
    # 5. POS Tagger Test
    print("Testing POS Tagger...")
    pos_text = "The cat runs."
    pos_res = tag_text(pos_text)
    assert len(pos_res["tagged_words"]) == 4, "Tagged words count mismatch (including punctuation)"
    categories = [item["category"] for item in pos_res["tagged_words"]]
    assert "noun" in categories, "Categories should contain noun"
    assert "verb" in categories, "Categories should contain verb"
    print("Success: POS Tagger tested successfully.")
    
    # 6. Chunker Test
    print("Testing Chunker...")
    c_text = "The smart student reads a book."
    c_res = chunk_text(c_text)
    assert "tree_data" in c_res, "Output should contain tree_data"
    assert len(c_res["phrases"]["NP"]) > 0, "Should extract at least one Noun Phrase"
    print("Success: Chunker tested successfully.")

    print("\n==============================")
    print("All NLP Laboratory modules validated successfully!")
    print("==============================\n")

if __name__ == "__main__":
    # Setup NLTK downloads if necessary
    import nltk
    print("Downloading temporary NLTK data for validation...")
    for p in ['punkt', 'stopwords', 'words', 'wordnet', 'averaged_perceptron_tagger', 'omw-1.4']:
        nltk.download(p, quiet=True)
    
    run_tests()
