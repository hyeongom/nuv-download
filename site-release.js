'use strict';
// Fetch only the public release feed. Questions and troubleshooting inputs stay in this page.
fetch('version.json', {cache: 'no-store'}).then(response => {
  if (!response.ok) throw new Error('Release feed unavailable');
  return response.json();
}).then(feed => {
  const allowed = value => typeof value === 'string' && (/^https:\/\/github\.com\/hyeongom\/nuv-download\/releases\/download\//.test(value) || /^https:\/\/hyeongom\.github\.io\/nuv-download\/recovery\/NUV-[A-Za-z0-9.-]+\.zip$/.test(value));
  document.querySelectorAll('[data-version]').forEach(node => {
    const value = feed[node.dataset.version];
    if (typeof value === 'string' && /^\d+\.\d+\.\d+$/.test(value)) node.textContent = value;
  });
  document.querySelectorAll('[data-download]').forEach(node => {
    const value = feed.downloads?.[node.dataset.download];
    if (allowed(value)) node.href = value;
  });
  const extension = Object.entries(feed.downloads || {}).find(([name]) => name.startsWith('NUV-Browser-Extension-'));
  if (extension && allowed(extension[1])) document.querySelector('[data-extension-download]').href = extension[1];
  // Show one summary from the latest release, independent of the per-platform history.
  const latest=document.querySelector('#latest-change');
  if(latest && typeof feed.notes==='string' && feed.notes.trim()){
    const firstLine=feed.notes.trim().split(/\r?\n/)[0];
    const stop=firstLine.indexOf('다. ');
    latest.querySelector('p').textContent=stop<0 ? firstLine : firstLine.slice(0,stop+2);
    const link=latest.querySelector('a');
    if(link){
      link.textContent='패치노트 보기 →';
      link.href='#notes';
    }
  }
  if(feed.androidNotes && document.querySelector('#latest-android-notes')) document.querySelector('#latest-android-notes').textContent=feed.androidNotes;
  const pcNotes = feed.pcNotes || (!feed.androidNotes ? feed.notes : null);
  if (typeof pcNotes === 'string' && pcNotes.trim()) document.querySelector('#latest-pc-notes').textContent = pcNotes;
}).catch(() => { /* Keep the verified download links supplied in the HTML. */ });
