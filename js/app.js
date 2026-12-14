import {
  CORP_PRESETS,
  PLAYER_COLORS,
  RESOURCE_LIST,
  gameReducer,
  getColorHex,
  pickNextAvailableColor,
  previewGenerationForPlayer,
} from './game.js';
import {
  editSvg,
  historySvg,
  marsGlobeSvg,
  plusSvg,
  resourceIconSvg,
  undoSvg,
} from './icons.js';
import { loadGameState, saveGameState } from './storage.js';

const root = document.getElementById('app');

let state = loadGameState();
let viewMode = 'board'; // 'board' | 'overview'
let modal = null; // null | { type: 'add-player' | 'edit-player' | 'generation' | 'drawer' }
let editingField = null; // null | { kind: 'tr' | 'resource', resource?, field? }
let isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;
let installEvent = null;

// Draft state for Add/Edit Player modal
let playerDraft = {
  name: '',
  corporation: '',
  color: 'red',
  startingTr: 20,
  startingProduction: 0,
};

function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function dispatch(action) {
  state = gameReducer(state, action);
  saveGameState(state);
  render();
}

function getActivePlayer() {
  return (
    state.players.find((p) => p.id === state.activePlayerId) ??
    state.players[0] ??
    null
  );
}

function openAddPlayerModal() {
  playerDraft = {
    name: '',
    corporation: '',
    color: pickNextAvailableColor(state.players),
    startingTr: state.settings.defaultStartingTr,
    startingProduction: state.settings.defaultStartingProduction,
  };
  modal = { type: 'add-player' };
  render();
  requestAnimationFrame(() => {
    document.getElementById('player-name-input')?.focus();
  });
}

function openEditPlayerModal() {
  const active = getActivePlayer();
  if (!active) return;
  playerDraft = {
    name: active.name,
    corporation: active.corporation,
    color: active.color,
    startingTr: active.tr,
    startingProduction: state.settings.defaultStartingProduction,
  };
  modal = { type: 'edit-player' };
  render();
  requestAnimationFrame(() => {
    document.getElementById('player-name-input')?.focus();
  });
}

function renderEditableNumber({
  value,
  min,
  showPlusSign = false,
  className = '',
  ariaLabel,
  editKey,
  dataAttrs,
}) {
  const isEditing =
    editingField && editingField.key === editKey;

  if (isEditing) {
    return `<input
      type="number"
      inputmode="numeric"
      id="inline-number-input"
      class="editable-number-input ${className}"
      value="${value}"
      min="${min}"
      aria-label="${escapeHtml(ariaLabel)}"
      ${dataAttrs}
    />`;
  }

  const formatted = showPlusSign && value > 0 ? `+${value}` : String(value);
  return `<button
    type="button"
    class="editable-number-btn ${className}"
    data-action="start-inline-edit"
    data-edit-key="${escapeHtml(editKey)}"
    title="Tap to type an exact value"
    aria-label="${escapeHtml(ariaLabel)}: ${formatted}. Tap to edit"
    ${dataAttrs}
  >${formatted}</button>`;
}

function renderResourceCard(meta, values, activePlayer) {
  const isMC = meta.key === 'megacredits';
  const isEnergy = meta.key === 'energy';
  const mcIncome = isMC ? activePlayer.tr + values.production : null;

  let subtagHtml = '';
  let headerRightHtml = '';
  if (isEnergy) {
    const on = state.settings.convertEnergyToHeat;
    subtagHtml = `<span class="resource-subtag ${on ? 'tag-on' : 'tag-off'}">${
      on ? 'Converts to Heat' : 'Kept on Gen'
    }</span>`;
    headerRightHtml = `
      <button
        type="button"
        role="switch"
        aria-checked="${on}"
        class="energy-card-toggle ${on ? 'is-on' : 'is-off'}"
        data-action="toggle-energy"
        title="Toggle Energy to Heat conversion when advancing generation"
      >
        <span class="energy-card-toggle-label">→🔥</span>
        <span class="energy-card-toggle-state">${on ? 'ON' : 'OFF'}</span>
      </button>
    `;
  } else if (isMC) {
    subtagHtml = `<span class="resource-subtag tag-income">Gen Income: ${
      mcIncome >= 0 ? `+${mcIncome}` : mcIncome
    } M€</span>`;
  } else if (meta.hint) {
    subtagHtml = `<span class="resource-subtag">${escapeHtml(meta.hint)}</span>`;
  }

  const stockData = `data-kind="resource" data-resource="${meta.key}" data-field="stock" data-min="0"`;
  const prodData = `data-kind="resource" data-resource="${meta.key}" data-field="production" data-min="${meta.minProduction}"`;

  return `
    <section
      class="resource-card resource-${meta.key}"
      style="--res-accent: ${meta.accentHex}"
      aria-label="${meta.label} tracker"
    >
      <header class="resource-card-header">
        <div class="resource-title-group">
          <span class="resource-icon-badge">${resourceIconSvg(meta.key, 20)}</span>
          <div>
            <h3 class="resource-name">${meta.label}</h3>
            ${subtagHtml}
          </div>
        </div>
        ${headerRightHtml}
      </header>

      <div class="resource-stock-zone">
        <span class="zone-label">STOCK</span>
        <div class="stepper-row">
          <button
            type="button"
            class="step-btn step-secondary"
            data-action="adjust-resource"
            data-resource="${meta.key}"
            data-field="stock"
            data-delta="-5"
            ${values.stock === 0 ? 'disabled' : ''}
            aria-label="Decrease ${meta.label} stock by 5"
          >−5</button>
          <button
            type="button"
            class="step-btn step-primary"
            data-action="adjust-resource"
            data-resource="${meta.key}"
            data-field="stock"
            data-delta="-1"
            ${values.stock === 0 ? 'disabled' : ''}
            aria-label="Decrease ${meta.label} stock by 1"
          >−1</button>

          ${renderEditableNumber({
            value: values.stock,
            min: 0,
            className: 'stock-value',
            ariaLabel: `${meta.label} stock`,
            editKey: `${meta.key}:stock`,
            dataAttrs: stockData,
          })}

          <button
            type="button"
            class="step-btn step-primary"
            data-action="adjust-resource"
            data-resource="${meta.key}"
            data-field="stock"
            data-delta="1"
            aria-label="Increase ${meta.label} stock by 1"
          >+1</button>
          <button
            type="button"
            class="step-btn step-secondary"
            data-action="adjust-resource"
            data-resource="${meta.key}"
            data-field="stock"
            data-delta="5"
            aria-label="Increase ${meta.label} stock by 5"
          >+5</button>
        </div>
      </div>

      <div class="resource-prod-zone">
        <span class="zone-label prod-label">PRODUCTION</span>
        <div class="prod-stepper">
          <button
            type="button"
            class="step-btn step-prod"
            data-action="adjust-resource"
            data-resource="${meta.key}"
            data-field="production"
            data-delta="-1"
            ${values.production <= meta.minProduction ? 'disabled' : ''}
            aria-label="Decrease ${meta.label} production by 1"
          >−</button>

          ${renderEditableNumber({
            value: values.production,
            min: meta.minProduction,
            showPlusSign: true,
            className: `prod-value ${values.production < 0 ? 'negative' : ''}`,
            ariaLabel: `${meta.label} production`,
            editKey: `${meta.key}:production`,
            dataAttrs: prodData,
          })}

          <button
            type="button"
            class="step-btn step-prod"
            data-action="adjust-resource"
            data-resource="${meta.key}"
            data-field="production"
            data-delta="1"
            aria-label="Increase ${meta.label} production by 1"
          >+</button>
        </div>
      </div>
    </section>
  `;
}

function renderOverview() {
  return `
    <section class="overview-grid" aria-label="All players summary">
      ${state.players
        .map((player) => {
          const hex = getColorHex(player.color);
          const mcIncome = player.tr + player.resources.megacredits.production;
          return `
            <article
              class="overview-card"
              style="--player-accent: ${hex}"
              data-action="open-player-board"
              data-player-id="${escapeHtml(player.id)}"
            >
              <header class="overview-card-header">
                <div class="overview-player-id">
                  <span class="player-dot"></span>
                  <div>
                    <h3>${escapeHtml(player.name)}</h3>
                    ${
                      player.corporation
                        ? `<span class="corp-subtitle">${escapeHtml(player.corporation)}</span>`
                        : ''
                    }
                  </div>
                </div>
                <div class="overview-tr-badge">
                  <span>TR</span>
                  <strong>${player.tr}</strong>
                </div>
              </header>

              <div class="overview-res-grid">
                ${RESOURCE_LIST.map((res) => {
                  const vals = player.resources[res.key];
                  return `
                    <div class="overview-res-cell">
                      <span class="overview-res-icon" style="color: ${res.accentHex}">
                        ${resourceIconSvg(res.key, 15)}
                        <span>${res.shortLabel}</span>
                      </span>
                      <div class="overview-res-nums">
                        <strong>${vals.stock}</strong>
                        <span class="overview-prod-pill">${
                          vals.production > 0
                            ? `+${vals.production}`
                            : vals.production
                        }</span>
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>

              <footer class="overview-card-footer">
                <span>Next Gen Income: <strong>${
                  mcIncome >= 0 ? `+${mcIncome}` : mcIncome
                } M€</strong></span>
                <span class="open-board-hint">Open Board →</span>
              </footer>
            </article>
          `;
        })
        .join('')}
    </section>
  `;
}

function renderActiveBoard(activePlayer) {
  const hex = getColorHex(activePlayer.color);
  const mcProd = activePlayer.resources.megacredits.production;
  const mcIncome = activePlayer.tr + mcProd;

  return `
    <div class="player-board" style="--player-accent: ${hex}">
      <section class="player-hero-card">
        <div class="player-hero-info">
          <div class="player-name-row">
            <span class="player-dot large"></span>
            <h2>${escapeHtml(activePlayer.name)}</h2>
            <button
              type="button"
              class="edit-player-btn"
              data-action="open-edit-player"
              title="Edit player details"
              aria-label="Edit player details"
            >
              ${editSvg(15)}
              <span>Edit</span>
            </button>
          </div>
          <p class="player-corp-line">${escapeHtml(
            activePlayer.corporation || 'Independent Corporation'
          )}</p>

          <div class="quick-actions-row">
            <button
              type="button"
              class="quick-action-btn heat-action"
              data-action="convert-heat"
              ${activePlayer.resources.heat.stock < 8 ? 'disabled' : ''}
              title="Spend 8 Heat to raise Temperature (+1 TR)"
            >🔥 8<span class="hide-xs"> Heat</span> → +1 TR</button>

            <button
              type="button"
              class="quick-action-btn plant-action"
              data-action="convert-plants"
              ${activePlayer.resources.plants.stock < 8 ? 'disabled' : ''}
              title="Spend 8 Plants to place a Greenery (+1 TR)"
            >🌿 8<span class="hide-xs"> Plants</span> → <span class="hide-xs">Greenery (</span>+1 TR<span class="hide-xs">)</span></button>
          </div>
        </div>

        <div class="tr-panel" aria-label="Terraforming Rating">
          <div class="tr-label-row">
            ${marsGlobeSvg(18, 'tr-icon')}
            <span>TERRAFORMING RATING</span>
          </div>
          <div class="tr-stepper">
            <button
              type="button"
              class="step-btn step-tr"
              data-action="adjust-tr"
              data-delta="-1"
              ${activePlayer.tr === 0 ? 'disabled' : ''}
              aria-label="Decrease Terraforming Rating by 1"
            >−1</button>

            ${renderEditableNumber({
              value: activePlayer.tr,
              min: 0,
              className: 'tr-value',
              ariaLabel: 'Terraforming Rating',
              editKey: 'tr',
              dataAttrs: 'data-kind="tr" data-min="0"',
            })}

            <button
              type="button"
              class="step-btn step-tr"
              data-action="adjust-tr"
              data-delta="1"
              aria-label="Increase Terraforming Rating by 1"
            >+1</button>
          </div>
          <div class="tr-income-note">
            M€ Income: <strong>${mcIncome} M€</strong>
            (${activePlayer.tr} TR ${
              mcProd >= 0 ? `+ ${mcProd}` : `− ${Math.abs(mcProd)}`
            })
          </div>
        </div>
      </section>

      <section class="resources-grid" aria-label="Player resources">
        ${RESOURCE_LIST.map((meta) =>
          renderResourceCard(meta, activePlayer.resources[meta.key], activePlayer)
        ).join('')}
      </section>
    </div>
  `;
}

function renderPlayerModal(mode) {
  const isAdd = mode === 'add-player';
  const canDelete = !isAdd && state.players.length > 1;

  return `
    <div
      class="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="player-modal-title"
      data-action="close-modal-backdrop"
    >
      <div class="modal-panel">
        <div class="modal-header">
          <h2 id="player-modal-title">${isAdd ? 'Add Player' : 'Edit Player'}</h2>
          <button
            type="button"
            class="icon-close-btn"
            data-action="close-modal"
            aria-label="Close modal"
          >✕</button>
        </div>

        <form id="player-form" class="modal-form">
          <label class="field-group">
            <span>Player Name</span>
            <input
              id="player-name-input"
              name="name"
              type="text"
              value="${escapeHtml(playerDraft.name)}"
              placeholder="e.g. Commander Lex"
              maxlength="28"
            />
          </label>

          <label class="field-group">
            <span>Corporation (optional)</span>
            <input
              name="corporation"
              type="text"
              list="corp-presets"
              value="${escapeHtml(playerDraft.corporation)}"
              placeholder="e.g. Tharsis Republic, Ecoline..."
              maxlength="36"
            />
            <datalist id="corp-presets">
              ${CORP_PRESETS.map((c) => `<option value="${escapeHtml(c)}"></option>`).join('')}
            </datalist>
          </label>

          <div class="field-group">
            <span>Player Color</span>
            <div class="color-picker-row">
              ${PLAYER_COLORS.map(
                (c) => `
                  <button
                    type="button"
                    class="color-swatch ${playerDraft.color === c.id ? 'selected' : ''}"
                    style="--swatch: ${c.hex}"
                    data-action="pick-color"
                    data-color="${c.id}"
                    title="${c.label}"
                    aria-label="${c.label}"
                    aria-pressed="${playerDraft.color === c.id}"
                  ></button>
                `
              ).join('')}
            </div>
          </div>

          ${
            isAdd
              ? `
                <div class="field-row-2">
                  <div class="field-group">
                    <span>Starting TR</span>
                    <div class="preset-input-row">
                      <input
                        id="starting-tr-input"
                        name="startingTr"
                        type="number"
                        min="0"
                        max="99"
                        value="${playerDraft.startingTr}"
                      />
                      <button
                        type="button"
                        class="mini-chip ${playerDraft.startingTr === 20 ? 'active' : ''}"
                        data-action="set-draft-tr"
                        data-value="20"
                      >20</button>
                      <button
                        type="button"
                        class="mini-chip ${playerDraft.startingTr === 14 ? 'active' : ''}"
                        data-action="set-draft-tr"
                        data-value="14"
                        title="Solo Mode starting TR"
                      >14</button>
                    </div>
                  </div>

                  <div class="field-group">
                    <span>Starting Prod</span>
                    <div class="preset-input-row">
                      <button
                        type="button"
                        class="mini-chip wide ${playerDraft.startingProduction === 0 ? 'active' : ''}"
                        data-action="set-draft-prod"
                        data-value="0"
                      >0 (Corp Era)</button>
                      <button
                        type="button"
                        class="mini-chip wide ${playerDraft.startingProduction === 1 ? 'active' : ''}"
                        data-action="set-draft-prod"
                        data-value="1"
                      >1 (Standard)</button>
                    </div>
                  </div>
                </div>
              `
              : ''
          }

          <div class="modal-actions">
            ${
              canDelete
                ? `<button type="button" class="btn-danger" data-action="delete-active-player">Remove Player</button>`
                : ''
            }
            <div class="modal-actions-right">
              <button type="button" class="btn-ghost" data-action="close-modal">Cancel</button>
              <button type="submit" class="btn-primary">${
                isAdd ? 'Add Player' : 'Save Changes'
              }</button>
            </div>
          </div>
        </form>
      </div>
    </div>
  `;
}

function renderGenerationModal() {
  const convert = state.settings.convertEnergyToHeat;
  const previews = state.players.map((p) =>
    previewGenerationForPlayer(p, convert)
  );

  return `
    <div
      class="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gen-modal-title"
      data-action="close-modal-backdrop"
    >
      <div class="modal-panel modal-wide">
        <div class="modal-header">
          <div>
            <h2 id="gen-modal-title">Production Phase — Gen ${state.generation} → ${
              state.generation + 1
            }</h2>
            <p class="modal-subtitle">
              Review resource income and energy conversion before advancing.
            </p>
          </div>
          <button
            type="button"
            class="icon-close-btn"
            data-action="close-modal"
            aria-label="Close modal"
          >✕</button>
        </div>

        <div class="energy-rule-banner">
          <div>
            <strong>Energy → Heat Conversion</strong>
            <p>${
              convert
                ? 'Unused Energy converts 1:1 into Heat before new Energy production is added.'
                : 'Disabled — existing Energy stays in Energy stock.'
            }</p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked="${convert}"
            class="toggle-switch ${convert ? 'on' : 'off'}"
            data-action="toggle-energy"
          >
            <span class="toggle-thumb"></span>
            <span class="toggle-text">${convert ? 'ON' : 'OFF'}</span>
          </button>
        </div>

        <div class="gen-preview-list">
          ${previews
            .map((preview) => {
              const hex = getColorHex(preview.color);
              return `
                <div class="gen-preview-card" style="--player-accent: ${hex}">
                  <div class="gen-preview-header">
                    <span class="player-dot"></span>
                    <strong>${escapeHtml(preview.playerName)}</strong>
                    ${
                      preview.energyConverted > 0
                        ? `<span class="energy-convert-pill">⚡ ${preview.energyConverted} → 🔥 ${preview.energyConverted}</span>`
                        : ''
                    }
                  </div>
                  <div class="gen-preview-grid">
                    ${RESOURCE_LIST.map((res) => {
                      const delta = preview.deltas[res.key];
                      const nextVal = preview.nextStocks[res.key];
                      const cls =
                        delta > 0 ? 'pos' : delta < 0 ? 'neg' : 'zero';
                      return `
                        <div class="gen-preview-cell">
                          <span class="gen-res-label" style="color: ${res.accentHex}">${res.shortLabel}</span>
                          <span class="gen-res-next">${nextVal}</span>
                          <span class="gen-res-delta ${cls}">${
                            delta > 0 ? `+${delta}` : delta
                          }</span>
                        </div>
                      `;
                    }).join('')}
                  </div>
                </div>
              `;
            })
            .join('')}
        </div>

        <div class="modal-actions">
          <div class="modal-actions-right">
            <button type="button" class="btn-ghost" data-action="close-modal">Cancel</button>
            <button type="button" class="btn-primary" data-action="confirm-generation">
              Advance to Generation ${state.generation + 1}
            </button>
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderDrawer() {
  return `
    <div
      class="modal-backdrop drawer-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-title"
      data-action="close-modal-backdrop"
    >
      <aside class="drawer-panel">
        <div class="modal-header">
          <h2 id="drawer-title">Game Log & Options</h2>
          <button
            type="button"
            class="icon-close-btn"
            data-action="close-modal"
            aria-label="Close drawer"
          >✕</button>
        </div>

        <div class="drawer-section">
          <div class="status-row">
            <span class="status-dot ${isOnline ? 'online' : 'offline'}"></span>
            <span>${
              isOnline
                ? 'Online — Saved locally for offline play'
                : 'Offline Mode — All changes saved locally'
            }</span>
          </div>

          ${
            installEvent
              ? `<button type="button" class="btn-primary full-width" data-action="install-pwa">Install Terraforming Mars Board App</button>`
              : ''
          }
        </div>

        <div class="drawer-section">
          <h3>Game Reset</h3>
          <div class="reset-actions">
            <button type="button" class="btn-secondary" data-action="reset-keep-players">
              Reset Boards (Keep Players)
            </button>
            <button type="button" class="btn-danger-outline" data-action="reset-all">
              New Game (Clear All)
            </button>
          </div>
        </div>

        <div class="drawer-section log-section">
          <h3>Recent Activity</h3>
          ${
            state.log.length === 0
              ? '<p class="empty-log">No activity recorded yet.</p>'
              : `<ul class="log-list">
                  ${state.log
                    .map(
                      (entry) => `
                        <li class="log-item log-${escapeHtml(entry.type)}">
                          <span class="log-gen">G${entry.generation}</span>
                          <span class="log-msg">${escapeHtml(entry.message)}</span>
                        </li>
                      `
                    )
                    .join('')}
                </ul>`
          }
        </div>
      </aside>
    </div>
  `;
}

function render() {
  const activePlayer = getActivePlayer();

  let mainHtml = '';
  if (state.players.length === 0) {
    mainHtml = `
      <div class="empty-state">
        ${marsGlobeSvg(48, 'empty-icon')}
        <h2>No Players Yet</h2>
        <p>Add your first corporation to begin terraforming Mars.</p>
        <button type="button" class="btn-primary" data-action="open-add-player">
          Add First Player
        </button>
      </div>
    `;
  } else if (viewMode === 'overview') {
    mainHtml = renderOverview();
  } else if (activePlayer) {
    mainHtml = renderActiveBoard(activePlayer);
  }

  let modalHtml = '';
  if (modal?.type === 'add-player' || modal?.type === 'edit-player') {
    modalHtml = renderPlayerModal(modal.type);
  } else if (modal?.type === 'generation') {
    modalHtml = renderGenerationModal();
  } else if (modal?.type === 'drawer') {
    modalHtml = renderDrawer();
  }

  root.innerHTML = `
    <div class="app-shell view-${viewMode}">
      <header class="top-bar">
        <div class="brand-group">
          <span class="brand-emblem">${marsGlobeSvg(24)}</span>
          <div class="brand-text">
            <h1>Terraforming Mars</h1>
            <span class="gen-pill">GEN ${state.generation}</span>
          </div>
        </div>

        <div class="top-controls">
          <button
            type="button"
            class="btn-advance-gen"
            data-action="open-gen-modal"
            ${state.players.length === 0 ? 'disabled' : ''}
          >
            <span>Next Gen</span>
            <span class="next-gen-num">→ ${state.generation + 1}</span>
          </button>

          <button
            type="button"
            class="icon-btn"
            data-action="undo"
            ${state.history.length === 0 ? 'disabled' : ''}
            title="Undo last action (Ctrl+Z)"
            aria-label="Undo last action"
          >${undoSvg(18)}</button>

          <button
            type="button"
            class="icon-btn"
            data-action="open-drawer"
            title="Game log & options"
            aria-label="Open game log and options"
          >
            ${historySvg(18)}
            ${!isOnline ? '<span class="offline-dot"></span>' : ''}
          </button>
        </div>
      </header>

      <nav class="player-strip" aria-label="Players">
        <div class="player-tabs-scroll">
          ${state.players
            .map((player) => {
              const hex = getColorHex(player.color);
              const isSelected =
                viewMode === 'board' && activePlayer?.id === player.id;
              return `
                <button
                  type="button"
                  class="player-tab ${isSelected ? 'active' : ''}"
                  style="--player-accent: ${hex}"
                  data-action="select-player"
                  data-player-id="${escapeHtml(player.id)}"
                >
                  <span class="player-dot"></span>
                  <span class="player-tab-name">${escapeHtml(player.name)}</span>
                  <span class="player-tab-tr">TR ${player.tr}</span>
                </button>
              `;
            })
            .join('')}

          ${
            state.players.length > 1
              ? `<button
                  type="button"
                  class="player-tab overview-tab ${viewMode === 'overview' ? 'active' : ''}"
                  data-action="show-overview"
                >All Players</button>`
              : ''
          }

          <button
            type="button"
            class="add-player-tab"
            data-action="open-add-player"
          >
            ${plusSvg(16)}
            <span>Add Player</span>
          </button>
        </div>
      </nav>

      <main class="main-content">${mainHtml}</main>
      ${modalHtml}
    </div>
  `;

  if (editingField) {
    const input = document.getElementById('inline-number-input');
    if (input) {
      input.focus();
      input.select();
    }
  }
}

function commitInlineEdit(inputEl) {
  if (!editingField) return;
  const active = getActivePlayer();
  const parsed = parseInt(inputEl.value, 10);
  const kind = inputEl.dataset.kind;
  const resource = inputEl.dataset.resource;
  const field = inputEl.dataset.field;
  editingField = null;

  if (active && !Number.isNaN(parsed)) {
    if (kind === 'tr') {
      dispatch({ type: 'SET_TR', payload: { playerId: active.id, value: parsed } });
      return;
    }
    if (kind === 'resource' && resource && field) {
      dispatch({
        type: 'SET_RESOURCE',
        payload: { playerId: active.id, resource, field, value: parsed },
      });
      return;
    }
  }
  render();
}

function syncPlayerDraftFromForm() {
  const form = document.getElementById('player-form');
  if (!form) return;
  const nameInput = form.querySelector('input[name="name"]');
  const corpInput = form.querySelector('input[name="corporation"]');
  const trInput = form.querySelector('input[name="startingTr"]');
  if (nameInput) playerDraft.name = nameInput.value;
  if (corpInput) playerDraft.corporation = corpInput.value;
  if (trInput) {
    playerDraft.startingTr = Math.max(0, parseInt(trInput.value, 10) || 0);
  }
}

// ─── Event Delegation ────────────────────────────────────────────

root.addEventListener('click', async (e) => {
  const target = e.target.closest('[data-action]');
  if (!target) return;

  const action = target.dataset.action;

  // Only close backdrop if the user clicked the backdrop itself
  if (action === 'close-modal-backdrop') {
    if (e.target === target) {
      modal = null;
      render();
    }
    return;
  }

  const active = getActivePlayer();

  switch (action) {
    case 'toggle-energy':
      dispatch({ type: 'TOGGLE_ENERGY_CONVERSION' });
      break;

    case 'open-gen-modal':
      modal = { type: 'generation' };
      render();
      break;

    case 'confirm-generation':
      dispatch({ type: 'ADVANCE_GENERATION' });
      modal = null;
      render();
      break;

    case 'undo':
      dispatch({ type: 'UNDO' });
      break;

    case 'open-drawer':
      modal = { type: 'drawer' };
      render();
      break;

    case 'close-modal':
      modal = null;
      render();
      break;

    case 'select-player':
    case 'open-player-board': {
      const playerId = target.dataset.playerId;
      if (playerId) {
        viewMode = 'board';
        editingField = null;
        dispatch({ type: 'SELECT_PLAYER', payload: { playerId } });
      }
      break;
    }

    case 'show-overview':
      viewMode = 'overview';
      editingField = null;
      render();
      break;

    case 'open-add-player':
      openAddPlayerModal();
      break;

    case 'open-edit-player':
      openEditPlayerModal();
      break;

    case 'pick-color':
      syncPlayerDraftFromForm();
      playerDraft.color = target.dataset.color || 'red';
      render();
      break;

    case 'set-draft-tr':
      syncPlayerDraftFromForm();
      playerDraft.startingTr = parseInt(target.dataset.value, 10) || 20;
      render();
      break;

    case 'set-draft-prod':
      syncPlayerDraftFromForm();
      playerDraft.startingProduction = parseInt(target.dataset.value, 10) || 0;
      render();
      break;

    case 'delete-active-player':
      if (active) {
        modal = null;
        dispatch({ type: 'REMOVE_PLAYER', payload: { playerId: active.id } });
      }
      break;

    case 'adjust-resource':
      if (active) {
        dispatch({
          type: 'ADJUST_RESOURCE',
          payload: {
            playerId: active.id,
            resource: target.dataset.resource,
            field: target.dataset.field,
            delta: parseInt(target.dataset.delta, 10),
          },
        });
      }
      break;

    case 'adjust-tr':
      if (active) {
        dispatch({
          type: 'ADJUST_TR',
          payload: {
            playerId: active.id,
            delta: parseInt(target.dataset.delta, 10),
          },
        });
      }
      break;

    case 'convert-heat':
      if (active) {
        dispatch({
          type: 'CONVERT_HEAT_TO_TR',
          payload: { playerId: active.id },
        });
      }
      break;

    case 'convert-plants':
      if (active) {
        dispatch({
          type: 'CONVERT_PLANTS_TO_GREENERY',
          payload: { playerId: active.id },
        });
      }
      break;

    case 'start-inline-edit':
      editingField = { key: target.dataset.editKey };
      render();
      break;

    case 'reset-keep-players':
      modal = null;
      dispatch({ type: 'RESET_GAME', payload: { keepPlayers: true } });
      break;

    case 'reset-all':
      modal = null;
      viewMode = 'board';
      dispatch({ type: 'RESET_GAME', payload: { keepPlayers: false } });
      break;

    case 'install-pwa':
      if (installEvent) {
        await installEvent.prompt();
        const { outcome } = await installEvent.userChoice;
        if (outcome === 'accepted') {
          installEvent = null;
          render();
        }
      }
      break;
  }
});

root.addEventListener('submit', (e) => {
  if (e.target.id !== 'player-form') return;
  e.preventDefault();
  syncPlayerDraftFromForm();

  const name = playerDraft.name.trim() || 'New Player';
  const corporation = playerDraft.corporation.trim();
  const color = playerDraft.color;

  if (modal?.type === 'add-player') {
    viewMode = 'board';
    modal = null;
    dispatch({
      type: 'ADD_PLAYER',
      payload: {
        name,
        corporation,
        color,
        startingTr: playerDraft.startingTr,
        startingProduction: playerDraft.startingProduction,
      },
    });
  } else if (modal?.type === 'edit-player') {
    const active = getActivePlayer();
    modal = null;
    if (active) {
      dispatch({
        type: 'UPDATE_PLAYER',
        payload: {
          playerId: active.id,
          name,
          corporation,
          color,
        },
      });
    }
  }
});

root.addEventListener('focusout', (e) => {
  if (e.target.id === 'inline-number-input') {
    commitInlineEdit(e.target);
  }
});

root.addEventListener('keydown', (e) => {
  if (e.target.id === 'inline-number-input') {
    if (e.key === 'Enter') {
      e.preventDefault();
      commitInlineEdit(e.target);
    } else if (e.key === 'Escape') {
      editingField = null;
      render();
    }
  }
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && modal) {
    modal = null;
    render();
    return;
  }

  const tag = e.target?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA') return;

  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
    if (state.history.length > 0) {
      e.preventDefault();
      dispatch({ type: 'UNDO' });
    }
  }
});

window.addEventListener('online', () => {
  isOnline = true;
  render();
});

window.addEventListener('offline', () => {
  isOnline = false;
  render();
});

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  installEvent = e;
  render();
});

// Register Service Worker (relative path for GitHub Pages subpath compatibility)
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      // Service worker registration failed (e.g. file:// protocol)
    });
  });
}

render();
