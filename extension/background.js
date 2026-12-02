// Copyright (c) 2011 The Chromium Authors. All rights reserved.
// Use of this source code is governed by a BSD-style license that can be
// found in the LICENSE file.
//
// Manifest V3 service worker.
// - The menu is created once, on install/update. A service worker restarts many
//   times; creating the menu on every start throws "duplicate id".
// - Service workers cannot pass `onclick` to contextMenus.create, so clicks are
//   handled by chrome.contextMenus.onClicked, registered at the top level so the
//   listener exists when the worker wakes up for the event.

const MENU_ID = 'imageinfo';

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: MENU_ID,
    title: 'Get image info',
    type: 'normal',
    contexts: ['image']
  });
});

chrome.contextMenus.onClicked.addListener((info) => {
  if (info.menuItemId !== MENU_ID || !info.srcUrl) return;
  // The URL is passed in the fragment, encoded so '#' or '?' in it survive.
  chrome.windows.create({
    url: 'info.html#' + encodeURIComponent(info.srcUrl),
    type: 'popup',
    width: 520,
    height: 660
  });
});
