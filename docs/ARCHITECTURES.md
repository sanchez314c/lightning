# Model-to-Model Cognitive Architectures

## The Core Insight

The way models communicate with each other — the **topology** — determines the type of intelligence that emerges. Different topologies excel at different tasks. This document catalogs the known and theorized architectures.

---

## Architecture 1: Star (Orchestrator-Worker)

```
            ┌───────┐
        ┌───│ ORCH  │───┐
        │   └───┬───┘   │
        │       │       │
   ┌────▼─┐ ┌──▼──┐ ┌──▼───┐
   │ W-1  │ │ W-2 │ │ W-3  │
   └──────┘ └─────┘ └──────┘
```

**Pattern**: One orchestrator decomposes, N workers analyze independently, orchestrator synthesizes.

**Proven**: Yes — the SWARM audit (6 agents, 245 findings).

**Best for**: Analysis, auditing, code review, security assessment, documentation review. Any task where a large problem space can be partitioned into independent domains.

**Strengths**:
- Maximum parallelism (all workers run simultaneously)
- Zero inter-worker coordination overhead
- Orchestrator synthesis catches cross-domain patterns
- Each worker operates at maximum cognitive density

**Weaknesses**:
- Workers can't inform each other (Agent A's finding can't help Agent B)
- Decomposition quality is a bottleneck (bad boundaries = bad results)
- Orchestrator must hold all worker outputs simultaneously for synthesis

**Yield multiplier**: 5-10x on analysis tasks (empirically verified).

---

## Architecture 2: Chain (Progressive Refinement)

```
   ┌───┐     ┌───┐     ┌───┐     ┌───┐
   │ A │ ──► │ B │ ──► │ C │ ──► │ D │
   └───┘     └───┘     └───┘     └───┘
```

**Pattern**: Model A produces output. Model B receives A's output and refines/challenges/deepens it. Model C does the same to B's output. Each link in the chain improves quality.

**Proven**: Partially — chain-of-thought within single models is proven. Multi-model chains are theorized but not systematically studied.

**Best for**: Writing, reasoning, code generation, creative work. Any task where iterative refinement improves quality.

**Hypothesized strengths**:
- Each model brings fresh perspective (no accumulated bias)
- Adversarial refinement catches errors the previous model made
- Quality compounds at each link
- Later models can focus on polish/edge cases while earlier models handle structure

**Hypothesized weaknesses**:
- Serial execution (no parallelism — each link waits for the previous)
- Risk of "drift" — each model may shift the direction slightly
- Diminishing returns after 3-4 links (theoretical — needs testing)

**Potential topologies**:
- **Refine Chain**: A drafts → B improves → C polishes
- **Adversarial Chain**: A produces → B critiques → C resolves
- **Specialist Chain**: A designs architecture → B implements → C tests → D documents

---

## Architecture 3: Ring (Iterative Convergence)

```
   ┌───┐     ┌───┐
   │ A │ ──► │ B │
   └─▲─┘     └─┬─┘
     │         │
   ┌─┴─┐     ┌▼──┐
   │ D │ ◄── │ C │
   └───┘     └───┘
```

**Pattern**: Models pass work around a ring. Each iteration refines the output. The ring continues until convergence (output stops changing significantly) or a maximum iteration count.

**Proven**: Not yet.

**Best for**: Debate, consensus-building, verification of controversial claims, adversarial testing. Any task where multiple perspectives must converge on truth.

**Hypothesized strengths**:
- Natural convergence behavior (disagreements resolve over iterations)
- No single model dominates (democratic cognition)
- Excellent for verification (each model fact-checks the previous)

**Hypothesized weaknesses**:
- Expensive (many iterations = many API calls)
- Risk of "groupthink convergence" — models may converge on a wrong answer
- Need a clear convergence criterion

---

## Architecture 4: Tree (Hierarchical Decomposition)

```
                ┌───┐
                │ A │
                └─┬─┘
           ┌──────┼──────┐
         ┌─▼─┐  ┌─▼─┐  ┌─▼─┐
         │B-1│  │B-2│  │B-3│
         └─┬─┘  └─┬─┘  └─┬─┘
        ┌──┼──┐   │   ┌──┼──┐
       ┌▼┐┌▼┐┌▼┐ ┌▼┐ ┌▼┐┌▼┐┌▼┐
       │C││C││C│ │C│ │C││C││C│
       └─┘└─┘└─┘ └─┘ └─┘└─┘└─┘
```

**Pattern**: Recursive decomposition. The orchestrator decomposes into sub-orchestrators, each of which further decomposes into workers. Results bubble up through the tree.

**Proven**: Not systematically.

**Best for**: Extremely large problem spaces (1000+ files, entire organizations, complex research questions). Any task too large even for a Star topology.

**Hypothesized strengths**:
- Scales to arbitrary problem size
- Each level of the tree provides appropriate abstraction
- Sub-orchestrators provide intermediate synthesis before the top-level synthesis
- Natural hierarchy maps to organizational/architectural boundaries

**Hypothesized weaknesses**:
- Complex to orchestrate
- Information loss at each aggregation level
- Expensive (many models at many levels)
- Latency proportional to tree depth

---

## Architecture 5: Diamond (Diverge-Converge)

```
            ┌───┐
            │ A │  (Decompose)
            └─┬─┘
         ┌────┼────┐
       ┌─▼─┐┌─▼─┐┌─▼─┐
       │B-1││B-2││B-3│  (Diverge — explore independently)
       └─┬─┘└─┬─┘└─┬─┘
         └────┼────┘
            ┌─▼─┐
            │ C │  (Converge — synthesize best of all)
            └───┘
```

**Pattern**: One model decomposes. Multiple models explore different approaches independently. One model synthesizes the best elements from all explorations.

**Proven**: Partially — this is similar to "best of N" sampling but with structural synthesis instead of selection.

**Best for**: Creative work, architectural design, strategic planning. Any task where exploring multiple approaches and synthesizing the best is valuable.

**Hypothesized strengths**:
- Explores solution space broadly
- Avoids premature convergence on the first idea
- Synthesis model sees approaches that no individual explorer considered
- Natural fit for creative/design tasks

---

## Architecture 6: Mesh (Full Connectivity)

```
   ┌───┐ ◄──► ┌───┐
   │ A │       │ B │
   └─┬─┘       └─┬─┘
     │    ╲  ╱    │
     │     ╲╱     │
     │     ╱╲     │
     │    ╱  ╲    │
   ┌─▼─┐       ┌─▼─┐
   │ C │ ◄──► │ D │
   └───┘       └───┘
```

**Pattern**: Every model can see every other model's output. Fully connected communication graph.

**Proven**: Not yet.

**Best for**: Critical decisions, safety verification, high-stakes analysis. Any task where maximum cross-checking is worth the cost.

**Hypothesized strengths**:
- Maximum information sharing
- Every model benefits from every other model's perspective
- Strongest consensus guarantees

**Hypothesized weaknesses**:
- O(N^2) communication cost
- Risk of convergence to popular opinion rather than correct answer
- Difficult to manage at scale (>4-5 models)

---

## Architecture 7: Persistent Star (Warm Context / Cognitive RAG)

```
            ┌──────────┐
            │  ORCH    │
            │ (queries │
            │  on      │
            │  demand) │
            └────┬─────┘
       ┌─────────┼─────────┐
   ┌───▼───┐ ┌──▼────┐ ┌──▼─────┐
   │ NODE  │ │ NODE  │ │ NODE   │
   │Backend│ │ Infra │ │ Docs   │
   │       │ │       │ │        │
   │ WARM  │ │ WARM  │ │ WARM   │
   │context│ │context│ │context │
   │loaded │ │loaded │ │loaded  │
   └───────┘ └───────┘ └────────┘
   (persistent, queryable, comprehension-based)
```

**Pattern**: Like Star, but workers don't terminate after analysis. They persist as warm knowledge nodes — living experts with full domain comprehension — available for arbitrary queries throughout a session.

**Proven**: Theorized. Technical infrastructure exists but the cognitive architecture hasn't been deliberately designed.

**Best for**: Development sessions, research projects, ongoing analysis. Any task where you need to ask follow-up questions across multiple domains.

**What makes it new**: This is NOT RAG (retrieval from embeddings). This is retrieval from **comprehension**. Each node has already read and *understood* its entire domain. Queries are answered through *reasoning*, not text matching.

See `WARM-CONTEXT.md` for deep dive.

---

## Topology Selection Guide

| Problem Type | Recommended Topology | Why |
|-------------|---------------------|-----|
| Codebase audit | Star | Independent domains, need cross-domain synthesis |
| Code generation | Chain or Diamond | Iterative refinement or multi-approach exploration |
| Bug investigation | Persistent Star | Need to query multiple domains with follow-up questions |
| Creative writing | Diamond | Explore multiple approaches, synthesize best |
| Security review | Star + Ring | Star for initial analysis, Ring for verification of findings |
| Research question | Tree | Recursive decomposition of complex topic |
| Critical decision | Mesh | Maximum cross-checking, consensus |
| Ongoing development | Persistent Star | Warm knowledge available throughout session |
| Document review | Star | Independent document analysis, cross-reference synthesis |
| Debate/verification | Ring | Iterative challenge and refinement |

---

## Composition

Topologies can be composed. Examples:

- **Star → Chain**: First deploy a Star to analyze a codebase, then feed the report through a Chain to refine and validate findings.

- **Diamond → Ring**: Explore multiple approaches (Diamond), then debate the best one through iterative challenge (Ring).

- **Tree with Persistent Leaves**: Hierarchical decomposition where leaf nodes persist as warm knowledge nodes, available for future queries.

The design space is vast. We've only explored one corner (Star topology, analysis tasks). The rest is uncharted.
