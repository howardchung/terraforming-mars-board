import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  createInitialState,
  gameReducer,
  previewGenerationForPlayer,
} from '../js/game.js';

describe('Terraforming Mars gameReducer (zero-build)', () => {
  it('initializes with Generation 1, 1 player at TR 20, and energy conversion enabled', () => {
    const state = createInitialState();
    assert.equal(state.generation, 1);
    assert.equal(state.players.length, 1);
    assert.equal(state.players[0].tr, 20);
    assert.equal(state.settings.convertEnergyToHeat, true);
  });

  it('adds, updates, and removes players', () => {
    let state = createInitialState();
    state = gameReducer(state, {
      type: 'ADD_PLAYER',
      payload: {
        name: 'Alice',
        corporation: 'Ecoline',
        color: 'green',
        startingTr: 20,
        startingProduction: 1,
      },
    });
    assert.equal(state.players.length, 2);
    const alice = state.players[1];
    assert.equal(alice.name, 'Alice');
    assert.equal(alice.corporation, 'Ecoline');
    assert.equal(alice.resources.plants.production, 1);
    assert.equal(state.activePlayerId, alice.id);

    state = gameReducer(state, {
      type: 'UPDATE_PLAYER',
      payload: {
        playerId: alice.id,
        name: 'Alice M.',
        corporation: 'Tharsis Republic',
        color: 'blue',
      },
    });
    assert.equal(state.players[1].name, 'Alice M.');
    assert.equal(state.players[1].color, 'blue');

    state = gameReducer(state, {
      type: 'REMOVE_PLAYER',
      payload: { playerId: alice.id },
    });
    assert.equal(state.players.length, 1);
    assert.equal(state.activePlayerId, state.players[0].id);
  });

  it('clamps MC production to -5 and other productions/stocks to 0', () => {
    let state = createInitialState();
    const id = state.players[0].id;

    state = gameReducer(state, {
      type: 'ADJUST_RESOURCE',
      payload: { playerId: id, resource: 'megacredits', field: 'production', delta: -10 },
    });
    assert.equal(state.players[0].resources.megacredits.production, -5);

    state = gameReducer(state, {
      type: 'ADJUST_RESOURCE',
      payload: { playerId: id, resource: 'steel', field: 'production', delta: -3 },
    });
    assert.equal(state.players[0].resources.steel.production, 0);

    state = gameReducer(state, {
      type: 'ADJUST_RESOURCE',
      payload: { playerId: id, resource: 'heat', field: 'stock', delta: -5 },
    });
    assert.equal(state.players[0].resources.heat.stock, 0);
  });

  it('advances generation with energy-to-heat conversion ON', () => {
    let state = createInitialState();
    const id = state.players[0].id;

    state = gameReducer(state, { type: 'SET_TR', payload: { playerId: id, value: 22 } });
    state = gameReducer(state, {
      type: 'SET_RESOURCE',
      payload: { playerId: id, resource: 'megacredits', field: 'stock', value: 10 },
    });
    state = gameReducer(state, {
      type: 'SET_RESOURCE',
      payload: { playerId: id, resource: 'megacredits', field: 'production', value: -2 },
    });
    state = gameReducer(state, {
      type: 'SET_RESOURCE',
      payload: { playerId: id, resource: 'energy', field: 'stock', value: 4 },
    });
    state = gameReducer(state, {
      type: 'SET_RESOURCE',
      payload: { playerId: id, resource: 'energy', field: 'production', value: 3 },
    });
    state = gameReducer(state, {
      type: 'SET_RESOURCE',
      payload: { playerId: id, resource: 'heat', field: 'stock', value: 2 },
    });
    state = gameReducer(state, {
      type: 'SET_RESOURCE',
      payload: { playerId: id, resource: 'heat', field: 'production', value: 1 },
    });

    const preview = previewGenerationForPlayer(state.players[0], true);
    assert.equal(preview.mcIncome, 20);
    assert.equal(preview.energyConverted, 4);
    assert.equal(preview.nextStocks.megacredits, 30);
    assert.equal(preview.nextStocks.energy, 3);
    assert.equal(preview.nextStocks.heat, 7);

    state = gameReducer(state, { type: 'ADVANCE_GENERATION' });
    assert.equal(state.generation, 2);
    assert.equal(state.players[0].resources.megacredits.stock, 30);
    assert.equal(state.players[0].resources.energy.stock, 3);
    assert.equal(state.players[0].resources.heat.stock, 7);
  });

  it('advances generation with energy-to-heat conversion OFF', () => {
    let state = createInitialState();
    const id = state.players[0].id;

    state = gameReducer(state, { type: 'TOGGLE_ENERGY_CONVERSION' });
    assert.equal(state.settings.convertEnergyToHeat, false);

    state = gameReducer(state, {
      type: 'SET_RESOURCE',
      payload: { playerId: id, resource: 'energy', field: 'stock', value: 4 },
    });
    state = gameReducer(state, {
      type: 'SET_RESOURCE',
      payload: { playerId: id, resource: 'energy', field: 'production', value: 3 },
    });
    state = gameReducer(state, {
      type: 'SET_RESOURCE',
      payload: { playerId: id, resource: 'heat', field: 'stock', value: 2 },
    });
    state = gameReducer(state, {
      type: 'SET_RESOURCE',
      payload: { playerId: id, resource: 'heat', field: 'production', value: 1 },
    });

    state = gameReducer(state, { type: 'ADVANCE_GENERATION' });
    assert.equal(state.generation, 2);
    assert.equal(state.players[0].resources.energy.stock, 7);
    assert.equal(state.players[0].resources.heat.stock, 3);
  });

  it('supports quick convert 8 Heat -> +1 TR and Undo', () => {
    let state = createInitialState();
    const id = state.players[0].id;

    state = gameReducer(state, {
      type: 'SET_RESOURCE',
      payload: { playerId: id, resource: 'heat', field: 'stock', value: 9 },
    });
    state = gameReducer(state, {
      type: 'CONVERT_HEAT_TO_TR',
      payload: { playerId: id },
    });
    assert.equal(state.players[0].resources.heat.stock, 1);
    assert.equal(state.players[0].tr, 21);

    state = gameReducer(state, { type: 'UNDO' });
    assert.equal(state.players[0].resources.heat.stock, 9);
    assert.equal(state.players[0].tr, 20);
  });
});
