export const RESOURCE_LIST = [
  {
    key: 'megacredits',
    label: 'MegaCredits',
    shortLabel: 'M€',
    minProduction: -5,
    accentHex: '#f5b82e',
    hint: 'Income = TR + Prod',
  },
  {
    key: 'steel',
    label: 'Steel',
    shortLabel: 'Steel',
    minProduction: 0,
    accentHex: '#c8753b',
    hint: '2 M€ / Building',
  },
  {
    key: 'titanium',
    label: 'Titanium',
    shortLabel: 'Ti',
    minProduction: 0,
    accentHex: '#8ea8c3',
    hint: '3 M€ / Space',
  },
  {
    key: 'plants',
    label: 'Plants',
    shortLabel: 'Plants',
    minProduction: 0,
    accentHex: '#3ec464',
    hint: '8 → Greenery',
  },
  {
    key: 'energy',
    label: 'Energy',
    shortLabel: 'Energy',
    minProduction: 0,
    accentHex: '#b46bff',
    hint: 'Converts to Heat',
  },
  {
    key: 'heat',
    label: 'Heat',
    shortLabel: 'Heat',
    minProduction: 0,
    accentHex: '#f05438',
    hint: '8 → +1 Temp / TR',
  },
];

export const PLAYER_COLORS = [
  { id: 'red', label: 'Mars Red', hex: '#e04f3e' },
  { id: 'blue', label: 'Ocean Blue', hex: '#3898ec' },
  { id: 'green', label: 'Bio Green', hex: '#37b863' },
  { id: 'yellow', label: 'Solar Gold', hex: '#eab308' },
  { id: 'purple', label: 'Phobos Violet', hex: '#a855f7' },
  { id: 'black', label: 'Basalt Slate', hex: '#94a3b8' },
];

export const CORP_PRESETS = [
  'Beginner Corp',
  'CrediCor',
  'Ecoline',
  'Helion',
  'Mining Guild',
  'Interplanetary Cinematics',
  'Inventrix',
  'PhoboLog',
  'Tharsis Republic',
  'Thorgate',
  'UNMI',
  'Saturn Systems',
  'Teractor',
];

const MAX_HISTORY = 30;
const MAX_LOG = 60;

export function makeId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function getMinProduction(resource) {
  const meta = RESOURCE_LIST.find((r) => r.key === resource);
  return meta ? meta.minProduction : 0;
}

export function getColorHex(colorId) {
  return PLAYER_COLORS.find((c) => c.id === colorId)?.hex ?? '#e04f3e';
}

export function pickNextAvailableColor(players) {
  const used = new Set(players.map((p) => p.color));
  const free = PLAYER_COLORS.find((c) => !used.has(c.id));
  return free ? free.id : PLAYER_COLORS[players.length % PLAYER_COLORS.length].id;
}

export function createPlayer({
  name,
  corporation = '',
  color = 'red',
  startingTr = 20,
  startingProduction = 0,
}) {
  const prod = Math.max(0, startingProduction);
  const tr = Math.max(0, startingTr);
  return {
    id: makeId(),
    name: String(name ?? '').trim() || 'Player',
    corporation: String(corporation ?? '').trim(),
    color,
    tr,
    resources: {
      megacredits: { stock: 0, production: prod },
      steel: { stock: 0, production: prod },
      titanium: { stock: 0, production: prod },
      plants: { stock: 0, production: prod },
      energy: { stock: 0, production: prod },
      heat: { stock: 0, production: prod },
    },
  };
}

export function createInitialState() {
  const defaultPlayer = createPlayer({
    name: 'Player 1',
    corporation: '',
    color: 'red',
    startingTr: 20,
    startingProduction: 0,
  });

  return {
    generation: 1,
    players: [defaultPlayer],
    activePlayerId: defaultPlayer.id,
    settings: {
      convertEnergyToHeat: true,
      defaultStartingTr: 20,
      defaultStartingProduction: 0,
    },
    log: [
      {
        id: makeId(),
        timestamp: Date.now(),
        generation: 1,
        message: 'Game started — Generation 1',
        type: 'system',
      },
    ],
    history: [],
  };
}

export function previewGenerationForPlayer(player, convertEnergyToHeat) {
  const energyConverted = convertEnergyToHeat ? player.resources.energy.stock : 0;
  const mcIncome = player.tr + player.resources.megacredits.production;

  const nextStocks = {
    megacredits: Math.max(0, player.resources.megacredits.stock + mcIncome),
    steel: Math.max(
      0,
      player.resources.steel.stock + player.resources.steel.production
    ),
    titanium: Math.max(
      0,
      player.resources.titanium.stock + player.resources.titanium.production
    ),
    plants: Math.max(
      0,
      player.resources.plants.stock + player.resources.plants.production
    ),
    energy: Math.max(
      0,
      (convertEnergyToHeat ? 0 : player.resources.energy.stock) +
        player.resources.energy.production
    ),
    heat: Math.max(
      0,
      player.resources.heat.stock +
        energyConverted +
        player.resources.heat.production
    ),
  };

  const deltas = {
    megacredits: nextStocks.megacredits - player.resources.megacredits.stock,
    steel: nextStocks.steel - player.resources.steel.stock,
    titanium: nextStocks.titanium - player.resources.titanium.stock,
    plants: nextStocks.plants - player.resources.plants.stock,
    energy: nextStocks.energy - player.resources.energy.stock,
    heat: nextStocks.heat - player.resources.heat.stock,
  };

  return {
    playerId: player.id,
    playerName: player.name,
    color: player.color,
    mcIncome,
    energyConverted,
    deltas,
    nextStocks,
  };
}

function takeSnapshot(state) {
  return {
    generation: state.generation,
    players: state.players.map((p) => ({
      ...p,
      resources: {
        megacredits: { ...p.resources.megacredits },
        steel: { ...p.resources.steel },
        titanium: { ...p.resources.titanium },
        plants: { ...p.resources.plants },
        energy: { ...p.resources.energy },
        heat: { ...p.resources.heat },
      },
    })),
    activePlayerId: state.activePlayerId,
    settings: { ...state.settings },
  };
}

function pushHistory(state) {
  const next = [...state.history, takeSnapshot(state)];
  return next.length > MAX_HISTORY ? next.slice(next.length - MAX_HISTORY) : next;
}

function appendLog(log, generation, message, type) {
  const entry = {
    id: makeId(),
    timestamp: Date.now(),
    generation,
    message,
    type,
  };
  const next = [entry, ...log];
  return next.length > MAX_LOG ? next.slice(0, MAX_LOG) : next;
}

export function gameReducer(state, action) {
  switch (action.type) {
    case 'ADD_PLAYER': {
      const color = action.payload.color ?? pickNextAvailableColor(state.players);
      const newPlayer = createPlayer({
        name: action.payload.name,
        corporation: action.payload.corporation,
        color,
        startingTr: action.payload.startingTr ?? state.settings.defaultStartingTr,
        startingProduction:
          action.payload.startingProduction ??
          state.settings.defaultStartingProduction,
      });

      return {
        ...state,
        players: [...state.players, newPlayer],
        activePlayerId: newPlayer.id,
        history: pushHistory(state),
        log: appendLog(
          state.log,
          state.generation,
          `Added ${newPlayer.name}${newPlayer.corporation ? ` (${newPlayer.corporation})` : ''} — TR ${newPlayer.tr}`,
          'player'
        ),
      };
    }

    case 'UPDATE_PLAYER': {
      const { playerId, name, corporation, color } = action.payload;
      const trimmedName = String(name ?? '').trim() || 'Player';
      return {
        ...state,
        players: state.players.map((p) =>
          p.id === playerId
            ? {
                ...p,
                name: trimmedName,
                corporation: String(corporation ?? '').trim(),
                color,
              }
            : p
        ),
        history: pushHistory(state),
        log: appendLog(
          state.log,
          state.generation,
          `Updated player ${trimmedName}`,
          'player'
        ),
      };
    }

    case 'REMOVE_PLAYER': {
      const target = state.players.find((p) => p.id === action.payload.playerId);
      if (!target) return state;
      const remaining = state.players.filter(
        (p) => p.id !== action.payload.playerId
      );
      const nextActive =
        state.activePlayerId === action.payload.playerId
          ? remaining[0]?.id ?? null
          : state.activePlayerId;

      return {
        ...state,
        players: remaining,
        activePlayerId: nextActive,
        history: pushHistory(state),
        log: appendLog(
          state.log,
          state.generation,
          `Removed player ${target.name}`,
          'player'
        ),
      };
    }

    case 'SELECT_PLAYER': {
      if (state.activePlayerId === action.payload.playerId) return state;
      return {
        ...state,
        activePlayerId: action.payload.playerId,
      };
    }

    case 'ADJUST_RESOURCE': {
      const { playerId, resource, field, delta } = action.payload;
      if (delta === 0) return state;

      const minVal = field === 'stock' ? 0 : getMinProduction(resource);
      let changed = false;

      const players = state.players.map((p) => {
        if (p.id !== playerId) return p;
        const current = p.resources[resource][field];
        const nextVal = Math.max(minVal, current + delta);
        if (nextVal === current) return p;
        changed = true;
        return {
          ...p,
          resources: {
            ...p.resources,
            [resource]: {
              ...p.resources[resource],
              [field]: nextVal,
            },
          },
        };
      });

      if (!changed) return state;
      return {
        ...state,
        players,
        history: pushHistory(state),
      };
    }

    case 'SET_RESOURCE': {
      const { playerId, resource, field, value } = action.payload;
      if (!Number.isFinite(value)) return state;
      const minVal = field === 'stock' ? 0 : getMinProduction(resource);
      const clamped = Math.max(minVal, Math.trunc(value));
      let changed = false;

      const players = state.players.map((p) => {
        if (p.id !== playerId) return p;
        if (p.resources[resource][field] === clamped) return p;
        changed = true;
        return {
          ...p,
          resources: {
            ...p.resources,
            [resource]: {
              ...p.resources[resource],
              [field]: clamped,
            },
          },
        };
      });

      if (!changed) return state;
      return {
        ...state,
        players,
        history: pushHistory(state),
      };
    }

    case 'ADJUST_TR': {
      const { playerId, delta } = action.payload;
      if (delta === 0) return state;
      let changed = false;

      const players = state.players.map((p) => {
        if (p.id !== playerId) return p;
        const nextTr = Math.max(0, p.tr + delta);
        if (nextTr === p.tr) return p;
        changed = true;
        return { ...p, tr: nextTr };
      });

      if (!changed) return state;
      return {
        ...state,
        players,
        history: pushHistory(state),
      };
    }

    case 'SET_TR': {
      const { playerId, value } = action.payload;
      if (!Number.isFinite(value)) return state;
      const clamped = Math.max(0, Math.trunc(value));
      let changed = false;

      const players = state.players.map((p) => {
        if (p.id !== playerId) return p;
        if (p.tr === clamped) return p;
        changed = true;
        return { ...p, tr: clamped };
      });

      if (!changed) return state;
      return {
        ...state,
        players,
        history: pushHistory(state),
      };
    }

    case 'CONVERT_HEAT_TO_TR': {
      const target = state.players.find((p) => p.id === action.payload.playerId);
      if (!target || target.resources.heat.stock < 8) return state;

      const players = state.players.map((p) => {
        if (p.id !== target.id) return p;
        return {
          ...p,
          tr: p.tr + 1,
          resources: {
            ...p.resources,
            heat: {
              ...p.resources.heat,
              stock: p.resources.heat.stock - 8,
            },
          },
        };
      });

      return {
        ...state,
        players,
        history: pushHistory(state),
        log: appendLog(
          state.log,
          state.generation,
          `${target.name} spent 8 Heat → +1 TR (now ${target.tr + 1})`,
          'resource'
        ),
      };
    }

    case 'CONVERT_PLANTS_TO_GREENERY': {
      const target = state.players.find((p) => p.id === action.payload.playerId);
      if (!target || target.resources.plants.stock < 8) return state;

      const players = state.players.map((p) => {
        if (p.id !== target.id) return p;
        return {
          ...p,
          tr: p.tr + 1,
          resources: {
            ...p.resources,
            plants: {
              ...p.resources.plants,
              stock: p.resources.plants.stock - 8,
            },
          },
        };
      });

      return {
        ...state,
        players,
        history: pushHistory(state),
        log: appendLog(
          state.log,
          state.generation,
          `${target.name} spent 8 Plants → Greenery & +1 TR (now ${target.tr + 1})`,
          'resource'
        ),
      };
    }

    case 'TOGGLE_ENERGY_CONVERSION': {
      const nextVal = !state.settings.convertEnergyToHeat;
      return {
        ...state,
        settings: {
          ...state.settings,
          convertEnergyToHeat: nextVal,
        },
        history: pushHistory(state),
        log: appendLog(
          state.log,
          state.generation,
          `Energy → Heat conversion ${nextVal ? 'enabled' : 'disabled'}`,
          'system'
        ),
      };
    }

    case 'ADVANCE_GENERATION': {
      if (state.players.length === 0) return state;

      const nextGen = state.generation + 1;
      const convert = state.settings.convertEnergyToHeat;
      let totalEnergyConverted = 0;

      const nextPlayers = state.players.map((p) => {
        const preview = previewGenerationForPlayer(p, convert);
        totalEnergyConverted += preview.energyConverted;

        return {
          ...p,
          resources: {
            megacredits: {
              ...p.resources.megacredits,
              stock: preview.nextStocks.megacredits,
            },
            steel: {
              ...p.resources.steel,
              stock: preview.nextStocks.steel,
            },
            titanium: {
              ...p.resources.titanium,
              stock: preview.nextStocks.titanium,
            },
            plants: {
              ...p.resources.plants,
              stock: preview.nextStocks.plants,
            },
            energy: {
              ...p.resources.energy,
              stock: preview.nextStocks.energy,
            },
            heat: {
              ...p.resources.heat,
              stock: preview.nextStocks.heat,
            },
          },
        };
      });

      const energyNote = convert
        ? totalEnergyConverted > 0
          ? ` (${totalEnergyConverted} Energy → Heat)`
          : ' (Energy → Heat ON)'
        : ' (Energy → Heat OFF)';

      return {
        ...state,
        generation: nextGen,
        players: nextPlayers,
        history: pushHistory(state),
        log: appendLog(
          state.log,
          nextGen,
          `Advanced to Generation ${nextGen}${energyNote}`,
          'generation'
        ),
      };
    }

    case 'UNDO': {
      if (state.history.length === 0) return state;
      const previous = state.history[state.history.length - 1];
      return {
        ...previous,
        history: state.history.slice(0, -1),
        log: appendLog(
          state.log,
          previous.generation,
          'Undid last change',
          'system'
        ),
      };
    }

    case 'RESET_GAME': {
      const keepPlayers = action.payload?.keepPlayers ?? true;
      if (!keepPlayers || state.players.length === 0) {
        return createInitialState();
      }

      const prod = state.settings.defaultStartingProduction;
      const tr = state.settings.defaultStartingTr;
      const resetPlayers = state.players.map((p) => ({
        ...p,
        tr,
        resources: {
          megacredits: { stock: 0, production: prod },
          steel: { stock: 0, production: prod },
          titanium: { stock: 0, production: prod },
          plants: { stock: 0, production: prod },
          energy: { stock: 0, production: prod },
          heat: { stock: 0, production: prod },
        },
      }));

      return {
        ...state,
        generation: 1,
        players: resetPlayers,
        activePlayerId: resetPlayers[0]?.id ?? null,
        history: pushHistory(state),
        log: appendLog(
          state.log,
          1,
          'Reset all player boards to Generation 1',
          'system'
        ),
      };
    }

    default:
      return state;
  }
}
