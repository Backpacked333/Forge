const paths={
tour:'<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M10 8.6v6.8l5.5-3.4z" fill="currentColor" stroke="none"/>',
cube:'<path d="M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5m-9 5v10"/>',
globe:'<circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4.25" ry="9.5"/><path d="M2.5 12h19"/>',
mute:'<path d="M11 4 5.7 9H2.5v6h3.2l5.3 5zM16 9l6 6m0-6-6 6"/>',
volume:'<path d="M11 4 5.7 9H2.5v6h3.2l5.3 5zM15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
full:'<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>',
small:'<path d="M3 9h6V3m6 0v6h6m0 6h-6v6m-6 0v-6H3"/>',
tune:'<path d="M3 7h5m4 0h9M3 17h10m4 0h4"/><circle cx="10" cy="7" r="2.2"/><circle cx="15" cy="17" r="2.2"/>',
orbit:'<path d="M17.2 7.1c3.1 1 5.3 2.6 5.3 4.9 0 3.1-4.8 5.5-10.5 5.5S1.5 15.1 1.5 12c0-2.8 4.2-5 9-5.4m-2.8-3 3.4 3-3.4 3.4"/><circle cx="12" cy="12" r="1.2"/>',
play:'<path d="M6.5 4.2Q6.5 2.8 8 3.65l13 7.6q1.2.75 0 1.5L8 20.35q-1.5.85-1.5-.55Z" fill="currentColor" stroke="none"/>',
pause:'<path d="M6 4h4v16H6zm8 0h4v16h-4z" fill="currentColor" stroke="none"/>',
prev:'<path d="M6 5.5h2v13H6zM18 6v12l-9-6z" fill="currentColor" stroke-width="1.2"/>',
next:'<path d="M16 5.5h2v13h-2zM6 6v12l9-6z" fill="currentColor" stroke-width="1.2"/>',
grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
left:'<path d="m14 5-7 7 7 7"/>',right:'<path d="m10 5 7 7-7 7"/>',close:'<path d="M5 5l14 14M5 19 19 5"/>',
reset:'<path d="M4 11a8 8 0 1 1 2 6M4 5v6h6"/>',
info:'<circle cx="12" cy="12" r="9.5"/><path d="M12 11v5m0-9v.7"/>',
layers:'<path d="m12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5"/>',
focus:'<circle cx="12" cy="12" r="6"/><path d="M12 2v6m0 8v6M2 12h6m8 0h6"/>',
plus:'<path d="M12 4v16m-8-8h16"/>',check:'<path d="m4 12 5 5L20 6"/>'
};export const icon=n=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" aria-hidden="true">'+paths[n]+'</svg>';

