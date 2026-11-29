declare const __CLAUDE__:boolean;
if(__CLAUDE__)await import('./claude/fetch-shim');
import React from 'react';import ReactDOM from 'react-dom/client';import {HashRouter} from 'react-router-dom';import App from './App';import './style.css';
ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode><HashRouter><App/></HashRouter></React.StrictMode>);

if (!__CLAUDE__ && 'serviceWorker' in navigator && !location.hostname.includes('localhost')) window.addEventListener('load',()=>{navigator.serviceWorker.register('./sw.js').catch(()=>{})});
