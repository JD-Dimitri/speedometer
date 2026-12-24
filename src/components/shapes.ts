import type { VehicleId } from '../types';
/** Silhouettes de profil, viewBox 0 0 64 28. Contenu fixe, jamais issu de l'utilisateur. */
export const SHAPES: Record<VehicleId, string> = {
    walk: '<circle cx="33" cy="3.6" r="3.4"/><path fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" d="M32 10L31 17L36 21L37 26.500M31 17L28 22L24.500 26.500M32 10L27 13L26 17M32.500 10.500L36 14L39.500 15"/>',
    run: '<circle cx="38" cy="3.600" r="3.400"/><path fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" d="M34.500 9.500L30 16.500L36 20L34 26.500M30 16.500L26 21.500L18.500 21M34.500 9.500L27.500 9L24.500 13M35 10L38.500 14L43.500 12.500"/>',
    truck: '<path d="M2 3h38v17H26a6 6 0 0 0-12 0H2zM42 8h11l9 8v7h-5a6 6 0 0 0-12 0h-3z"/><circle cx="20" cy="22" r="4.5"/><circle cx="51" cy="22" r="4.5"/>',
    bus: '<path fill-rule="evenodd" d="M5 3h51c4 0 6 3 6 7v12h-7a6 6 0 0 0-12 0H22a6 6 0 0 0-12 0H2V6c0-2 1-3 3-3zm1 4v6h11V7zm14 0v6h11V7zm14 0v6h11V7zm14 0v6h11c0-4-1-6-4-6z"/><circle cx="16" cy="22" r="4.5"/><circle cx="49" cy="22" r="4.5"/>',
    heli: '<path d="M18 1h42v2.500H41V7c10 0 17 5 17 11 0 3-3 4-7 4H37c-5 0-8-3-11-8L6 11 2 4h4l4 4 18 1c3-1 6-2 9-2V3.500H18zM30 25h30v2.500H30z"/>',
    car: '<path d="M4 20c-2 0-2-7 2-8l10-2c5-6 9-7 17-7 7 0 11 3 15 7 9 1 13 3 13 10h-6a6 6 0 0 0-12 0H22a6 6 0 0 0-12 0z"/><circle cx="16" cy="21" r="4.5"/><circle cx="49" cy="21" r="4.5"/>',
    moto: '<circle cx="13" cy="19" r="8"/><circle cx="51" cy="19" r="8"/><path d="M12 17l8-7h13l7-3-3-5h7l8 16-4 2-5-9-8 9H27l-8-4z"/>',
    bike: '<path fill="none" stroke="currentColor" stroke-width="2.6" d="M22 19a9 9 0 1 1-18 0 9 9 0 0 1 18 0zM60 19a9 9 0 1 1-18 0 9 9 0 0 1 18 0zM13 19l9-12h20L31 19H13m18 0L21 3m-5 0h9m26 16L41 3h7"/>',
    train: '<path d="M2 5h36c12 0 21 7 24 13 0 4-3 5-6 5H2zM7 9v6h9V9zm13 0v6h9V9zm13 0v6h16c-4-4-9-6-16-6z" fill-rule="evenodd"/><path d="M2 25h60v2H2z"/>',
    boat: '<path d="M4 17h57c-3 6-7 9-12 9H12c-4 0-7-4-8-9zM17 15l4-8h17l9 8zM27 5V0h2v5z"/>',
    drone: '<path d="M2 5h22v3H2zM40 5h22v3H40zM12 8h3v5h10l3-3h8l3 3h10V8h3v9H39l-3 4h-8l-3-4H12zM22 21h3l-3 6h-3zM39 21h3l3 6h-3z"/>',
    plane: '<path d="M3 3h6l8 8h13L21 0h6l15 11h10c6 0 10 2 10 5s-4 4-10 4H41L27 28h-6l8-8H12C7 20 5 17 3 3z"/>',
    rocket: '<path d="M62 14c-6-6-14-8-22-8H20L10 0H5l5 9v10l-5 9h5l10-6h20c8 0 16-2 22-8zM8 11L0 14l8 3z"/><circle cx="43" cy="14" r="3.2" fill="#888"/>',
  };
