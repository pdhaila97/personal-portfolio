import React from 'react';
import ReactDOM from 'react-dom';
import App from './App';
import { applyTheme, getPreferredTheme } from './lib/theme';
import './styles/index.css';

// Paint the correct theme before React mounts (no flash of wrong background).
applyTheme(getPreferredTheme());

ReactDOM.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
  document.getElementById('root')
);
