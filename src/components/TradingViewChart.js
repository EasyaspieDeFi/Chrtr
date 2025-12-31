import React, { useEffect, useRef, useState } from 'react';
import './TradingViewChart.css';

function TradingViewChart({ symbol = 'ETHUSD', interval = '60' }) {
  const chartContainerRef = useRef(null);
  const widgetRef = useRef(null);
  const scriptsLoadedRef = useRef(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Store current interval for comparison
  const currentIntervalRef = useRef(interval);

  // Main effect - recreates widget when interval changes
  useEffect(() => {
    // Use absolute URLs - backend for datafeed, frontend for library_path
    const frontendUrl = window.location.origin;
    const backendUrl = 'http://localhost:3001';
    const datafeedUrl = `${backendUrl}/api/tv`;
    const libraryBasePath = `${frontendUrl}/charting_library`;

    // Cleanup existing widget if interval changed
    if (widgetRef.current && currentIntervalRef.current !== interval) {
      console.log('[TradingViewChart] Interval changed, recreating widget...');
      try {
        widgetRef.current.remove();
      } catch (e) {
        console.error('Error removing widget:', e);
      }
      widgetRef.current = null;
    }
    
    currentIntervalRef.current = interval;
    
    // If widget exists and interval hasn't changed, skip
    if (widgetRef.current) {
      return;
    }

    // Load scripts if not loaded
    if (!window.TradingView || !window.Datafeeds) {
      if (!scriptsLoadedRef.current) {
        loadScripts();
      }
      return;
    }
    
    // Scripts are loaded, create widget
    createWidget();

    function loadScripts() {
      console.log('Loading TradingView scripts...');
      
      const tvScript = document.createElement('script');
      tvScript.src = '/charting_library/charting_library.standalone.js';
      tvScript.async = true;
      
      tvScript.onload = () => {
        console.log('TradingView library loaded');
        const datafeedScript = document.createElement('script');
        datafeedScript.src = '/charting_library/datafeeds/udf/dist/bundle.js';
        datafeedScript.async = true;
        
        datafeedScript.onload = () => {
          console.log('Datafeed bundle loaded');
          scriptsLoadedRef.current = true;
          createWidget();
        };
        
        datafeedScript.onerror = () => {
          setError('Failed to load datafeed bundle');
          setLoading(false);
        };
        
        document.body.appendChild(datafeedScript);
      };
      
      tvScript.onerror = () => {
        setError('Failed to load TradingView library');
        setLoading(false);
      };
      
      document.body.appendChild(tvScript);
    }
    
    function createWidget() {
      if (!chartContainerRef.current) {
        setTimeout(createWidget, 100);
        return;
      }
      
      if (widgetRef.current) {
        return;
      }

      if (!window.TradingView || !window.Datafeeds) {
        setError('TradingView library not available');
        setLoading(false);
        return;
      }

      try {
        console.log('[TradingViewChart] Creating widget with interval:', interval);
        
        const datafeed = new window.Datafeeds.UDFCompatibleDatafeed(datafeedUrl, undefined, {
          maxResponseLength: 1000,
          expectedOrder: 'latestFirst'
        });
        
        widgetRef.current = new window.TradingView.widget({
          symbol: symbol,
          interval: interval,
          container: chartContainerRef.current,
          datafeed: datafeed,
          library_path: libraryBasePath + '/',
          locale: 'en',
          disabled_features: ['use_localstorage_for_settings'],
          enabled_features: ['study_templates'],
          fullscreen: false,
          autosize: true,
          theme: 'dark',
          toolbar_bg: '#1e1e1e',
          loading_screen: { backgroundColor: '#1a1a1a' },
          debug: false,
          overrides: {
            'paneProperties.background': '#1a1a1a',
            'paneProperties.vertGridProperties.color': '#2a2a2a',
            'paneProperties.horzGridProperties.color': '#2a2a2a',
          },
        });
        
        console.log('[TradingViewChart] Widget created successfully');
        setLoading(false);
      } catch (err) {
        console.error('Error initializing TradingView widget:', err);
        setError(err.message || 'Failed to initialize widget');
        setLoading(false);
      }
    }
    
    return () => {
      if (widgetRef.current) {
        try {
          widgetRef.current.remove();
        } catch (e) {
          console.error('Error removing widget:', e);
        }
        widgetRef.current = null;
      }
    };
  }, [symbol, interval]); // Recreate when symbol or interval changes

  return (
    <div className="tradingview-chart-container">
      {loading && !error && (
        <div className="loading-message">Loading chart...</div>
      )}
      {error && (
        <div className="error-message">
          <p>Error: {error}</p>
          <p>Please check the browser console for details.</p>
        </div>
      )}
      <div ref={chartContainerRef} className="tradingview-chart" />
    </div>
  );
}

export default TradingViewChart;

