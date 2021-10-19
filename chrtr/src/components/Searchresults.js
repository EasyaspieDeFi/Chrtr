import React, { useState } from 'react'

const SearchResults = (props) => {
    console.log(props.results)
    return (
        <div className="searchresults">
            QTF RENDER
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

export default SearchResults