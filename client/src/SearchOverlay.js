import './format/Search.css';
import axios from "axios";
import React, { useState, useEffect, useLayoutEffect, useRef } from "react";
import { FiSearch } from "react-icons/fi";
import { searchCards } from "./search";

function SearchOverlay({ currentYear, onSelect, onClose }) {
    const [cards, setCards] = useState(null);
    const [failed, setFailed] = useState(false);
    const [query, setQuery] = useState('');
    const [activeIndex, setActiveIndex] = useState(0);
    const inputRef = useRef(null);
    const listRef = useRef(null);

    const results = cards ? searchCards(cards, query, currentYear) : [];
    const hasQuery = query.trim() !== '';

    useEffect(() => {
        axios.get('/api/all_cards')
            .then((res) => setCards(res.data.cards))
            .catch((err) => {
                console.log(err);
                setFailed(true);
            });
    }, []);

    useLayoutEffect(() => {
        const previousFocus = document.activeElement;
        inputRef.current.focus();
        return () => previousFocus?.focus?.({preventScroll: true});
    }, []);

    useEffect(() => {
        listRef.current?.children[activeIndex]?.scrollIntoView?.({block: 'nearest'});
    }, [activeIndex]);

    function onKeyDown(e) {
        if (e.key === 'Escape') {
            e.preventDefault();
            onClose();
        } else if (e.key === 'Tab') {
            e.preventDefault();
        } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            if (results.length === 0) return;
            const step = e.key === 'ArrowDown' ? 1 : -1;
            setActiveIndex((activeIndex + step + results.length) % results.length);
        } else if (e.key === 'Enter' && results[activeIndex]) {
            e.preventDefault();
            onSelect(results[activeIndex]);
        }
    }

    let status = null;
    if (failed) status = "Couldn't load the cards.";
    else if (hasQuery && !cards) status = 'Loading…';
    else if (hasQuery && results.length === 0) status = 'No results';

    return (
        <div className="search-layer" onKeyDown={onKeyDown}>
            <div className="search-backdrop" onClick={onClose}></div>
            <div className="search-panel" role="dialog" aria-modal="true" aria-label="Search bingo cards"
                 onMouseDown={(e) => { if (e.target !== inputRef.current) e.preventDefault(); }}>
                <div className="search-field">
                    <FiSearch aria-hidden="true"/>
                    <input ref={inputRef} type="text" role="combobox" placeholder="Search all cards"
                           aria-label="Search all cards" aria-expanded={results.length > 0}
                           aria-controls="search-results"
                           aria-activedescendant={results.length > 0 ? 'search-result-' + activeIndex : undefined}
                           autoComplete="off" spellCheck="false" enterKeyHint="go"
                           value={query}
                           onChange={(e) => {
                               setQuery(e.target.value);
                               setActiveIndex(0);
                           }}/>
                </div>
                {status && <div className="search-status" role="status">{status}</div>}
                {results.length > 0 && (
                    <ul id="search-results" className="search-results" role="listbox" ref={listRef}>
                        {results.map((result, i) => {
                            const {year, name, displayName, index, text, start, length} = result;
                            return (
                                <li key={year + name + '-' + index} id={'search-result-' + i} role="option"
                                    aria-selected={i === activeIndex}
                                    onMouseMove={() => setActiveIndex(i)}
                                    onClick={() => onSelect(result)}>
                                    <div>
                                        {text.slice(0, start)}
                                        <mark>{text.slice(start, start + length)}</mark>
                                        {text.slice(start + length)}
                                    </div>
                                    <div className="search-meta">
                                        {displayName} · {year} · Row {Math.floor(index / 5) + 1}, column {index % 5 + 1}
                                    </div>
                                </li>
                            );
                        })}
                    </ul>
                )}
            </div>
        </div>
    );
}

export default SearchOverlay;
