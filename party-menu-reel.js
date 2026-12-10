/* Decorate the real menu routes without changing navigation, controls, rules or save data. */
(() => {
  'use strict';
  const root = document.getElementById('screen');
  if (!root) return;
  const routes = [
    ['home','.party-title','.console-lcd','', 'arcade','#a9f5d9'],
    ['join','.party-counts','.party-heading','CONTROLLER BAY','arcade','#f9cea5'],
    ['locker','.character-picker-page','.party-heading','CHARACTER LOCKER','arcade','#a9f5d9'],
    ['catalog','.party-catalog','.catalog-heading','CARTRIDGE ARCHIVE','arcade','#f9d589'],
    ['settings','.party-options','.party-heading','CONTROL PANEL','arcade','#abe0fa'],
    ['king','.arena:has(#arenaEnter)','.arena > header','CHAMPIONSHIP DESK','king','#ffcc82'],
    ['tag','.tag-format-setup','.tag-league > header','FORMAT SELECT','tag','#93f1d6']
  ];
  let job = 0;
  function update() {
    job = 0;
    const rule = !root.classList.contains('gameplay-fit') && routes.find(([, selector]) => root.querySelector(selector));
    const key = rule ? rule[0] : '';
    if (root.dataset.mobReel !== key) root.dataset.mobReel = key;
    if (!rule) return;
    const [, , target, label, background, accent] = rule;
    const header = root.querySelector(target);
    if (!header || header.dataset.mobReelDecorated) return;
    header.dataset.mobReelDecorated = key;
    header.style.setProperty('--mob-reel-image', 'url("art/party-venues/' + background + '.webp")');
    header.style.setProperty('--mob-reel-accent', accent);
    if (key !== 'home') header.classList.add('mob-reel-header');
    header.classList.add('mob-reel-flicker');
    if (!label) return;
    const marker = document.createElement('span');
    marker.className = 'mob-reel-marker';
    marker.setAttribute('aria-hidden', 'true');
    marker.textContent = label;
    (header.querySelector('.catalog-title') || header).prepend(marker);
  }
  function queue() { if (!job) job = requestAnimationFrame(update); }
  new MutationObserver(queue).observe(root, {childList:true, subtree:true, attributes:true, attributeFilter:['class']});
  queue();
})();
