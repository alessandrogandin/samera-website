'use strict';

const menu = document.querySelector('.menu-toggle');
const nav = document.querySelector('#nav');
menu.hidden = false;
nav.classList.add('collapsible');


function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  menu.textContent = open ? 'Chiudi' : 'Menu';
  nav.classList.toggle('open', open);
}
menu.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
document.addEventListener('click', e => {
  if (!menu.contains(e.target)) setMenu(false);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && nav.classList.contains('open')) {
    setMenu(false);
    menu.focus();
  }
});
window.matchMedia('(min-width: 901px)').addEventListener('change', () => setMenu(false));
document.querySelector('#year').textContent = new Date().getFullYear();

if (document.body.classList.contains('homepage')) {
  if (['#design','#make','#connect','#metodo'].includes(location.hash)) {
    location.replace('metodo.html'+location.hash);
  }
  const tabs = [...document.querySelectorAll('[role=tab]')];
  function selectTab(selected) {
    for (const tab of tabs) {
      const active = selected === tab;
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
      document.getElementById(tab.getAttribute('aria-controls')).hidden = !active;
    }
  }
  tabs.forEach((tab,i) => {
    tab.addEventListener('click', () => selectTab(tab));
    tab.addEventListener('keydown', event => {
      const each = {ArrowRight:i+1,ArrowLeft:i-1,Home:0,End:tabs.length-1};
      if (!Object.hasOwn(each,event.key)) return;
      event.preventDefault();
      const next = tabs[(each[event.key]+tabs.length)%tabs.length];
      selectTab(next);
      next.focus();
    });
  });
  selectTab(tabs[0]);
  tabs[0].parentNode.hidden = false;
  const sections = [...nav.querySelectorAll('a')].map(a=>[a,document.querySelector(a.hash)]);
  function highlight() {
    sections.forEach(([a,section]) => {
      const bounds = section.getBoundingClientRect();
      a.classList.toggle('active',bounds.top < 150 && bounds.bottom >= 150);
    });
  }
  window.addEventListener('scroll',highlight,{passive:true});
  highlight();

  if (location.hash === '#nfc') location.replace('#integrazione');
}
const filters = document.querySelectorAll('[data-filter]');
if (filters.length) document.querySelector('#filter-panel').hidden = false;
filters.forEach(button => button.addEventListener('click', () => {
  filters.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
  document.querySelectorAll('.record').forEach(record => {
    record.hidden = button.dataset.filter !== 'all' && record.dataset.category !== button.dataset.filter;
  });
}));

const interest = document.querySelector('[name=interest]');
if (interest) {
  const interests = {
    produzione:'Produzione industriale', stampa:'Stampa 3D', nfc:'Connettività industriale',
    software:'Software e IT', integrata:'Soluzione integrata',
    monitoraggio: 'Monitoraggio di macchine e processi',
    connessione: 'IoT e macchine connesse', qualita: 'AI e controllo qualità', automazione: 'Automazione su misura'
  };
  const selected = interests[new URLSearchParams(location.search).get('ambito')];
  if (typeof selected === 'string') interest.value = selected;
  const dialog = document.querySelector('#brief-dialog');
  dialog.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
}
