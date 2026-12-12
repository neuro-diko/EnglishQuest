declare const __CLAUDE__:boolean;declare const __GEMINI__:boolean;
if(__CLAUDE__||__GEMINI__)await import('./claude/fetch-shim');
import {isAuthCallback,supabase as authClient} from './lib/supabase';
async function finishSignIn(){if(!isAuthCallback())return;const params=new URLSearchParams(location.hash.replace(/^#\/?/,''));const failure=params.get('error_description');if(failure)sessionStorage.setItem('eq-auth-error',failure);if(authClient)await authClient.auth.getSession();history.replaceState(null,'',location.href.split('#')[0].split('?')[0]+'#/account')}
import React from 'react';import ReactDOM from 'react-dom/client';import {HashRouter} from 'react-router-dom';import App from './App';import './style.css';
finishSignIn().finally(()=>{ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode><HashRouter><App/></HashRouter></React.StrictMode>);void import('./lib/sync').then(m=>m.startSync())});

if (!__CLAUDE__ && 'serviceWorker' in navigator && !location.hostname.includes('localhost')) window.addEventListener('load',()=>{navigator.serviceWorker.register('./sw.js').catch(()=>{})});
