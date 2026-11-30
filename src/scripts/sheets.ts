// Expand-in-place sheets: <dialog> gives focus trap, Esc and focus return.
const sheets = new Map<string, HTMLDialogElement>();
document.querySelectorAll<HTMLDialogElement>('dialog[data-sheet]').forEach((d) => sheets.set(d.dataset.sheet!, d));

function open(id: string) {
  const d = sheets.get(id);
  if (!d || d.open) return;
  d.showModal();
  history.replaceState(null, '', `#${id}`);
}

document.addEventListener('click', (e) => {
  const t = e.target as HTMLElement;
  const opener = t.closest<HTMLElement>('[data-open]');
  if (opener) return open(opener.dataset.open!);
  const d = t.closest('dialog');
  if (d && (t.closest('[data-close]') || t === d)) d.close(); // backdrop click lands on the dialog itself
});

sheets.forEach((d) => d.addEventListener('close', () => {
  d.querySelector('video')?.pause();
  history.replaceState(null, '', location.pathname + location.search);
}));

if (sheets.has(location.hash.slice(1))) open(location.hash.slice(1));
