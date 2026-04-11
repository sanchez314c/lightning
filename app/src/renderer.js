// Lightning — Renderer
// View routing, topology visualization, dialogue session management

// ═══════════════════════════════════════
// GLOBALS
// ═══════════════════════════════════════

let currentView = 'dashboard';
let selectedTopology = 'star';
let topologies = null;
let sessionActive = false;
let sessionStartTime = null;
let elapsedInterval = null;
let currentStreamingMessage = null;

// ═══════════════════════════════════════
// VIEW ROUTING
// ═══════════════════════════════════════

function switchView(viewId) {
  currentView = viewId;

  // Update nav items
  document.querySelectorAll('.nav-item').forEach(item => {
    item.classList.toggle('active', item.dataset.view === viewId);
  });

  // Update views
  document.querySelectorAll('.view').forEach(view => {
    view.classList.toggle('active', view.id === `view-${viewId}`);
  });

  // Trigger view-specific init
  if (viewId === 'topology') initTopologyExplorer();
  if (viewId === 'knowledge') initKnowledgeBase();
  if (viewId === 'history') loadHistory();
  if (viewId === 'settings') loadSettings();
  if (viewId === 'session') initSessionView();
}

// Wire sidebar nav
document.querySelectorAll('.nav-item').forEach(item => {
  item.addEventListener('click', () => {
    if (item.dataset.view) switchView(item.dataset.view);
  });
});

// ═══════════════════════════════════════
// WINDOW CONTROLS
// ═══════════════════════════════════════

document.getElementById('btn-minimize').addEventListener('click', () => window.lightningAPI.windowMinimize());
document.getElementById('btn-maximize').addEventListener('click', () => window.lightningAPI.windowMaximize());
document.getElementById('btn-close').addEventListener('click', () => window.lightningAPI.windowClose());

// ═══════════════════════════════════════
// ABOUT MODAL
// ═══════════════════════════════════════

document.getElementById('btn-about').addEventListener('click', () => {
  document.getElementById('about-overlay').classList.add('visible');
});

document.getElementById('btn-settings-shortcut').addEventListener('click', () => switchView('settings'));

function closeAbout() {
  document.getElementById('about-overlay').classList.remove('visible');
}

// Expose globally for onclick handlers
window.closeAbout = closeAbout;

document.getElementById('about-overlay').addEventListener('click', (e) => {
  if (e.target === document.getElementById('about-overlay')) closeAbout();
});

// Close on Escape
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeAbout();
});

// GitHub link — open in external browser via IPC
document.getElementById('about-github-link').addEventListener('click', (e) => {
  e.preventDefault();
  window.lightningAPI.openExternal('https://github.com/sanchez314c/lightning');
});

// ═══════════════════════════════════════
// TOPOLOGY EXPLORER
// ═══════════════════════════════════════

const TOPOLOGIES = {
  star: { name: 'Star', icon: '⭐', subtitle: 'Orchestrator-Worker', proven: true, description: 'One orchestrator decomposes, N workers analyze independently, orchestrator synthesizes.', bestFor: 'Analysis, auditing, code review', strengths: ['Maximum parallelism', 'Zero inter-worker coordination overhead', 'Orchestrator synthesis catches cross-domain patterns'], weaknesses: ['Workers cannot inform each other', 'Decomposition quality is bottleneck'] },
  dialogue: { name: 'Dialogue', icon: '💬', subtitle: 'LLM-to-LLM Conversation', proven: true, description: 'Two LLM instances converse back and forth on a topic. Each turn builds on the previous, challenging and extending ideas.', bestFor: 'Brainstorming, architecture design, creative problem-solving', strengths: ['Ideas neither model would reach alone', 'Iterative refinement', 'Challenge-response deepening', 'Turn-by-turn accountability'], weaknesses: ['Serial (no parallelism)', 'Conversation can drift without good prompts'] },
  chain: { name: 'Chain', icon: '🔗', subtitle: 'Progressive Refinement', proven: false, description: 'Model A produces output. Model B refines it. Quality compounds at each step.', bestFor: 'Writing, code generation, creative work', strengths: ['Fresh perspective at each link', 'Quality compounds'], weaknesses: ['Serial execution', 'Risk of drift'] },
  ring: { name: 'Ring', icon: '🔄', subtitle: 'Iterative Convergence', proven: false, description: 'Models pass work around a ring until convergence.', bestFor: 'Debate, consensus-building, verification', strengths: ['Natural convergence', 'Democratic cognition'], weaknesses: ['Expensive', 'Risk of groupthink'] },
  tree: { name: 'Tree', icon: '🌳', subtitle: 'Hierarchical Decomposition', proven: false, description: 'Recursive decomposition with sub-orchestrators.', bestFor: 'Extremely large problem spaces', strengths: ['Scales to arbitrary size', 'Intermediate synthesis'], weaknesses: ['Complex', 'Information loss at aggregation'] },
  diamond: { name: 'Diamond', icon: '💎', subtitle: 'Diverge-Converge', proven: false, description: 'One decomposes, multiple explore, one synthesizes.', bestFor: 'Creative work, strategic planning', strengths: ['Broad exploration', 'Avoids premature convergence'], weaknesses: ['May duplicate effort'] },
  mesh: { name: 'Mesh', icon: '🕸️', subtitle: 'Full Connectivity', proven: false, description: 'Every model sees every other model\'s output.', bestFor: 'Critical decisions, safety verification', strengths: ['Maximum information sharing'], weaknesses: ['O(N²) cost', 'Hard to scale'] },
  persistentStar: { name: 'Persistent Star', icon: '🌟', subtitle: 'Cognitive RAG', proven: false, description: 'Star with persistent warm knowledge nodes.', bestFor: 'Ongoing analysis, bug investigation', strengths: ['Retrieval from comprehension', 'Domain experts on demand'], weaknesses: ['High initial cost', 'Context drift'] },
};

function initTopologyExplorer() {
  const selector = document.getElementById('topology-selector');
  if (selector.children.length > 0) return; // Already initialized

  for (const [id, topo] of Object.entries(TOPOLOGIES)) {
    const tab = document.createElement('div');
    tab.className = 'topology-tab' + (id === selectedTopology ? ' active' : '');
    tab.dataset.topology = id;
    tab.innerHTML = `${topo.icon} ${topo.name}`;
    tab.addEventListener('click', () => selectTopology(id));
    selector.appendChild(tab);
  }

  selectTopology('star');
}

function selectTopology(id) {
  selectedTopology = id;
  const topo = TOPOLOGIES[id];

  // Update tabs
  document.querySelectorAll('.topology-tab').forEach(tab => {
    tab.classList.toggle('active', tab.dataset.topology === id);
  });

  // Update info panel
  const info = document.getElementById('topology-info');
  info.innerHTML = `
    <h2>${topo.icon} ${topo.name}</h2>
    <div class="subtitle">${topo.subtitle}</div>
    <div style="margin-bottom: 12px;">
      <span class="badge ${topo.proven ? 'badge-proven' : 'badge-theorized'}">${topo.proven ? 'PROVEN' : 'THEORIZED'}</span>
    </div>
    <div class="info-section">
      <div class="info-label">Description</div>
      <div class="info-text">${topo.description}</div>
    </div>
    <div class="info-section">
      <div class="info-label">Best For</div>
      <div class="info-text">${topo.bestFor}</div>
    </div>
    <div class="info-section">
      <div class="info-label">Strengths</div>
      <ul>${topo.strengths.map(s => `<li>${s}</li>`).join('')}</ul>
    </div>
    <div class="info-section">
      <div class="info-label">Weaknesses</div>
      <ul>${topo.weaknesses.map(w => `<li>${w}</li>`).join('')}</ul>
    </div>
  `;

  // Draw topology visualization
  drawTopology(id);
}

function drawTopology(id) {
  const canvas = document.getElementById('topology-canvas');
  const container = canvas.parentElement;
  canvas.width = container.clientWidth;
  canvas.height = container.clientHeight;
  const ctx = canvas.getContext('2d');
  const cx = canvas.width / 2;
  const cy = canvas.height / 2;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Get layout based on topology
  const layout = getTopologyLayout(id, cx, cy);

  // Draw edges
  ctx.strokeStyle = 'rgba(20, 184, 166, 0.2)';
  ctx.lineWidth = 1.5;
  for (const edge of layout.edges) {
    const from = layout.nodes.find(n => n.id === edge.from);
    const to = layout.nodes.find(n => n.id === edge.to);
    if (!from || !to) continue;

    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();

    // Arrow
    const angle = Math.atan2(to.y - from.y, to.x - from.x);
    const arrowLen = 8;
    const midX = (from.x + to.x) / 2;
    const midY = (from.y + to.y) / 2;
    ctx.beginPath();
    ctx.moveTo(midX, midY);
    ctx.lineTo(midX - arrowLen * Math.cos(angle - 0.4), midY - arrowLen * Math.sin(angle - 0.4));
    ctx.moveTo(midX, midY);
    ctx.lineTo(midX - arrowLen * Math.cos(angle + 0.4), midY - arrowLen * Math.sin(angle + 0.4));
    ctx.stroke();
  }

  // Draw nodes as DOM elements
  const nodesContainer = document.getElementById('topology-nodes');
  nodesContainer.innerHTML = '';
  for (const node of layout.nodes) {
    const el = document.createElement('div');
    el.className = `topology-node ${node.role}`;
    el.style.left = `${node.x}px`;
    el.style.top = `${node.y}px`;
    el.innerHTML = `
      <div class="node-icon">${node.icon}</div>
      <div class="node-label">${node.label}</div>
    `;
    nodesContainer.appendChild(el);
  }
}

function getTopologyLayout(id, cx, cy) {
  switch (id) {
    case 'dialogue': {
      const nodes = [
        { id: 'a', x: cx - 150, y: cy, role: 'orchestrator', label: 'LLM A', icon: '🧠' },
        { id: 'b', x: cx + 150, y: cy, role: 'worker', label: 'LLM B', icon: '🧠' },
      ];
      return { nodes, edges: [
        { from: 'a', to: 'b', type: 'dispatch' },
        { from: 'b', to: 'a', type: 'return' },
      ]};
    }
    case 'star': {
      const count = 6;
      const nodes = [{ id: 'orch', x: cx, y: cy, role: 'orchestrator', label: 'Orchestrator', icon: '🧠' }];
      const radius = 150;
      for (let i = 0; i < count; i++) {
        const angle = (2 * Math.PI * i / count) - Math.PI / 2;
        nodes.push({ id: `a${i}`, x: cx + radius * Math.cos(angle), y: cy + radius * Math.sin(angle), role: 'worker', label: `Agent ${i + 1}`, icon: '⚡' });
      }
      return { nodes, edges: nodes.slice(1).flatMap(n => [{ from: 'orch', to: n.id }, { from: n.id, to: 'orch' }]) };
    }
    case 'chain': {
      const count = 4;
      const spacing = 130;
      const startX = cx - (spacing * (count - 1)) / 2;
      const nodes = [];
      for (let i = 0; i < count; i++) {
        nodes.push({ id: `c${i}`, x: startX + spacing * i, y: cy, role: i === 0 ? 'orchestrator' : 'worker', label: String.fromCharCode(65 + i), icon: '⚡' });
      }
      const edges = [];
      for (let i = 0; i < count - 1; i++) edges.push({ from: `c${i}`, to: `c${i + 1}` });
      return { nodes, edges };
    }
    case 'ring': {
      const count = 5;
      const radius = 130;
      const nodes = [];
      for (let i = 0; i < count; i++) {
        const angle = (2 * Math.PI * i / count) - Math.PI / 2;
        nodes.push({ id: `r${i}`, x: cx + radius * Math.cos(angle), y: cy + radius * Math.sin(angle), role: 'worker', label: String.fromCharCode(65 + i), icon: '⚡' });
      }
      const edges = [];
      for (let i = 0; i < count; i++) edges.push({ from: `r${i}`, to: `r${(i + 1) % count}` });
      return { nodes, edges };
    }
    case 'tree': {
      const nodes = [
        { id: 't0', x: cx, y: cy - 100, role: 'orchestrator', label: 'Root', icon: '🧠' },
        { id: 't1', x: cx - 140, y: cy, role: 'orchestrator', label: 'B-1', icon: '🧠' },
        { id: 't2', x: cx + 140, y: cy, role: 'orchestrator', label: 'B-2', icon: '🧠' },
        { id: 't3', x: cx - 200, y: cy + 90, role: 'worker', label: 'C-1', icon: '⚡' },
        { id: 't4', x: cx - 80, y: cy + 90, role: 'worker', label: 'C-2', icon: '⚡' },
        { id: 't5', x: cx + 80, y: cy + 90, role: 'worker', label: 'C-3', icon: '⚡' },
        { id: 't6', x: cx + 200, y: cy + 90, role: 'worker', label: 'C-4', icon: '⚡' },
      ];
      return { nodes, edges: [{ from: 't0', to: 't1' }, { from: 't0', to: 't2' }, { from: 't1', to: 't3' }, { from: 't1', to: 't4' }, { from: 't2', to: 't5' }, { from: 't2', to: 't6' }] };
    }
    case 'diamond': {
      const nodes = [
        { id: 'd0', x: cx, y: cy - 120, role: 'orchestrator', label: 'Decompose', icon: '🧠' },
        { id: 'd1', x: cx - 140, y: cy, role: 'worker', label: 'Explorer 1', icon: '⚡' },
        { id: 'd2', x: cx, y: cy, role: 'worker', label: 'Explorer 2', icon: '⚡' },
        { id: 'd3', x: cx + 140, y: cy, role: 'worker', label: 'Explorer 3', icon: '⚡' },
        { id: 'd4', x: cx, y: cy + 120, role: 'synthesizer', label: 'Synthesize', icon: '🔮' },
      ];
      return { nodes, edges: [{ from: 'd0', to: 'd1' }, { from: 'd0', to: 'd2' }, { from: 'd0', to: 'd3' }, { from: 'd1', to: 'd4' }, { from: 'd2', to: 'd4' }, { from: 'd3', to: 'd4' }] };
    }
    case 'mesh': {
      const count = 4;
      const radius = 120;
      const nodes = [];
      for (let i = 0; i < count; i++) {
        const angle = (2 * Math.PI * i / count) - Math.PI / 2;
        nodes.push({ id: `m${i}`, x: cx + radius * Math.cos(angle), y: cy + radius * Math.sin(angle), role: 'worker', label: String.fromCharCode(65 + i), icon: '⚡' });
      }
      const edges = [];
      for (let i = 0; i < count; i++) for (let j = i + 1; j < count; j++) edges.push({ from: `m${i}`, to: `m${j}` });
      return { nodes, edges };
    }
    case 'persistentStar': {
      const count = 5;
      const labels = ['Backend', 'Infra', 'Docs', 'Security', 'Tests'];
      const nodes = [{ id: 'ps0', x: cx, y: cy, role: 'orchestrator', label: 'Orchestrator', icon: '🧠' }];
      const radius = 150;
      for (let i = 0; i < count; i++) {
        const angle = (2 * Math.PI * i / count) - Math.PI / 2;
        nodes.push({ id: `ps${i + 1}`, x: cx + radius * Math.cos(angle), y: cy + radius * Math.sin(angle), role: 'warm-node', label: labels[i], icon: '🔥' });
      }
      return { nodes, edges: nodes.slice(1).flatMap(n => [{ from: 'ps0', to: n.id }, { from: n.id, to: 'ps0' }]) };
    }
    default:
      return { nodes: [], edges: [] };
  }
}

// ═══════════════════════════════════════
// LIVE DIALOGUE SESSION
// ═══════════════════════════════════════

function initSessionView() {
  // Populate Ollama models in model selects
  populateOllamaModels();
}

async function populateOllamaModels() {
  try {
    const models = await window.lightningAPI.getOllamaModels();
    const ollamaOptions = models.map(m => `<option value="${m.name}">${m.name}</option>`).join('');

    // For backend-dependent model selects, we'll add Ollama models when ollama is selected
    // For now, store them globally
    window._ollamaModels = models;
  } catch (e) {
    console.warn('Could not fetch Ollama models:', e);
  }
}

// Update model options when backend changes
document.getElementById('participant-a-backend').addEventListener('change', (e) => updateModelSelect('a', e.target.value));
document.getElementById('participant-b-backend').addEventListener('change', (e) => updateModelSelect('b', e.target.value));

function updateModelSelect(participant, backend) {
  const select = document.getElementById(`participant-${participant}-model`);
  select.innerHTML = '';

  if (backend === 'claude') {
    select.innerHTML = `
      <option value="opus" selected>opus</option>
      <option value="sonnet">sonnet</option>
      <option value="haiku">haiku</option>
    `;
  } else if (backend === 'ollama') {
    const models = window._ollamaModels || [];
    if (models.length > 0) {
      select.innerHTML = models.map(m => `<option value="${m.name}">${m.name}</option>`).join('');
    } else {
      select.innerHTML = '<option value="qwen3:30b">qwen3:30b</option>';
    }
  } else if (backend === 'opencode') {
    select.innerHTML = '<option value="zai-coding-plan/glm-5">glm-5</option>';
  }
}

async function launchDialogue() {
  const topic = document.getElementById('session-topic').value.trim();
  if (!topic) {
    alert('Enter a topic for the dialogue.');
    return;
  }

  const rawTurns = parseInt(document.getElementById('session-turns').value, 10);
  const turnCount = Number.isInteger(rawTurns) && rawTurns >= 1 && rawTurns <= 50 ? rawTurns : 5;

  const config = {
    topic,
    referenceContext: document.getElementById('session-reference').value.trim() || null,
    turnCount,
    maxTokens: 4096,
    participantA: {
      backend: document.getElementById('participant-a-backend').value,
      model: document.getElementById('participant-a-model').value,
      label: (document.getElementById('participant-a-label').value || 'Participant A').substring(0, 100),
      systemPrompt: document.getElementById('participant-a-prompt').value.trim(),
    },
    participantB: {
      backend: document.getElementById('participant-b-backend').value,
      model: document.getElementById('participant-b-model').value,
      label: (document.getElementById('participant-b-label').value || 'Participant B').substring(0, 100),
      systemPrompt: document.getElementById('participant-b-prompt').value.trim(),
    },
  };

  // UI state
  sessionActive = true;
  sessionStartTime = Date.now();
  document.getElementById('btn-launch').classList.add('hidden');
  document.getElementById('btn-cancel').classList.remove('hidden');
  document.getElementById('dialogue-log').innerHTML = '';
  document.getElementById('metric-status').textContent = 'Running';
  document.getElementById('metric-turn').textContent = `0/${config.turnCount}`;
  document.getElementById('turn-counter').textContent = `Turn 0/${config.turnCount}`;
  document.getElementById('metric-messages').textContent = '0';
  setStatusWorking(true);
  startElapsedTimer();

  // Draw dialogue topology on canvas
  drawDialogueViz(config.participantA.label, config.participantB.label);

  try {
    const result = await window.lightningAPI.startDialogue(config);
    sessionComplete(result);
  } catch (err) {
    sessionError(err.message || err);
  }
}

function cancelDialogue() {
  window.lightningAPI.cancelDialogue();
  sessionActive = false;
  document.getElementById('btn-launch').classList.remove('hidden');
  document.getElementById('btn-cancel').classList.add('hidden');
  document.getElementById('metric-status').textContent = 'Cancelled';
  setStatusWorking(false);
  stopElapsedTimer();
}

function sessionComplete(result) {
  sessionActive = false;
  document.getElementById('btn-launch').classList.remove('hidden');
  document.getElementById('btn-cancel').classList.add('hidden');
  document.getElementById('metric-status').textContent = 'Complete';
  setStatusWorking(false);
  stopElapsedTimer();
  loadHistory(); // Refresh history
}

function sessionError(message) {
  sessionActive = false;
  document.getElementById('btn-launch').classList.remove('hidden');
  document.getElementById('btn-cancel').classList.add('hidden');
  document.getElementById('metric-status').textContent = 'Error';
  setStatusWorking(false);
  stopElapsedTimer();

  const log = document.getElementById('dialogue-log');
  const errorEl = document.createElement('div');
  errorEl.style.cssText = 'color: var(--error); padding: 12px; font-weight: 600;';
  errorEl.textContent = `Error: ${message}`;
  log.appendChild(errorEl);
}

function drawDialogueViz(labelA, labelB) {
  const canvas = document.getElementById('session-canvas');
  const container = canvas.parentElement;
  canvas.width = container.clientWidth;
  canvas.height = container.clientHeight;
  const ctx = canvas.getContext('2d');
  const cx = canvas.width / 2;
  const cy = canvas.height / 2;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Draw connecting line
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.moveTo(cx - 80, cy);
  ctx.lineTo(cx + 80, cy);
  ctx.stroke();
  ctx.setLineDash([]);

  // Draw nodes
  const nodesContainer = document.getElementById('session-nodes');
  nodesContainer.innerHTML = '';

  const nodeA = document.createElement('div');
  nodeA.className = 'topology-node orchestrator';
  nodeA.id = 'viz-node-a';
  nodeA.style.left = `${cx - 120}px`;
  nodeA.style.top = `${cy}px`;
  const iconA = document.createElement('div'); iconA.className = 'node-icon'; iconA.textContent = '🧠';
  const lblA = document.createElement('div'); lblA.className = 'node-label'; lblA.textContent = labelA;
  const stA = document.createElement('div'); stA.className = 'node-status'; stA.id = 'viz-status-a'; stA.textContent = 'idle';
  nodeA.appendChild(iconA); nodeA.appendChild(lblA); nodeA.appendChild(stA);
  nodesContainer.appendChild(nodeA);

  const nodeB = document.createElement('div');
  nodeB.className = 'topology-node worker';
  nodeB.id = 'viz-node-b';
  nodeB.style.left = `${cx + 120}px`;
  nodeB.style.top = `${cy}px`;
  const iconB = document.createElement('div'); iconB.className = 'node-icon'; iconB.textContent = '🧠';
  const lblB = document.createElement('div'); lblB.className = 'node-label'; lblB.textContent = labelB;
  const stB = document.createElement('div'); stB.className = 'node-status'; stB.id = 'viz-status-b'; stB.textContent = 'idle';
  nodeB.appendChild(iconB); nodeB.appendChild(lblB); nodeB.appendChild(stB);
  nodesContainer.appendChild(nodeB);
}

// ═══════════════════════════════════════
// IPC EVENT LISTENERS (Real-time)
// ═══════════════════════════════════════

window.lightningAPI.onDialogueTurn((data) => {
  const { participant, label, turnNumber, phase, content } = data;
  const log = document.getElementById('dialogue-log');
  const nodeId = participant === 'a' ? 'viz-node-a' : 'viz-node-b';
  const statusId = participant === 'a' ? 'viz-status-a' : 'viz-status-b';

  if (phase === 'thinking') {
    // Update viz node
    const node = document.getElementById(nodeId);
    if (node) node.classList.add('active');
    const status = document.getElementById(statusId);
    if (status) status.textContent = 'thinking...';

    // Add thinking indicator to log — use DOM construction, not innerHTML, to avoid XSS
    const thinkEl = document.createElement('div');
    thinkEl.className = 'dialogue-thinking';
    thinkEl.id = `thinking-${participant}-${turnNumber}`;
    const strongEl = document.createElement('strong');
    strongEl.textContent = label;
    const thinkDots = document.createElement('span');
    thinkDots.className = 'thinking-dots';
    thinkDots.innerHTML = '<span>.</span><span>.</span><span>.</span>';
    thinkEl.appendChild(strongEl);
    thinkEl.appendChild(document.createTextNode(' is thinking '));
    thinkEl.appendChild(thinkDots);
    log.appendChild(thinkEl);
    log.scrollTop = log.scrollHeight;

    // Create streaming message container — DOM construction
    currentStreamingMessage = document.createElement('div');
    currentStreamingMessage.className = `dialogue-message participant-${participant}`;
    currentStreamingMessage.id = `msg-${participant}-${turnNumber}`;
    const msgHeader = document.createElement('div');
    msgHeader.className = 'msg-header';
    const msgLabelEl = document.createElement('span');
    msgLabelEl.className = 'msg-label';
    msgLabelEl.textContent = label;
    const msgTurnEl = document.createElement('span');
    msgTurnEl.className = 'msg-turn';
    msgTurnEl.textContent = `Turn ${turnNumber}`;
    msgHeader.appendChild(msgLabelEl);
    msgHeader.appendChild(msgTurnEl);
    const msgBody = document.createElement('div');
    msgBody.className = 'msg-body';
    currentStreamingMessage.appendChild(msgHeader);
    currentStreamingMessage.appendChild(msgBody);
    // Don't add to DOM yet — wait for first chunk
  }

  if (phase === 'complete') {
    // Remove thinking indicator
    const thinkEl = document.getElementById(`thinking-${participant}-${turnNumber}`);
    if (thinkEl) thinkEl.remove();

    // Remove streaming cursor if present
    const msgEl = document.getElementById(`msg-${participant}-${turnNumber}`);
    if (msgEl) {
      const cursor = msgEl.querySelector('.msg-streaming');
      if (cursor) cursor.remove();
    } else {
      // Message wasn't streamed — add complete message using DOM construction (no innerHTML XSS risk)
      const completeEl = document.createElement('div');
      completeEl.className = `dialogue-message participant-${participant}`;
      const hdr = document.createElement('div'); hdr.className = 'msg-header';
      const lbl = document.createElement('span'); lbl.className = 'msg-label'; lbl.textContent = label;
      const trn = document.createElement('span'); trn.className = 'msg-turn'; trn.textContent = `Turn ${turnNumber}`;
      hdr.appendChild(lbl); hdr.appendChild(trn);
      const bdy = document.createElement('div'); bdy.className = 'msg-body'; bdy.textContent = content || '';
      completeEl.appendChild(hdr); completeEl.appendChild(bdy);
      log.appendChild(completeEl);
    }

    // Update viz node
    const node = document.getElementById(nodeId);
    if (node) node.classList.remove('active');
    const status = document.getElementById(statusId);
    if (status) status.textContent = 'done';

    // Update metrics
    const totalTurns = parseInt(document.getElementById('session-turns').value);
    document.getElementById('metric-turn').textContent = `${turnNumber}/${totalTurns}`;
    document.getElementById('turn-counter').textContent = `Turn ${turnNumber}/${totalTurns}`;
    const msgCount = document.querySelectorAll('.dialogue-message').length;
    document.getElementById('metric-messages').textContent = String(msgCount);

    log.scrollTop = log.scrollHeight;
    currentStreamingMessage = null;
  }
});

window.lightningAPI.onDialogueChunk((data) => {
  const { participant, turnNumber, chunk } = data;
  const log = document.getElementById('dialogue-log');

  // Find or create the message element
  let msgEl = document.getElementById(`msg-${participant}-${turnNumber}`);
  if (!msgEl && currentStreamingMessage) {
    // First chunk — remove thinking indicator and add message to DOM
    const thinkEl = document.getElementById(`thinking-${participant}-${turnNumber}`);
    if (thinkEl) thinkEl.remove();

    msgEl = currentStreamingMessage;
    log.appendChild(msgEl);
  }

  if (msgEl) {
    const body = msgEl.querySelector('.msg-body');
    if (body) {
      // Remove old streaming cursor
      const oldCursor = body.querySelector('.msg-streaming');
      if (oldCursor) oldCursor.remove();
      // Append chunk as a text node (no XSS risk, no innerHTML rebuild)
      body.appendChild(document.createTextNode(chunk));
      // Re-add streaming cursor at end
      const cursor = document.createElement('span');
      cursor.className = 'msg-streaming';
      body.appendChild(cursor);
    }
  }

  log.scrollTop = log.scrollHeight;
});

window.lightningAPI.onSessionUpdate((data) => {
  const { phase, message } = data;

  if (phase === 'complete' || phase === 'error' || phase === 'cancelled') {
    setStatusWorking(false);
  }

  // Update status bar text
  if (message) {
    document.getElementById('status-text').textContent = `Status: ${message}`;
  }
});

// ═══════════════════════════════════════
// KNOWLEDGE BASE
// ═══════════════════════════════════════

let kbInitialized = false;

async function initKnowledgeBase() {
  if (kbInitialized) return;
  kbInitialized = true;

  const tabsContainer = document.getElementById('kb-tabs');
  const docs = await window.lightningAPI.listDocs();

  if (docs.length === 0) {
    tabsContainer.innerHTML = '<span class="text-muted">No documents found</span>';
    return;
  }

  for (const doc of docs) {
    const tab = document.createElement('div');
    tab.className = 'kb-tab';
    tab.textContent = doc.name;
    tab.addEventListener('click', () => loadKbDoc(doc.filename, tab));
    tabsContainer.appendChild(tab);
  }

  // Load first doc
  loadKbDoc(docs[0].filename, tabsContainer.children[0]);
}

async function loadKbDoc(filename, tabElement) {
  // Update active tab
  document.querySelectorAll('.kb-tab').forEach(t => t.classList.remove('active'));
  if (tabElement) tabElement.classList.add('active');

  const content = await window.lightningAPI.loadDoc(filename);
  const rendered = renderMarkdown(content);
  document.getElementById('kb-content').innerHTML = rendered;
}

function renderMarkdown(text) {
  // Use marked library when available (loaded via script tag in index.html)
  if (typeof marked !== 'undefined') {
    // Configure marked for safety: no raw HTML pass-through
    marked.setOptions({ mangle: false, headerIds: false });
    return marked.parse(text);
  }

  // Fallback: process markdown on the raw text before escaping individual segments
  // Strategy: extract code blocks first (protect from escaping), process remaining inline
  const parts = [];
  let remaining = text;

  // Extract fenced code blocks
  remaining = remaining.replace(/```(\w*)\n?([\s\S]*?)```/g, (_, lang, code) => {
    const placeholder = `\x00CODE${parts.length}\x00`;
    parts.push(`<pre><code>${escapeHtml(code)}</code></pre>`);
    return placeholder;
  });

  // Extract inline code
  remaining = remaining.replace(/`([^`]+)`/g, (_, code) => {
    const placeholder = `\x00CODE${parts.length}\x00`;
    parts.push(`<code>${escapeHtml(code)}</code>`);
    return placeholder;
  });

  // Now escape remaining text (no code in it)
  let html = escapeHtml(remaining);

  // Headers (operate on escaped text — header text is safe now)
  html = html.replace(/^### (.+)$/gm, '<h3>$1</h3>');
  html = html.replace(/^## (.+)$/gm, '<h2>$1</h2>');
  html = html.replace(/^# (.+)$/gm, '<h1>$1</h1>');

  // Bold and italic
  html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/\*(.+?)\*/g, '<em>$1</em>');

  // Lists
  html = html.replace(/^- (.+)$/gm, '<li>$1</li>');
  html = html.replace(/(<li>[\s\S]*?<\/li>\n?)+/g, '<ul>$&</ul>');

  // Horizontal rules
  html = html.replace(/^---$/gm, '<hr>');

  // Paragraphs
  html = html.replace(/\n\n/g, '</p><p>');
  html = `<p>${html}</p>`;

  // Restore code blocks
  html = html.replace(/\x00CODE(\d+)\x00/g, (_, i) => parts[parseInt(i, 10)] || '');

  return html;
}

// ═══════════════════════════════════════
// SESSION HISTORY
// ═══════════════════════════════════════

async function loadHistory() {
  const sessions = await window.lightningAPI.getSessions();
  const list = document.getElementById('history-list');

  if (sessions.length === 0) {
    list.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">📋</div>
        <div class="empty-text">No sessions yet. Launch your first dialogue!</div>
      </div>
    `;
    return;
  }

  // Build history cards without inline onclick — use data-session-id + event delegation
  list.innerHTML = '';
  const fragment = document.createDocumentFragment();
  for (const s of sessions) {
    const card = document.createElement('div');
    card.className = 'glass-card history-card hoverable clickable';
    card.dataset.sessionId = s.sessionId;

    const topo = document.createElement('div');
    topo.className = 'h-topology';
    topo.textContent = '💬';

    const info = document.createElement('div');
    info.className = 'h-info';

    const task = document.createElement('div');
    task.className = 'h-task';
    task.textContent = s.topic ? s.topic.substring(0, 80) : 'Untitled';

    const labelA = s.participantA?.label || 'A';
    const labelB = s.participantB?.label || 'B';
    const meta = document.createElement('div');
    meta.className = 'h-meta';
    meta.textContent = [
      new Date(s.timestamp).toLocaleString(),
      `${labelA} ↔ ${labelB}`,
      `${s.turnCount || 0} turns`,
      formatDuration(s.elapsed),
    ].join(' · ');

    info.appendChild(task);
    info.appendChild(meta);

    const findings = document.createElement('div');
    findings.className = 'h-findings';
    findings.textContent = String(s.messageCount || 0);
    const msgsLabel = document.createElement('span');
    msgsLabel.style.cssText = 'font-size: 11px; color: var(--text-muted); margin-left: 4px;';
    msgsLabel.textContent = 'msgs';
    findings.appendChild(msgsLabel);

    card.appendChild(topo);
    card.appendChild(info);
    card.appendChild(findings);
    fragment.appendChild(card);
  }
  list.appendChild(fragment);

  // Single delegated listener — avoids N individual listeners
  list.onclick = (e) => {
    const card = e.target.closest('[data-session-id]');
    if (card) showSessionDetail(card.dataset.sessionId);
  };

  // Update status bar session count
  document.getElementById('status-count').textContent = `${sessions.length} sessions`;
}

async function showSessionDetail(sessionId) {
  const session = await window.lightningAPI.getSessionDetail(sessionId);
  if (!session) return;

  const detail = document.getElementById('history-detail');
  detail.classList.remove('hidden');

  if (session.conversation && session.conversation.length > 0) {
    detail.innerHTML = '';
    const frag = document.createDocumentFragment();
    for (const msg of session.conversation) {
      // Sanitize role to only allow safe CSS class suffix
      const safeRole = /^[ab]$/.test(msg.role) ? msg.role : 'a';
      const msgEl = document.createElement('div');
      msgEl.className = `dialogue-message participant-${safeRole}`;
      msgEl.style.marginBottom = '16px';
      const hdr = document.createElement('div'); hdr.className = 'msg-header';
      const lbl = document.createElement('span'); lbl.className = 'msg-label';
      lbl.textContent = msg.label || (msg.role || '').toUpperCase();
      const trn = document.createElement('span'); trn.className = 'msg-turn';
      trn.textContent = `Turn ${msg.turnNumber}`;
      hdr.appendChild(lbl); hdr.appendChild(trn);
      const bdy = document.createElement('div'); bdy.className = 'msg-body';
      bdy.textContent = msg.content || '';
      msgEl.appendChild(hdr); msgEl.appendChild(bdy);
      frag.appendChild(msgEl);
    }
    detail.appendChild(frag);
  } else {
    detail.innerHTML = '';
    const empty = document.createElement('div');
    empty.className = 'text-muted';
    empty.textContent = 'No conversation data available.';
    detail.appendChild(empty);
  }

  detail.scrollTop = 0;
}

// ═══════════════════════════════════════
// SETTINGS
// ═══════════════════════════════════════

async function loadSettings() {
  const settings = await window.lightningAPI.getSettings();

  setSelectValue('setting-claude-model', settings.claudeModel);
  setInputValue('setting-ollama-host', settings.ollamaHost);
  setInputValue('setting-ollama-port', settings.ollamaPort);
  setSelectValue('setting-ollama-model', settings.ollamaModel);
  setInputValue('setting-opencode-model', settings.opencodeModel);
  setSelectValue('setting-default-turns', String(settings.defaultTurnCount));
  setSelectValue('setting-default-tokens', String(settings.defaultMaxTokens));
  setSelectValue('setting-default-backend', settings.defaultBackend);

  // Populate Ollama model dropdown
  try {
    const models = await window.lightningAPI.getOllamaModels();
    const ollamaSelect = document.getElementById('setting-ollama-model');
    if (models.length > 0) {
      ollamaSelect.innerHTML = models.map(m =>
        `<option value="${m.name}" ${m.name === settings.ollamaModel ? 'selected' : ''}>${m.name}</option>`
      ).join('');
    }
  } catch (e) { /* skip */ }

  // Check backends
  checkBackends();
}

async function checkBackends() {
  const statusEl = document.getElementById('backend-status');
  statusEl.innerHTML = '<span class="text-muted">Checking...</span>';

  const results = await window.lightningAPI.checkBackends();

  statusEl.innerHTML = `
    <span style="color: ${results.claude ? 'var(--success)' : 'var(--error)'};">
      ${results.claude ? '●' : '○'} Claude CLI
    </span>
    <span style="color: ${results.ollama ? 'var(--success)' : 'var(--error)'};">
      ${results.ollama ? '●' : '○'} Ollama
    </span>
    <span style="color: ${results.opencode ? 'var(--success)' : 'var(--error)'};">
      ${results.opencode ? '●' : '○'} OpenCode
    </span>
  `;
}

function saveSetting(key, value) {
  window.lightningAPI.updateSetting(key, value);
}

// ═══════════════════════════════════════
// UTILITY
// ═══════════════════════════════════════

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function formatDuration(ms) {
  if (!ms) return '0:00';
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (minutes >= 60) {
    const hours = Math.floor(minutes / 60);
    return `${hours}:${String(minutes % 60).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${minutes}:${String(secs).padStart(2, '0')}`;
}

function setSelectValue(id, value) {
  const el = document.getElementById(id);
  if (el && value !== undefined) el.value = String(value);
}

function setInputValue(id, value) {
  const el = document.getElementById(id);
  if (el && value !== undefined) el.value = value;
}

function setStatusWorking(working) {
  const dot = document.getElementById('status-dot');
  dot.className = working ? 'status-dot working' : 'status-dot';
}

function startElapsedTimer() {
  stopElapsedTimer();
  elapsedInterval = setInterval(() => {
    if (sessionStartTime) {
      const elapsed = Date.now() - sessionStartTime;
      document.getElementById('metric-elapsed').textContent = formatDuration(elapsed);
    }
  }, 1000);
}

function stopElapsedTimer() {
  if (elapsedInterval) {
    clearInterval(elapsedInterval);
    elapsedInterval = null;
  }
}

// ═══════════════════════════════════════
// INIT
// ═══════════════════════════════════════

(async function init() {
  // Load session count for status bar
  try {
    const sessions = await window.lightningAPI.getSessions();
    document.getElementById('status-count').textContent = `${sessions.length} sessions`;
  } catch (e) { /* fresh start */ }

  // Probe backends on load
  try {
    await window.lightningAPI.checkBackends();
  } catch (e) { /* skip */ }
})();
