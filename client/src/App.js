import './format/App.css';
import './format/Slider.css';
import axios from "axios";
import React, { useState, useEffect, useRef, cloneElement } from "react";
import { FiSearch } from "react-icons/fi";
import SearchOverlay from "./SearchOverlay";

const footnoteYear = new Date().getFullYear();

function App() {
    const [currentServerYear, setCurrentServerYear] = useState(new Date().getFullYear());
    const [currentServerMonth, setCurrentServerMonth] = useState(new Date().getMonth());
    const [availbleCardYears, setAvailableCardYears] = useState([]);
    const [cardYear, setCardYear] = useState(new Date().getFullYear());
    const [selectedTiles, setSelectedTiles] = useState(0);
    const [cardName, setCardName] = useState('');
    const [cardTiles, setCardTiles] = useState([]);
    const [players, setPlayers] = useState([]);
    const [editMode, setEditMode] = useState(false);
    const [serverDateChecked, setServerDateChecked] = useState(false);
    const [searchOpen, setSearchOpen] = useState(false);
    const [foundTile, setFoundTile] = useState(null);
    const [loadedCard, setLoadedCard] = useState('');
    const requestedCard = useRef('');
    const tableRef = useRef(null);
    const foundTileLoaded = foundTile !== null && loadedCard === foundTile.card;
    
    const getCardStatus = (name) => {
        const card = cardYear + name;
        requestedCard.current = card;
        axios.get('api/bingo_card/'+card)
            .then((res) => {
                if (res.data && requestedCard.current === card) {
                    let tileMap = new Array(25).fill(null).map((u, i)=>{
                        if(i < 12){
                            return res.data.squares[i];
                        }
                        if(i === 12) return res.data.freespace;
                        if(i > 12){
                            return res.data.squares[i-1];
                        }
                    });
                    setCardTiles(tileMap);
                    setSelectedTiles(res.data.selectedTiles);
                    setLoadedCard(card);
                }
            }).catch((err) => console.log(err));
    }

    const getPlayers = (year) => {
        axios.get('api/bingo_card/players/'+year)
            .then((res) => {
                if (res.data) {
                    setPlayers(res.data.players);
                }
            }).catch((err) => console.log(err));
    }

    const updateCard = (card_name, card_year, newSelectedTiles) => {
        axios.post('api/update_card/'+card_year, {
            name: card_name,
            selectedTiles: newSelectedTiles
        })
            .then(function (response) {
                getCardStatus(card_name);
            })
            .catch(function (error) {
                console.log(error);
            });
    }

    useEffect(() => {
        async function fetchCurrentServerDate() {
            try {
                const response = await fetch('/api/currentServerDate');
                if (response.ok) {
                    const date = await response.json();
                    setCurrentServerYear(date.currentServerYear);
                    setCardYear(date.currentServerYear);
                    setCurrentServerMonth(date.currentServerMonth);
                }
            } catch (error) {
                console.error('Error fetching current server date: ', error);
            }
            setServerDateChecked(true);
        }
        fetchCurrentServerDate();
    }, []);

    useEffect(() => {
        if(!serverDateChecked) return;
        async function fetchCardYears() {
            try {
                const response = await axios.get('/api/availableCardYears');
                if (response.data && response.data.years) {
                    setAvailableCardYears(response.data.years);
                } 
            } catch (error) {
                console.error('Error fetching available card years: ', error);
            }
        }
        fetchCardYears();
    }, [serverDateChecked]);

    useEffect(() => {
        if(!serverDateChecked) return;
        getPlayers(cardYear+'');
        if(cardName !== '') getCardStatus(cardName);
    }, [cardName, cardYear, serverDateChecked]);

    useEffect(()=>{
        if(cardName==='' && players !== undefined && players.length > 0) {
            setCardName(players[0][0]);
        }
    }, [players])

    useEffect(() => {
        function onShortcut(e) {
            if((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                setSearchOpen((open) => !open);
            }
        }
        window.addEventListener('keydown', onShortcut);
        return () => window.removeEventListener('keydown', onShortcut);
    }, []);

    useEffect(() => {
        if(!foundTileLoaded) return;
        tableRef.current?.querySelectorAll('td')[foundTile.index]
            ?.scrollIntoView?.({behavior: 'smooth', block: 'center'});
        const timer = setTimeout(() => setFoundTile(null), 2000);
        return () => clearTimeout(timer);
    }, [foundTile, foundTileLoaded]);

    const showSearchResult = ({year, name, index}) => {
        setSearchOpen(false);
        setCardYear(year);
        setCardName(name);
        setEditMode(false);
        setFoundTile({card: year + name, index});
    }

    const switchCard = (player) => {
        setFoundTile(null);
        setCardName(player);
        getCardStatus(player);
        setEditMode(false);
    }

    function onTileClicked(index) {
        if(editMode){
            setSelectedTiles(selectedTiles ^ (1 << index));
            updateCard(cardName, cardYear, selectedTiles ^ (1 << index));
        }
    }

    function getTableCell(index) {
        const classes = [];
        if((selectedTiles & (1 << index)) > 0) classes.push("selected-tile");
        if(foundTileLoaded && foundTile.index === index) classes.push("found-tile");
        return <td className={classes.join(" ")} onClick={() => {
            onTileClicked(index)
        }}><div className="square">{cardTiles[index]}</div></td>
    }

    function getNavBarElement(internal_name, display_name) {
        return <p key={internal_name} className={cardName === internal_name ? 'selected' : ''}
                  onClick={() => {
                      switchCard(internal_name);
                  }}>{display_name}</p>
    }

    function changeYear(e) {
        setFoundTile(null);
        setCardName('')
        setCardYear(e.target.value)
        setEditMode(false);
    }

    function isCardEditable(year) {
        if(year == currentServerYear){
            return true;
        } else if (year == currentServerYear - 1 && currentServerMonth == 0) {
            return true;
        } else {
            return false;
        }
    }

    return (
        <>
            {searchOpen && <SearchOverlay currentYear={currentServerYear} onSelect={showSearchResult}
                                          onClose={() => setSearchOpen(false)}/>}
            <div className='title-container'>
                <div className='title-group'>
                    <span className='title'>Bingo Cards</span>
                    {availbleCardYears.length > 0 && (
                        <select aria-label="Card year" onChange={changeYear} value={cardYear}>
                            {availbleCardYears.map((year) => (
                                <option key={year} value={year}>{year}</option>
                            ))}
                        </select>
                    )}
                    <button type="button" className="search-trigger" aria-label="Search all cards"
                            title="Search (Ctrl/⌘ K)" onClick={() => setSearchOpen(true)}>
                        <FiSearch aria-hidden="true"/>
                    </button>
                </div>
            </div>
            <div className="card-selector">
                {players !== undefined && players.map(player =>{
                    return getNavBarElement(player[0], player[1]);
                })}
            </div>
            <hr></hr>
            {cardName !== '' && <table ref={tableRef} className="bingo-card" style={editMode?{cursor:"pointer"}:{}}>
                <tbody>
                    <tr>
                        {getTableCell(0)}
                        {getTableCell(1)}
                        {getTableCell(2)}
                        {getTableCell(3)}
                        {getTableCell(4)}
                    </tr>
                    <tr>
                        {getTableCell(5)}
                        {getTableCell(6)}
                        {getTableCell(7)}
                        {getTableCell(8)}
                        {getTableCell(9)}
                    </tr>
                    <tr>
                        {getTableCell(10)}
                        {getTableCell(11)}
                        {getTableCell(12)}
                        {getTableCell(13)}
                        {getTableCell(14)}
                    </tr>
                    <tr>
                        {getTableCell(15)}
                        {getTableCell(16)}
                        {getTableCell(17)}
                        {getTableCell(18)}
                        {getTableCell(19)}
                    </tr>
                    <tr>
                        {getTableCell(20)}
                        {getTableCell(21)}
                        {getTableCell(22)}
                        {getTableCell(23)}
                        {getTableCell(24)}
                    </tr>
                </tbody>
            </table>}
            {isCardEditable(cardYear) && <div style={{display:"flex", justifyContent: 'center', paddingTop: "20px", paddingBottom: "10px"}}>
                <div style={{paddingRight: "15px", display: 'flex', alignItems: 'center'}}>{editMode ? "Editing Enabled":"Card Locked"}</div>
                <label className="switch">
                    <input type="checkbox" checked={!editMode} onChange={()=>{setEditMode(!editMode)}}></input>
                    <span className="slider round"></span>
                </label>
            </div>}
            <footer style={{textAlign: "center", fontSize: "11px", color: "darkgray"}}>
            <p>©{footnoteYear} by Jacob Thweatt and Trevor Sides. All Rights Reserved.<br/>
                Powered by our pure genius.</p>
            </footer>
        </>
  );
}

export default App;
