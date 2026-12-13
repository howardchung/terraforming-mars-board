export function resourceIconSvg(type, size = 20) {
  switch (type) {
    case 'megacredits':
      return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <polygon points="12,2 21,7 21,17 12,22 3,17 3,7" fill="currentColor" fill-opacity="0.18" stroke="currentColor" stroke-width="1.8"/>
        <text x="12" y="16" text-anchor="middle" font-size="11" font-weight="800" fill="currentColor" font-family="system-ui, sans-serif">€</text>
      </svg>`;
    case 'steel':
      return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M4 6h16v3H14v6h6v3H4v-3h6V9H4V6z" fill="currentColor" fill-opacity="0.25" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>
      </svg>`;
    case 'titanium':
      return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <polygon points="12,2.5 14.9,8.7 21.7,9.5 16.6,14.2 18,20.9 12,17.5 6,20.9 7.4,14.2 2.3,9.5 9.1,8.7" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>
      </svg>`;
    case 'plants':
      return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M5 19C5 11 10 5 19 4c-1 9-6 14-14 15z" fill="currentColor" fill-opacity="0.24" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M5 19c4-4 8-7 13-11" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>
      </svg>`;
    case 'energy':
      return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M13 2L4.5 13.5H11l-1 8.5L19.5 10.5H13L13 2z" fill="currentColor" fill-opacity="0.26" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>
      </svg>`;
    case 'heat':
      return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M12.5 2.5c.8 3.6-2.5 5.4-2.5 8.5 0 1.4 1 2.4 2.2 2.4 1.5 0 2.6-1.4 2.4-3.4 2.4 1.8 3.9 4.2 3.9 6.8a6.5 6.5 0 11-13 0c0-3.7 2.5-6.6 7-14.3z" fill="currentColor" fill-opacity="0.26" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>
      </svg>`;
    default:
      return '';
  }
}

export function marsGlobeSvg(size = 24, className = '') {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" class="${className}" aria-hidden="true">
    <circle cx="12" cy="12" r="9.5" fill="currentColor" fill-opacity="0.18" stroke="currentColor" stroke-width="1.8"/>
    <path d="M3.5 10.5c3-1.2 6.5-1.2 9.5 0s6.2 1.2 7.5.2M4.5 15.5c2.6-1 5.5-.8 8.3.4 2.2.9 4.5.8 6.4-.2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
    <circle cx="9" cy="7.5" r="1.4" fill="currentColor" fill-opacity="0.65"/>
  </svg>`;
}

export function undoSvg(size = 18) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 010 11H11"/>
  </svg>`;
}

export function historySvg(size = 18) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/>
  </svg>`;
}

export function plusSvg(size = 16) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true">
    <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
  </svg>`;
}

export function editSvg(size = 15) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 113 3L7 19l-4 1 1-4L16.5 3.5z"/>
  </svg>`;
}
