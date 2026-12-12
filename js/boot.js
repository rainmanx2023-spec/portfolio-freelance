/* adds the .js flag before first paint (entrance states are keyed to it); if fx.js never runs, content still appears after 600ms */
document.documentElement.classList.add('js');
setTimeout(function () { document.documentElement.classList.add('ready'); }, 600);
