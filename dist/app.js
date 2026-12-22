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

  const dialog = document.querySelector('#explorer');
  const steps = [...dialog.querySelectorAll('.steps button')];
  const panels = [...dialog.querySelectorAll('.stage')];
  const status = dialog.querySelector('#model-state');
  let model, loading, stage = 0;
  function showStage(n) {
    stage = n;
    steps.forEach((step,i) => {
      step.setAttribute('aria-pressed',String(i===n));
      panels[i].hidden = i!==n;
    });
    model?.focus(n);
  }
  steps.forEach((button,i)=>button.onclick = ()=>showStage(i));
  dialog.querySelectorAll('[data-stage]').forEach(button => button.onclick = () => {
    showStage(Number(button.dataset.stage));
    steps[stage].focus({preventScroll:true});
  });
  dialog.querySelector('.dialog-close').onclick = () => dialog.close();
  dialog.addEventListener('close',()=>model?.stop());
  document.querySelectorAll('[data-explore]').forEach(button => {
    button.hidden = false;
    button.addEventListener('click', async () => {
      dialog.showModal();
      dialog.scrollTop = 0;
      showStage(Number(button.dataset.explore));
      if (model) return;
      try {
        loading ??= new Promise((resolve,reject) => {
          const script = document.createElement('script');
          script.src = 'model.js?v=2';
          script.onload = () => resolve(window.Samera3D);
          script.onerror = () => reject(new Error('Modello 3D non disponibile'));
          document.head.append(script);
        }).then(module => module.createViewer(dialog));
        model = await loading;
        if (dialog.open) model.focus(stage,true);
      } catch (error) {
        console.warn("Samera 3D",error.message);
        loading = null;
        status.textContent = 'Vista illustrata · Seleziona le tre fasi';
      }
    });
  });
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
    produzione:'Produzione industriale', stampa:'Stampa 3D', nfc:'Tag NFC',
    software:'Software e IT', integrata:'Soluzione integrata',
    monitoraggio: 'Monitoraggio di macchine e processi',
    connessione: 'IoT e macchine connesse', qualita: 'AI e controllo qualità', automazione: 'Automazione su misura'
  };
  const selected = interests[new URLSearchParams(location.search).get('ambito')];
  if (typeof selected === 'string') interest.value = selected;
  const dialog = document.querySelector('#brief-dialog');
  dialog.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
}
