import React, { Component } from "react"


/**
 * Static data used for preload
 */
export class FillerLoadingData extends Component {
    render() {
       return (
        <>
            <tr key={Math.random()} className="Blocks-table-pending-api-data" aria-hidden={true}>
                <td><div className="skeleton">up</div></td>
                <td><div className="skeleton">$129.71</div></td>
                <td><div className="skeleton">0.03742154</div></td>
                <td><div className="skeleton">-59.38</div></td>
                <td><div className="skeleton">2.22</div></td>
                <td><div className="skeleton">0xed8...3d6</div></td>
                <td><div className="skeleton">a minute ago</div></td>
                <td><div className="skeleton">View</div></td>  
            </tr>  
        </>
       )
    }
}

/**
 * Static data used for preload
 */
export class FillerHeader extends Component {
    render() {
        return (
        <>
        <div className="table--active_header">
                <div className="wrap container-fluid">
                    <div className="row">
                        <div className="col-md-12 col-xs-12">
                            <ul className="header--small_token">
                               
                                <li className={`price`}>
                                    <span className="skeleton"> $2.879 </span>
                                    <span className="skeleton"> $12,960,420.27 </span>
                                </li>
                                <li>
                                    <span className="skeleton"> 0x6e8...fdd </span>
                                </li>
                                <li>
                                    <span className="skeleton"> 0x6e8...fdd </span>
                                </li>
                            </ul>
                        </div>
                    </div>
                </div>
            </div>
            <div className="wrap container-fluid">
                <div className="row"> 
                    <div className="col-md-12 col-xs-12">
                        <div className="token--information">
                            <h2>
                                <div className="skeleton">pair/pair</div> 
                            </h2>
                            <p className="contract-information"><span className="skeleton"> 0x0000000000000000000000000000000000000000 </span> </p>
                        </div>
                    </div>
                </div>
            </div>
        </>
        )
    }
}
