import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

function waitForApi(cb, attempts = 0) {
  if (window.electron) {
    cb();
  } else if (attempts < 20) {
    setTimeout(() => waitForApi(cb, attempts + 1), 50);
  } else {
    cb();
  }
}

waitForApi(() => {
  const root = ReactDOM.createRoot(document.getElementById('root'));
  root.render(<App />);
});