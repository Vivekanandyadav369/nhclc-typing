// Keep the existing <script src="app.js">. Resolve modules beside this file.
(() => {
  const base = document.currentScript?.src || location.href;
  const ready = document.readyState === 'loading'
    ? new Promise(resolve => document.addEventListener('DOMContentLoaded', resolve, { once: true }))
    : Promise.resolve();
  ready.then(() => import(new URL('./modules/main.js', base).href))
    .then(({ init }) => init())
    .catch(error => {
      console.error('Typing app failed to start', error);
      const warning = document.getElementById('env-warning') || document.body.appendChild(document.createElement('p'));
      warning.textContent = 'Unable to start. Check the modules folder and use Live Server or Vercel.';
      warning.classList.remove('hidden');
    });
})();
