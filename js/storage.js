import { createInitialState } from './game.js';

const STORAGE_KEY = 'tm-player-board:v1';

export function loadGameState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw);
    if (
      typeof parsed?.generation !== 'number' ||
      !Array.isArray(parsed?.players) ||
      !parsed?.settings
    ) {
      return createInitialState();
    }

    return {
      generation: Math.max(1, parsed.generation),
      players: parsed.players,
      activePlayerId: parsed.activePlayerId ?? parsed.players[0]?.id ?? null,
      settings: {
        convertEnergyToHeat:
          typeof parsed.settings.convertEnergyToHeat === 'boolean'
            ? parsed.settings.convertEnergyToHeat
            : true,
        defaultStartingTr:
          typeof parsed.settings.defaultStartingTr === 'number'
            ? parsed.settings.defaultStartingTr
            : 20,
        defaultStartingProduction:
          typeof parsed.settings.defaultStartingProduction === 'number'
            ? parsed.settings.defaultStartingProduction
            : 0,
      },
      log: Array.isArray(parsed.log) ? parsed.log : [],
      history: [],
    };
  } catch {
    return createInitialState();
  }
}

export function saveGameState(state) {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        generation: state.generation,
        players: state.players,
        activePlayerId: state.activePlayerId,
        settings: state.settings,
        log: state.log,
      })
    );
  } catch {
    // Ignore storage quota or private-mode errors
  }
}
