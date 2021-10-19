import React, { useState } from 'react'
import tokenList from "../utils/datafeed/tokenlist"
// import SearchResults from './Searchresults'
// Images
import settingsIcon from '../assets/images/settings_white_24dp.svg'

{/* <SearchResults results={allData} filteredTokens={filteredTokens} /> <SearchResults results={allData} filteredTokens={filteredTokens} /> */}

export const TestBlock = props => <p>{JSON.stringify(props)}</p>

export const SearchResults = (props) => {
    console.log(props)

    return (
        <div className="searchresults">
            <ul>
                <div className="wrap container-fluid">
                    <div className="row">
                            { props.results && props.results.length > 0 ? (
                                props.results.map((token, key) => (
                                    <div className="col-md-4 col-xs-12" key={key}>
                                        <li>
                                            <a href={'?symbol=' + token.address}>
                                                <span className={`token-exchange ${token.exchange === "pangolin".toLowerCase() ? 'png' : 'tj'}`}>
                                                    {token.exchange}
                                                </span>
                                                <span className="token-name">
                                                    {token.name.toUpperCase()}
                                                </span>
                                                <span className="token-address">
                                                    {token.address}
                                                </span>
                                            </a>
                                        </li>
                                    </div>
                            ))
                                ) : ( 
                                props.filteredTokens && props.results.length === 0 ? (
                                    <div className="col-md-12">
                                        <a href={'?symbol=' + props.filteredTokens}>
                                            <span className="token-address not-found">
                                                This address was not found in our search database. Try to visit it however.
                                            </span>
                                            <span className="token-name">
                                                {props.filteredTokens}
                                            </span>
                                        </a>
                                    </div>
                                ) : '' ) 
                            }
                    </div>
                </div>
            </ul>
        </div>
    )
}

export const SearchList = () => {
    return (
        <p>Random test?</p>
    )
}


// Functional component
const Searchbar = ({ details }) => {

    const [filteredTokens, setFilterTokens] = useState('')
    const [allData, setAllData] = useState([])
    
    const handleSearch = (event) => {

        let value = event.target.value.toLowerCase()
        let result = []

        setFilterTokens(value)

        if(value !== '') {
            result = details.filter(search => {
                return search.name.toLowerCase().includes(value) || search.address.toLowerCase().includes(value)
            })

            setAllData(result)
            return <SearchResults results={allData} filteredTokens={filteredTokens} />
        } else { // not found, reset input? Might can do this better .. lol.
            setAllData([])
        }
    }

    return (
        <>      
             <input 
                value={filteredTokens}
                onChange={(event) => handleSearch(event)}
                className="search-field" 
                type="text" 
                placeholder="Search token name or address" 
            />
            {/* {SearchResults(allData, filteredTokens)} */}
            <SearchResults results={allData} filteredTokens={filteredTokens} />
        </>
    )
}

export default Searchbar