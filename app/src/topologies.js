// Lightning — Topology Definitions
// 7 model-to-model cognitive architectures with layout functions

const TOPOLOGIES = {
  star: {
    id: 'star',
    name: 'Star',
    subtitle: 'Orchestrator-Worker',
    icon: '⭐',
    proven: true,
    executable: true,
    description: 'One orchestrator decomposes, N workers analyze independently, orchestrator synthesizes.',
    bestFor: 'Analysis, auditing, code review, security assessment, documentation review',
    strengths: [
      'Maximum parallelism (all workers run simultaneously)',
      'Zero inter-worker coordination overhead',
      'Orchestrator synthesis catches cross-domain patterns',
      'Each worker operates at maximum cognitive density',
    ],
    weaknesses: [
      'Workers cannot inform each other',
      'Decomposition quality is a bottleneck',
      'Orchestrator must hold all outputs simultaneously',
    ],
    yieldMultiplier: '5-10x',
    layout(cx, cy, agentCount = 6) {
      const nodes = [{
        id: 'orch',
        x: cx,
        y: cy,
        role: 'orchestrator',
        label: 'Orchestrator',
        icon: '🧠',
      }];
      const radius = Math.min(180, 120 + agentCount * 10);
      for (let i = 0; i < agentCount; i++) {
        const angle = (2 * Math.PI * i / agentCount) - Math.PI / 2;
        nodes.push({
          id: `agent-${i + 1}`,
          x: cx + radius * Math.cos(angle),
          y: cy + radius * Math.sin(angle),
          role: 'worker',
          label: `Agent ${i + 1}`,
          icon: '⚡',
        });
      }
      const edges = [];
      for (let i = 1; i <= agentCount; i++) {
        edges.push({ from: 'orch', to: `agent-${i}`, type: 'dispatch' });
        edges.push({ from: `agent-${i}`, to: 'orch', type: 'return' });
      }
      return { nodes, edges };
    },
  },

  chain: {
    id: 'chain',
    name: 'Chain',
    subtitle: 'Progressive Refinement',
    icon: '🔗',
    proven: false,
    executable: false,
    description: 'Model A produces output. Model B refines it. Model C refines further. Quality compounds.',
    bestFor: 'Writing, reasoning, code generation, creative work',
    strengths: [
      'Fresh perspective at each link (no accumulated bias)',
      'Adversarial refinement catches errors',
      'Quality compounds at each step',
      'Later models focus on polish/edge cases',
    ],
    weaknesses: [
      'Serial execution (no parallelism)',
      'Risk of drift at each step',
      'Diminishing returns after 3-4 links',
    ],
    yieldMultiplier: 'Unknown',
    layout(cx, cy, agentCount = 4) {
      const spacing = 140;
      const startX = cx - (spacing * (agentCount - 1)) / 2;
      const nodes = [];
      for (let i = 0; i < agentCount; i++) {
        nodes.push({
          id: `agent-${i + 1}`,
          x: startX + spacing * i,
          y: cy,
          role: i === 0 ? 'orchestrator' : 'worker',
          label: String.fromCharCode(65 + i),
          icon: i === 0 ? '🧠' : '⚡',
        });
      }
      const edges = [];
      for (let i = 0; i < agentCount - 1; i++) {
        edges.push({ from: `agent-${i + 1}`, to: `agent-${i + 2}`, type: 'dispatch' });
      }
      return { nodes, edges };
    },
  },

  ring: {
    id: 'ring',
    name: 'Ring',
    subtitle: 'Iterative Convergence',
    icon: '🔄',
    proven: false,
    executable: false,
    description: 'Models pass work around a ring. Each iteration refines. Continues until convergence.',
    bestFor: 'Debate, consensus-building, verification, adversarial testing',
    strengths: [
      'Natural convergence behavior',
      'No single model dominates (democratic cognition)',
      'Excellent for verification and fact-checking',
    ],
    weaknesses: [
      'Expensive (many iterations = many API calls)',
      'Risk of groupthink convergence',
      'Needs clear convergence criterion',
    ],
    yieldMultiplier: 'Unknown',
    layout(cx, cy, agentCount = 4) {
      const radius = 140;
      const nodes = [];
      for (let i = 0; i < agentCount; i++) {
        const angle = (2 * Math.PI * i / agentCount) - Math.PI / 2;
        nodes.push({
          id: `agent-${i + 1}`,
          x: cx + radius * Math.cos(angle),
          y: cy + radius * Math.sin(angle),
          role: 'worker',
          label: String.fromCharCode(65 + i),
          icon: '⚡',
        });
      }
      const edges = [];
      for (let i = 0; i < agentCount; i++) {
        const next = (i + 1) % agentCount;
        edges.push({ from: `agent-${i + 1}`, to: `agent-${next + 1}`, type: 'dispatch' });
      }
      return { nodes, edges };
    },
  },

  tree: {
    id: 'tree',
    name: 'Tree',
    subtitle: 'Hierarchical Decomposition',
    icon: '🌳',
    proven: false,
    executable: false,
    description: 'Recursive decomposition. Orchestrator → sub-orchestrators → workers. Results bubble up.',
    bestFor: 'Extremely large problem spaces (1000+ files), complex research',
    strengths: [
      'Scales to arbitrary problem size',
      'Each level provides appropriate abstraction',
      'Sub-orchestrators provide intermediate synthesis',
      'Natural hierarchy maps to boundaries',
    ],
    weaknesses: [
      'Complex to orchestrate',
      'Information loss at each aggregation level',
      'Expensive (many models at many levels)',
      'Latency proportional to tree depth',
    ],
    yieldMultiplier: 'Unknown',
    layout(cx, cy) {
      const nodes = [
        { id: 'orch', x: cx, y: cy - 120, role: 'orchestrator', label: 'Root', icon: '🧠' },
        { id: 'agent-1', x: cx - 160, y: cy, role: 'sub-orchestrator', label: 'B-1', icon: '🧠' },
        { id: 'agent-2', x: cx, y: cy, role: 'sub-orchestrator', label: 'B-2', icon: '🧠' },
        { id: 'agent-3', x: cx + 160, y: cy, role: 'sub-orchestrator', label: 'B-3', icon: '🧠' },
        { id: 'agent-4', x: cx - 210, y: cy + 100, role: 'worker', label: 'C-1', icon: '⚡' },
        { id: 'agent-5', x: cx - 110, y: cy + 100, role: 'worker', label: 'C-2', icon: '⚡' },
        { id: 'agent-6', x: cx - 50, y: cy + 100, role: 'worker', label: 'C-3', icon: '⚡' },
        { id: 'agent-7', x: cx + 50, y: cy + 100, role: 'worker', label: 'C-4', icon: '⚡' },
        { id: 'agent-8', x: cx + 110, y: cy + 100, role: 'worker', label: 'C-5', icon: '⚡' },
        { id: 'agent-9', x: cx + 210, y: cy + 100, role: 'worker', label: 'C-6', icon: '⚡' },
      ];
      const edges = [
        { from: 'orch', to: 'agent-1', type: 'dispatch' },
        { from: 'orch', to: 'agent-2', type: 'dispatch' },
        { from: 'orch', to: 'agent-3', type: 'dispatch' },
        { from: 'agent-1', to: 'agent-4', type: 'dispatch' },
        { from: 'agent-1', to: 'agent-5', type: 'dispatch' },
        { from: 'agent-2', to: 'agent-6', type: 'dispatch' },
        { from: 'agent-2', to: 'agent-7', type: 'dispatch' },
        { from: 'agent-3', to: 'agent-8', type: 'dispatch' },
        { from: 'agent-3', to: 'agent-9', type: 'dispatch' },
        { from: 'agent-4', to: 'agent-1', type: 'return' },
        { from: 'agent-5', to: 'agent-1', type: 'return' },
        { from: 'agent-6', to: 'agent-2', type: 'return' },
        { from: 'agent-7', to: 'agent-2', type: 'return' },
        { from: 'agent-8', to: 'agent-3', type: 'return' },
        { from: 'agent-9', to: 'agent-3', type: 'return' },
        { from: 'agent-1', to: 'orch', type: 'return' },
        { from: 'agent-2', to: 'orch', type: 'return' },
        { from: 'agent-3', to: 'orch', type: 'return' },
      ];
      return { nodes, edges };
    },
  },

  diamond: {
    id: 'diamond',
    name: 'Diamond',
    subtitle: 'Diverge-Converge',
    icon: '💎',
    proven: false,
    executable: false,
    description: 'One decomposes. Multiple explore independently. One synthesizes the best of all.',
    bestFor: 'Creative work, architectural design, strategic planning',
    strengths: [
      'Explores solution space broadly',
      'Avoids premature convergence',
      'Synthesis sees approaches no individual considered',
      'Natural fit for creative/design tasks',
    ],
    weaknesses: [
      'Requires clear synthesis criteria',
      'Explorers may duplicate effort',
      'Quality depends on synthesis model capability',
    ],
    yieldMultiplier: 'Unknown',
    layout(cx, cy, agentCount = 3) {
      const nodes = [
        { id: 'orch', x: cx, y: cy - 130, role: 'orchestrator', label: 'Decompose', icon: '🧠' },
      ];
      const spacing = 140;
      const startX = cx - (spacing * (agentCount - 1)) / 2;
      for (let i = 0; i < agentCount; i++) {
        nodes.push({
          id: `agent-${i + 1}`,
          x: startX + spacing * i,
          y: cy,
          role: 'worker',
          label: `Explorer ${i + 1}`,
          icon: '⚡',
        });
      }
      nodes.push({
        id: 'synth',
        x: cx,
        y: cy + 130,
        role: 'synthesizer',
        label: 'Synthesize',
        icon: '🔮',
      });
      const edges = [];
      for (let i = 1; i <= agentCount; i++) {
        edges.push({ from: 'orch', to: `agent-${i}`, type: 'dispatch' });
        edges.push({ from: `agent-${i}`, to: 'synth', type: 'return' });
      }
      return { nodes, edges };
    },
  },

  mesh: {
    id: 'mesh',
    name: 'Mesh',
    subtitle: 'Full Connectivity',
    icon: '🕸️',
    proven: false,
    executable: false,
    description: 'Every model sees every other model\'s output. Fully connected communication graph.',
    bestFor: 'Critical decisions, safety verification, high-stakes analysis',
    strengths: [
      'Maximum information sharing',
      'Every model benefits from every perspective',
      'Strongest consensus guarantees',
    ],
    weaknesses: [
      'O(N²) communication cost',
      'Risk of convergence to popular opinion',
      'Difficult to manage at scale (>4-5 models)',
    ],
    yieldMultiplier: 'Unknown',
    layout(cx, cy, agentCount = 4) {
      const radius = 130;
      const nodes = [];
      for (let i = 0; i < agentCount; i++) {
        const angle = (2 * Math.PI * i / agentCount) - Math.PI / 2;
        nodes.push({
          id: `agent-${i + 1}`,
          x: cx + radius * Math.cos(angle),
          y: cy + radius * Math.sin(angle),
          role: 'worker',
          label: String.fromCharCode(65 + i),
          icon: '⚡',
        });
      }
      const edges = [];
      for (let i = 0; i < agentCount; i++) {
        for (let j = i + 1; j < agentCount; j++) {
          edges.push({ from: `agent-${i + 1}`, to: `agent-${j + 1}`, type: 'bidirectional' });
        }
      }
      return { nodes, edges };
    },
  },

  persistentStar: {
    id: 'persistentStar',
    name: 'Persistent Star',
    subtitle: 'Cognitive RAG',
    icon: '🌟',
    proven: false,
    executable: false,
    description: 'Star topology where workers persist as warm knowledge nodes — living experts with loaded context, queryable on demand.',
    bestFor: 'Development sessions, research, ongoing analysis, bug investigation',
    strengths: [
      'Retrieval from comprehension, not text matching',
      'Amortized loading cost across many queries',
      'Domain experts available throughout session',
      'Cross-domain synthesis on arbitrary follow-up questions',
    ],
    weaknesses: [
      'High initial loading cost',
      'Potential context drift over long sessions',
      'Need to manage node lifecycle',
      'Unknown comprehension degradation over time',
    ],
    yieldMultiplier: 'Unknown (theorized higher than Star)',
    layout(cx, cy, agentCount = 5) {
      const nodes = [{
        id: 'orch',
        x: cx,
        y: cy,
        role: 'orchestrator',
        label: 'Orchestrator',
        icon: '🧠',
      }];
      const radius = 170;
      const labels = ['Backend', 'Infra', 'Docs', 'Security', 'Tests'];
      for (let i = 0; i < agentCount; i++) {
        const angle = (2 * Math.PI * i / agentCount) - Math.PI / 2;
        nodes.push({
          id: `agent-${i + 1}`,
          x: cx + radius * Math.cos(angle),
          y: cy + radius * Math.sin(angle),
          role: 'warm-node',
          label: labels[i] || `Node ${i + 1}`,
          icon: '🔥',
        });
      }
      const edges = [];
      for (let i = 1; i <= agentCount; i++) {
        edges.push({ from: 'orch', to: `agent-${i}`, type: 'query' });
        edges.push({ from: `agent-${i}`, to: 'orch', type: 'response' });
      }
      return { nodes, edges };
    },
  },
};

module.exports = { TOPOLOGIES };
