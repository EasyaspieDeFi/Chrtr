import React, { useState, useRef, useEffect } from 'react'
import defaultIcon from '../../assets/images/default-icon.png'
import { searchTokens } from '../../utils/controllers/requests'

const Searchbar = ({ chain = "ethereum", fallbackList = [] }) => {

    const [filteredTokens, setFilterTokens] = useState('')
    const [allData, setAllData] = useState([])
    const [isSearchOpen, setMenuDisplay] = useState(false)

    const node = useRef()
    const debounceRef = useRef()

    const handleClickOutside = e => {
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
        setFilterTokens(value)
    }

    useEffect(() => {
        if (debounceRef.current) {
            clearTimeout(debounceRef.current)
        }

        if (!filteredTokens) {
            setAllData([])
            setMenuDisplay(false)
            return
        }

        debounceRef.current = setTimeout(async () => {
            try {
                const resp = await searchTokens(filteredTokens, chain)
                const apiResults = Array.isArray(resp?.data) ? resp.data : (Array.isArray(resp) ? resp : [])
                let result = apiResults

                if (result.length === 0 && fallbackList.length > 0) {
                    result = fallbackList.filter(search => {
                        return search.name.toLowerCase().includes(filteredTokens) || search.address.toLowerCase().includes(filteredTokens)
                    })
                }

                setAllData(result)
                setMenuDisplay(true)
            } catch (error) {
                console.error('Search error:', error)
                setAllData([])
                setMenuDisplay(false)
            }
        }, 250)

        return () => {
            if (debounceRef.current) {
                clearTimeout(debounceRef.current)
            }
        }
    }, [filteredTokens, chain, fallbackList])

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
                    {isSearchOpen ? <><SearchResults results={allData} filteredTokens={filteredTokens} chain={chain} /><div ref={node} aria-hidden="true" className="animate__animated animate__fadeIn animate__faster fadeout-menu"></div></> : ''}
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
                                        <a href={'?chain=' + (token.chain || props.chain || 'ethereum') + '&symbol=' + token.address}>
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
                                        <a href={'?chain=' + (props.chain || 'ethereum') + '&symbol=' + props.filteredTokens}>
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
