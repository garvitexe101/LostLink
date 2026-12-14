import React from 'react';
import { createRoot } from 'react-dom/client';
import './styles/react-widgets.css';

import NotificationBell from './components/NotificationBell';
import LiveTrustStrip from './components/LiveTrustStrip';
import BrowseDirectory from './components/BrowseDirectory';
import AdminWorkbench from './components/AdminWorkbench';
import MatchScoreVisualizer from './components/MatchScoreVisualizer';
import LiveMatchHint from './components/LiveMatchHint';
import PhotoDropzone from './components/PhotoDropzone';
import LostResponseBox from './components/LostResponseBox';

function mountNotificationBell() {
  const topbar = document.querySelector('header.topbar');
  if (!topbar || document.getElementById('reactTopbarBell')) return;
  const profileBtn = topbar.querySelector('.profile-btn');
  const slot = document.createElement('div');
  slot.id = 'reactTopbarBell';
  slot.className = 'll-topbar-bell-slot';
  if (profileBtn) {
    topbar.insertBefore(slot, profileBtn);
  } else {
    topbar.appendChild(slot);
  }
  createRoot(slot).render(<NotificationBell />);
}

function mountLiveTrustStrip() {
  const target = document.getElementById('reactTrustStrip');
  if (!target) return;
  target.classList.add('ll-trust-mounted');
  createRoot(target).render(<LiveTrustStrip />);
}

function mountBrowseDirectory() {
  const target = document.getElementById('reactBrowseRoot');
  if (!target) return;
  createRoot(target).render(<BrowseDirectory />);
}

function mountAdminWorkbench() {
  if (document.body.dataset.reactAdmin !== 'true') return;
  const target = document.getElementById('adminApp');
  if (!target) return;
  createRoot(target).render(<AdminWorkbench />);
}

function mountReportEnhancements() {
  if (document.body.dataset.page !== 'report') return;
  const reportType = document.body.dataset.type === 'found' ? 'found' : 'lost';

  const hintTarget = document.getElementById('reactMatchHint');
  if (hintTarget) {
    createRoot(hintTarget).render(<LiveMatchHint reportType={reportType} />);
  }

  let dropzoneMounted = false;
  function tryMountDropzone() {
    if (dropzoneMounted) return true;
    const itemImage = document.getElementById('itemImage');
    const label = itemImage?.closest('label.image-upload');
    if (!label) return false;
    let slot = document.getElementById('reactPhotoDropzone');
    if (!slot) {
      slot = document.createElement('div');
      slot.id = 'reactPhotoDropzone';
      itemImage.style.display = 'none';
      label.insertBefore(slot, itemImage);
    }
    dropzoneMounted = true;
    createRoot(slot).render(<PhotoDropzone />);
    return true;
  }

  if (!tryMountDropzone()) {
    const observer = new MutationObserver(() => {
      if (tryMountDropzone()) observer.disconnect();
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }
}

function mountMatchVisualizers() {
  let itemMatchesRoot = null;
  function renderItemMatches(detail) {
    const target = document.getElementById('reactItemMatches') || document.getElementById('ownerMatches');
    if (!target || !detail) return;
    if (!itemMatchesRoot) {
      target.innerHTML = '';
      itemMatchesRoot = createRoot(target);
    }
    itemMatchesRoot.render(
      <div>
        <h3>Possible matches</h3>
        <MatchScoreVisualizer matches={detail.matches || []} baseItem={detail.item} />
      </div>
    );
  }

  if (window.__lostlinkOwnerMatches) {
    renderItemMatches(window.__lostlinkOwnerMatches);
  }
  window.addEventListener('lostlink:owner-matches', (e) => renderItemMatches(e.detail));

  let profileMatchesRoot = null;
  function renderProfileMatches(detail) {
    const target = document.getElementById('reactProfileMatches');
    if (!target || !detail) return;
    if (!profileMatchesRoot) {
      target.innerHTML = '';
      profileMatchesRoot = createRoot(target);
    }
    profileMatchesRoot.render(
      <MatchScoreVisualizer
        matches={detail.matches || []}
        emptyMessage="No possible matches yet."
      />
    );
  }

  if (window.__lostlinkProfileData) {
    renderProfileMatches(window.__lostlinkProfileData);
  }
  window.addEventListener('lostlink:profile-loaded', (e) => renderProfileMatches(e.detail));

  let lostResponseRoot = null;
  function renderLostResponse(detail) {
    const target = document.getElementById('reactLostResponse');
    if (!target || !detail || !detail.item) return;
    if (!lostResponseRoot) {
      target.innerHTML = '';
      lostResponseRoot = createRoot(target);
    }
    lostResponseRoot.render(<LostResponseBox item={detail.item} />);
  }

  if (window.__lostlinkLostItem) {
    renderLostResponse(window.__lostlinkLostItem);
  }
  window.addEventListener('lostlink:lost-item-loaded', (e) => renderLostResponse(e.detail));
}

function initReactIslands() {
  mountNotificationBell();
  mountLiveTrustStrip();
  mountBrowseDirectory();
  mountAdminWorkbench();
  mountReportEnhancements();
  mountMatchVisualizers();
}

window.__lostlinkReactMounted = true;

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initReactIslands);
} else {
  initReactIslands();
}
