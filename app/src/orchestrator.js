// Lightning — Dialogue Orchestrator
// LLM-to-LLM conversation engine: two models brainstorm back and forth

const { BackendAdapter } = require('./backends');

// Maximum conversation history length sent in each prompt (last N messages)
// Prevents unbounded token growth over long sessions
const MAX_HISTORY_MESSAGES = 20;

class DialogueOrchestrator {
  constructor(config, emitEvent) {
    this.config = config;
    this.emitEvent = emitEvent; // (eventType, data) => void
    this.conversation = [];     // Full dialogue transcript
    this.cancelled = false;
    this.sessionId = `session-${Date.now()}`;
    this.startTime = null;
    this.activeAdapter = null;
  }

  async run() {
    this.startTime = Date.now();
    this.cancelled = false;

    const {
      topic,
      referenceContext,
      participantA,   // { backend, model, label, systemPrompt }
      participantB,   // { backend, model, label, systemPrompt }
      turnCount,
    } = this.config;

    try {
      this.emitEvent('session-update', {
        phase: 'starting',
        message: `Starting ${turnCount}-turn dialogue on: ${topic.substring(0, 80)}...`,
      });

      // Each "turn" = both participants speak once (A then B)
      for (let turn = 1; turn <= turnCount; turn++) {
        if (this.cancelled) return this.abortResult();

        // === Participant A's turn ===
        this.emitEvent('dialogue-turn', {
          participant: 'a',
          label: participantA.label,
          turnNumber: turn,
          phase: 'thinking',
        });

        const promptA = this.buildPrompt('a', topic, referenceContext, participantA, participantB);
        const responseA = await this.executeParticipant(participantA, promptA, 'a', turn);

        if (this.cancelled) return this.abortResult();

        this.conversation.push({
          role: 'a',
          label: participantA.label,
          content: responseA,
          turnNumber: turn,
          timestamp: Date.now(),
        });

        this.emitEvent('dialogue-turn', {
          participant: 'a',
          label: participantA.label,
          turnNumber: turn,
          phase: 'complete',
          content: responseA,
        });

        if (this.cancelled) return this.abortResult();

        // === Participant B's turn ===
        this.emitEvent('dialogue-turn', {
          participant: 'b',
          label: participantB.label,
          turnNumber: turn,
          phase: 'thinking',
        });

        const promptB = this.buildPrompt('b', topic, referenceContext, participantB, participantA);
        const responseB = await this.executeParticipant(participantB, promptB, 'b', turn);

        if (this.cancelled) return this.abortResult();

        this.conversation.push({
          role: 'b',
          label: participantB.label,
          content: responseB,
          turnNumber: turn,
          timestamp: Date.now(),
        });

        this.emitEvent('dialogue-turn', {
          participant: 'b',
          label: participantB.label,
          turnNumber: turn,
          phase: 'complete',
          content: responseB,
        });

        this.emitEvent('session-update', {
          phase: 'running',
          message: `Turn ${turn}/${turnCount} complete`,
          turn,
          totalTurns: turnCount,
        });
      }

      // Dialogue complete
      const elapsed = Date.now() - this.startTime;

      this.emitEvent('session-update', {
        phase: 'complete',
        message: `Dialogue complete — ${turnCount} turns, ${this.conversation.length} messages`,
      });

      return {
        sessionId: this.sessionId,
        topic,
        participantA: { label: participantA.label, backend: participantA.backend, model: participantA.model },
        participantB: { label: participantB.label, backend: participantB.backend, model: participantB.model },
        turnCount,
        conversation: this.conversation,
        messageCount: this.conversation.length,
        elapsed,
        timestamp: new Date().toISOString(),
        status: 'complete',
      };
    } catch (err) {
      const message = err && err.message ? err.message : String(err);
      this.emitEvent('session-update', { phase: 'error', message });
      throw err;
    }
  }

  buildPrompt(role, topic, referenceContext, self, other) {
    // Only include the last MAX_HISTORY_MESSAGES messages to bound token usage
    const recentHistory = this.conversation.slice(-MAX_HISTORY_MESSAGES);
    const isFirstMessage = this.conversation.length === 0;

    let prompt = '';

    // System framing
    prompt += `You are "${self.label}" — a participant in a structured LLM-to-LLM collaborative brainstorming dialogue.\n\n`;
    prompt += `Your dialogue partner is "${other.label}".\n\n`;

    // Custom system prompt if provided
    if (self.systemPrompt) {
      prompt += `YOUR ROLE:\n${self.systemPrompt}\n\n`;
    }

    // Topic
    prompt += `TOPIC:\n${topic}\n\n`;

    // Reference context (e.g., code files, docs, prior work)
    if (referenceContext) {
      prompt += `REFERENCE MATERIAL:\n${referenceContext}\n\n`;
    }

    // Conversation history
    if (isFirstMessage) {
      prompt += `This is the opening of the dialogue. You speak first.\n\n`;
      prompt += `INSTRUCTIONS:\n`;
      prompt += `- Begin by analyzing the topic deeply\n`;
      prompt += `- Lay out the core challenges and constraints\n`;
      prompt += `- Propose initial architectural directions or approaches\n`;
      prompt += `- Be specific and technical — no hand-waving\n`;
      prompt += `- End by posing 2-3 specific questions or provocations for your partner to respond to\n`;
    } else {
      if (this.conversation.length > MAX_HISTORY_MESSAGES) {
        prompt += `(Earlier turns omitted for brevity. Showing last ${recentHistory.length} messages.)\n\n`;
      }
      prompt += `DIALOGUE SO FAR:\n`;
      prompt += `${this.formatHistory(recentHistory)}\n\n`;
      prompt += `INSTRUCTIONS:\n`;
      prompt += `- Build on what has been discussed — don't repeat, advance\n`;
      prompt += `- Challenge assumptions your partner made if you see flaws\n`;
      prompt += `- Introduce angles, constraints, or ideas they haven't considered\n`;
      prompt += `- Be specific: cite their points and respond to them directly\n`;
      prompt += `- Propose concrete solutions, not abstract concepts\n`;
      prompt += `- End by posing 2-3 specific questions or provocations for your partner\n`;
    }

    prompt += `\nRespond now as "${self.label}". Think deeply before responding.`;

    return prompt;
  }

  formatHistory(messages) {
    if (!messages || messages.length === 0) return '(none yet)';
    return messages.map(msg => {
      return `[Turn ${msg.turnNumber} — ${msg.label}]:\n${msg.content}`;
    }).join('\n\n---\n\n');
  }

  async executeParticipant(participant, prompt, role, turnNumber) {
    const adapter = new BackendAdapter(participant.backend, {
      model: participant.model,
      maxTokens: this.config.maxTokens || 4096,
      ollamaHost: this.config.ollamaHost || 'localhost',
      ollamaPort: this.config.ollamaPort || 11434,
    });

    this.activeAdapter = adapter;

    let fullOutput = '';

    const output = await adapter.execute(prompt, (chunk) => {
      fullOutput += chunk;
      this.emitEvent('dialogue-chunk', {
        participant: role,
        turnNumber,
        chunk,
        totalLength: fullOutput.length,
      });
    });

    this.activeAdapter = null;

    // Strip thinking tags if present (qwen3 /think mode)
    const cleaned = output.replace(/<think>[\s\S]*?<\/think>/g, '').trim();
    return cleaned || output;
  }

  cancel() {
    this.cancelled = true;
    if (this.activeAdapter) {
      this.activeAdapter.cancel();
      this.activeAdapter = null;
    }
    this.emitEvent('session-update', { phase: 'cancelled', message: 'Dialogue cancelled.' });
  }

  abortResult() {
    return {
      sessionId: this.sessionId,
      topic: this.config.topic,
      status: 'cancelled',
      conversation: this.conversation,
      messageCount: this.conversation.length,
      elapsed: Date.now() - this.startTime,
      timestamp: new Date().toISOString(),
    };
  }
}

module.exports = { DialogueOrchestrator };
