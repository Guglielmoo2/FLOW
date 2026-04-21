// =============================================================
// VenueMarker — cinematic pin rendered as detached HTML.
// CSS drives the states via data attributes (no React reconciliation).
// =============================================================
import type { Venue } from '@shared/domain/types';

function venueGlyph(category: string | null): string {
  // Minimal glyphs per category — kept small, monochrome.
  const c = (category ?? '').toLowerCase();
  if (c.includes('club') || c.includes('after')) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>';
  }
  if (c.includes('cocktail')) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 22h8"/><path d="M12 11v11"/><path d="M20 2 4 2l8 9 8-9Z"/></svg>';
  }
  if (c.includes('rooftop') || c.includes('concert')) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v20"/><path d="m2 22 10-20 10 20"/></svg>';
  }
  return '<svg viewBox="0 0 24 24" fill="currentColor" stroke="none"><circle cx="12" cy="12" r="4"/></svg>';
}

/** Attach markup to a detached DOM node. Called once per venue by MapCanvas. */
export const VenueMarker = {
  render(el: HTMLDivElement, venue: Venue) {
    el.className = 'flow-marker';
    el.setAttribute('role', 'button');
    el.setAttribute('aria-label', venue.name);
    el.innerHTML = `
      <span class="flow-marker__halo"></span>
      <span class="flow-marker__ring"></span>
      <span class="flow-marker__core">
        <span class="flow-marker__glyph">${venueGlyph(venue.category)}</span>
      </span>
      <span class="flow-marker__label">${escapeHtml(venue.name)}</span>
    `;
  },
};

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string
  ));
}
