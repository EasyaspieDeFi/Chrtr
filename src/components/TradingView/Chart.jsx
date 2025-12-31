import { useEffect, useState } from "react"
import TradingViewChart from '../TradingViewChart'
import queryString from 'query-string'
import axios from 'axios'
import baseurl from '../../config/baseurl'

const Chart = () => {
  const [pairFound, setPairFound] = useState(true)
  const [loading, setLoading] = useState(false)
  const [tokenList, setTokenList] = useState([])
  const [currentSymbol, setCurrentSymbol] = useState('ETHUSD')

  useEffect(() => {
    const fetchTokenList = async () => {
      try {
        const response = await axios.get(`${baseurl}/tokenlist.json`)
        const tokens = Array.isArray(response.data) ? response.data : (response.data.tokens || [])
        setTokenList(tokens)
      } catch (error) {
        console.error('Error fetching token list:', error)
      }
    }
    fetchTokenList()
  }, [])

  useEffect(() => {
    const parsed = queryString.parse(window.location.search)
    
    if (!parsed.symbol) {
      setPairFound(true)
      setCurrentSymbol('ETHUSD')
      return
    }
    
    setPairFound(true)
    setCurrentSymbol('ETHUSD')
  }, [tokenList])

  return (
    <>
      {!pairFound ? (
        <span className="no-chart">
          There is currently no chart available for this pair. Message @chrtrio to look into it.
        </span>
      ) : (
        <>
          {loading && (
            <div className="loading-chart">
              <p>Loading the chart ...</p>
            </div>
          )}
          <div className={`chart-wrapper ${loading ? " hidden " : " block "}`}>
            <TradingViewChart 
              symbol={currentSymbol}
              interval="60"
            />
          </div>
        </>
      )}
    </>
  )
}

export default Chart

