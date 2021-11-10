import React, { useState, useRef, useEffect } from 'react'
import defaultIcon from '../../assets/images/default-icon.png'

// Functional component
const Searchbar = ({ searchList }) => {

    const [filteredTokens, setFilterTokens] = useState('')
    const [allData, setAllData] = useState([])
    const [isSearchOpen, setMenuDisplay] = useState(false)

    const node = useRef()

    const handleClickOutside = e => {
        // clicked in target
        if (!node.current.contains(e.target)) {
          return
        }

        setMenuDisplay(false)
        setFilterTokens('')
      }

    useEffect(() => {
        if (isSearchOpen) {
          document.addEventListener("mousedown", handleClickOutside)
        } else {
          document.removeEventListener("mousedown", handleClickOutside)
        }
        return () => {
          document.removeEventListener("mousedown", handleClickOutside)
        }
      }, [isSearchOpen])


    const handleSearch = (event) => {

        let value = event.target.value.toLowerCase()
        let result = []

        setFilterTokens(value)

        if(value !== '') {
            result = searchList.filter(search => {
                return search.name.toLowerCase().includes(value) || search.address.toLowerCase().includes(value)
            })

            setAllData(result)
            setMenuDisplay(true)
        } else { // not found, reset input? Might can do this better .. lol.
            setMenuDisplay(false)
        }
    }

    return (
        <>
            <div className="col-md-8 col-xs-8">       
                <div className="search-wrapper">           
                    <input 
                        value={filteredTokens}
                        onChange={(event) => handleSearch(event)}
                        className={`search-field ${allData.length !== 0 ? 'open' : ''}`} 
                        type="text" 
                        placeholder="Search token name or address" 
                    />
                    {isSearchOpen ? <><SearchResults results={allData} filteredTokens={filteredTokens} /><div ref={node} aria-hidden="true" className="animate__animated animate__fadeIn animate__faster fadeout-menu"></div></> : ''}
                </div>
                
            </div>

       </>
    )
}

const SearchResults = (props) => {

    return (
        <div className="searchresults-menu">
            <div className="searchresults-inner">
                <div className="inner">
                        <ul>
                            { props.results && props.results.length > 0 ? (
                                props.results.map((token, key) => (
                                    <li key={key}> 

                                        <div className="icons--menu" key={`icons-${key}`}>
                                            {token.icons && token.icons.map((x, key) => {
                                                if(x === undefined) {
                                                    return false
                                                }

                                                if(x === "") {
                                                    return <img key={`unkown-${key}`} alt="not found" width="18" height="18" className="small-icon-search" src={defaultIcon} />
                                                }

                                                return <img key={`icon-${key}`} alt={token.name} width="18" height="18" className="small-icon-search" src={x} />
                                            })}
                                         </div>
                                        <a href={'?symbol=' + token.address}>
                                            <span className="token-name">
                                                {token.name.toUpperCase()}
                                            </span>
                                            <span className="token-address">
                                                <span className={`token-exchange ${token.exchange === "pangolin".toLowerCase() ? 'png' : 'tj'}`}>
                                                    {token.exchange}{" "}
                                                </span>
                                                 {token.address}
                                            </span>
                                        </a>
                                    </li>
                            ))
                                ) : ( 
                                    props.filteredTokens && props.results.length === 0 ? ( 
                                        <a href={'?symbol=' + props.filteredTokens}>
                                            <span className="token-address not-found">
                                                This address was not found in our search database. Try to visit it however.
                                            </span>
                                            <span className="token-name">
                                                {props.filteredTokens}
                                            </span>
                                        </a>
                                ) : '' ) 
                            }
                        </ul>
                </div>
            </div>
        </div>
    )
}

export default Searchbar