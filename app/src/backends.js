// Lightning — Backend Adapters
// Claude CLI, Ollama HTTP API, OpenCode CLI

const { spawn } = require('child_process');
const http = require('http');

// Allowed model identifiers for Claude — prevents injection via model field
const CLAUDE_ALLOWED_MODELS = new Set(['opus', 'sonnet', 'haiku']);

// Validate a string is a safe model name (alphanumeric, dash, colon, slash, dot)
function isSafeModelName(str) {
  return typeof str === 'string' && /^[a-zA-Z0-9_./:@-]{1,128}$/.test(str);
}

// Validate host is a safe hostname or IP — no shell metacharacters
function isSafeHost(str) {
  return typeof str === 'string' && /^[a-zA-Z0-9._-]{1,253}$/.test(str);
}

// Validate port is a number in valid range
function isSafePort(val) {
  const n = Number(val);
  return Number.isInteger(n) && n >= 1 && n <= 65535;
}

class BackendAdapter {
  constructor(type, config = {}) {
    this.type = type;
    this.config = config;
    this._currentProcess = null;
    this._currentRequest = null;
  }

  async execute(prompt, onChunk) {
    switch (this.type) {
      case 'claude': return this.executeClaude(prompt, onChunk);
      case 'ollama': return this.executeOllama(prompt, onChunk);
      case 'opencode': return this.executeOpenCode(prompt, onChunk);
      default: throw new Error(`Unknown backend: ${this.type}`);
    }
  }

  executeClaude(prompt, onChunk) {
    return new Promise((resolve, reject) => {
      const rawModel = this.config.model || 'opus';

      // Security: only allow known safe model identifiers for Claude CLI
      if (!CLAUDE_ALLOWED_MODELS.has(rawModel)) {
        return reject(new Error(`Invalid Claude model: ${rawModel}`));
      }

      // Build args as a strict array — no shell interpolation risk since spawn
      // does NOT use a shell when args are passed as an array
      const args = ['--print', '--model', rawModel, '--output-format', 'text'];
      if (this.config.maxTokens) {
        const maxTok = parseInt(this.config.maxTokens, 10);
        if (Number.isInteger(maxTok) && maxTok > 0 && maxTok <= 32768) {
          args.push('--max-tokens', String(maxTok));
        }
      }

      const proc = spawn('claude', args, {
        cwd: process.cwd(),
        env: { ...process.env },
        stdio: ['pipe', 'pipe', 'pipe'],
      });

      let output = '';
      let errorOutput = '';
      let settled = false;

      const settle = (fn) => {
        if (!settled) { settled = true; fn(); }
      };

      proc.stdout.on('data', (data) => {
        const chunk = data.toString();
        output += chunk;
        if (onChunk) onChunk(chunk);
      });

      proc.stderr.on('data', (data) => {
        errorOutput += data.toString();
      });

      proc.on('close', (code) => {
        settle(() => {
          if (code === 0 || output.length > 0) {
            resolve(output);
          } else {
            reject(new Error(`Claude exited with code ${code}: ${errorOutput.substring(0, 500)}`));
          }
        });
      });

      proc.on('error', (err) => {
        settle(() => reject(new Error(`Claude spawn error: ${err.message}. Is Claude CLI installed?`)));
      });

      // Write prompt to stdin
      try {
        proc.stdin.write(prompt, 'utf8');
        proc.stdin.end();
      } catch (writeErr) {
        settle(() => reject(new Error(`Failed to write to Claude stdin: ${writeErr.message}`)));
      }

      this._currentProcess = proc;
    });
  }

  executeOllama(prompt, onChunk) {
    return new Promise((resolve, reject) => {
      const model = this.config.model || 'qwen3:30b';
      const host = this.config.ollamaHost || 'localhost';
      const port = this.config.ollamaPort || 11434;

      // Security: validate host and port before using in HTTP request
      if (!isSafeHost(host)) {
        return reject(new Error(`Invalid Ollama host: ${host}`));
      }
      if (!isSafePort(port)) {
        return reject(new Error(`Invalid Ollama port: ${port}`));
      }
      if (!isSafeModelName(model)) {
        return reject(new Error(`Invalid Ollama model name: ${model}`));
      }

      const body = JSON.stringify({
        model,
        messages: [
          { role: 'user', content: prompt },
        ],
        stream: true,
        options: {
          num_predict: Math.min(parseInt(this.config.maxTokens, 10) || 4096, 32768),
          temperature: 0.7,
        },
      });

      let settled = false;
      const settle = (fn) => { if (!settled) { settled = true; fn(); } };

      const req = http.request({
        hostname: host,
        port: Number(port),
        path: '/api/chat',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(body),
        },
        timeout: 120000,
      }, (res) => {
        if (res.statusCode !== 200) {
          res.resume();
          return settle(() => reject(new Error(`Ollama HTTP ${res.statusCode}`)));
        }

        let output = '';
        let buffer = '';

        res.on('data', (data) => {
          buffer += data.toString();
          const lines = buffer.split('\n');
          buffer = lines.pop(); // keep incomplete last line

          for (const line of lines) {
            if (!line.trim()) continue;
            try {
              const parsed = JSON.parse(line);
              if (parsed.message && parsed.message.content) {
                output += parsed.message.content;
                if (onChunk) onChunk(parsed.message.content);
              }
            } catch (_e) {
              // Skip malformed NDJSON lines
            }
          }
        });

        res.on('end', () => {
          // Flush remaining buffer
          if (buffer.trim()) {
            try {
              const parsed = JSON.parse(buffer);
              if (parsed.message && parsed.message.content) {
                output += parsed.message.content;
                if (onChunk) onChunk(parsed.message.content);
              }
            } catch (_e) { /* skip */ }
          }
          settle(() => resolve(output));
        });

        res.on('error', (err) => settle(() => reject(err)));
      });

      req.on('error', (err) => {
        settle(() => reject(new Error(`Ollama connection error: ${err.message}. Is Ollama running?`)));
      });

      req.on('timeout', () => {
        req.destroy();
        settle(() => reject(new Error('Ollama request timed out (120s)')));
      });

      req.write(body);
      req.end();

      this._currentRequest = req;
    });
  }

  executeOpenCode(prompt, onChunk) {
    return new Promise((resolve, reject) => {
      const rawModel = this.config.model || 'zai-coding-plan/glm-5';

      if (!isSafeModelName(rawModel)) {
        return reject(new Error(`Invalid OpenCode model name: ${rawModel}`));
      }

      const args = ['run', '--model', rawModel];

      const proc = spawn('opencode', args, {
        cwd: process.cwd(),
        env: { ...process.env },
        stdio: ['pipe', 'pipe', 'pipe'],
      });

      let output = '';
      let errorOutput = '';
      let settled = false;

      const settle = (fn) => { if (!settled) { settled = true; fn(); } };

      proc.stdout.on('data', (data) => {
        const chunk = data.toString();
        output += chunk;
        if (onChunk) onChunk(chunk);
      });

      proc.stderr.on('data', (data) => {
        errorOutput += data.toString();
      });

      proc.on('close', (code) => {
        settle(() => {
          if (code === 0 || output.length > 0) {
            resolve(output);
          } else {
            reject(new Error(`OpenCode exited with code ${code}: ${errorOutput.substring(0, 500)}`));
          }
        });
      });

      proc.on('error', (err) => {
        settle(() => reject(new Error(`OpenCode spawn error: ${err.message}. Is OpenCode CLI installed?`)));
      });

      try {
        proc.stdin.write(prompt, 'utf8');
        proc.stdin.end();
      } catch (writeErr) {
        settle(() => reject(new Error(`Failed to write to OpenCode stdin: ${writeErr.message}`)));
      }

      this._currentProcess = proc;
    });
  }

  cancel() {
    if (this._currentProcess && !this._currentProcess.killed) {
      this._currentProcess.kill('SIGTERM');
    }
    if (this._currentRequest) {
      this._currentRequest.destroy();
      this._currentRequest = null;
    }
  }
}

// Probe backend availability
async function checkBackendAvailability() {
  const results = { claude: false, ollama: false, opencode: false };

  // Check Claude CLI
  await new Promise((resolve) => {
    try {
      const proc = spawn('claude', ['--version'], { timeout: 5000 });
      proc.on('close', (code) => { results.claude = code === 0; resolve(); });
      proc.on('error', () => resolve());
    } catch (_e) { resolve(); }
  });

  // Check Ollama HTTP API
  await new Promise((resolve) => {
    try {
      const req = http.get('http://localhost:11434/api/tags', { timeout: 3000 }, (res) => {
        results.ollama = res.statusCode === 200;
        res.resume();
        resolve();
      });
      req.on('error', () => resolve());
      req.on('timeout', () => { req.destroy(); resolve(); });
    } catch (_e) { resolve(); }
  });

  // Check OpenCode CLI
  await new Promise((resolve) => {
    try {
      const proc = spawn('opencode', ['--version'], { timeout: 5000 });
      proc.on('close', (code) => { results.opencode = code === 0; resolve(); });
      proc.on('error', () => resolve());
    } catch (_e) { resolve(); }
  });

  return results;
}

// Fetch available Ollama models
async function getOllamaModels(host = 'localhost', port = 11434) {
  if (!isSafeHost(host)) throw new Error(`Invalid Ollama host: ${host}`);
  if (!isSafePort(port)) throw new Error(`Invalid Ollama port: ${port}`);

  return new Promise((resolve, reject) => {
    const req = http.get(
      { hostname: host, port: Number(port), path: '/api/tags', timeout: 5000 },
      (res) => {
        if (res.statusCode !== 200) {
          res.resume();
          return reject(new Error(`Ollama /api/tags returned HTTP ${res.statusCode}`));
        }
        let data = '';
        res.on('data', (chunk) => { data += chunk; });
        res.on('end', () => {
          try {
            const parsed = JSON.parse(data);
            const models = (parsed.models || []).map(m => ({
              name: m.name,
              size: m.size,
              modified: m.modified_at,
            }));
            resolve(models);
          } catch (_e) {
            reject(new Error('Failed to parse Ollama models response'));
          }
        });
        res.on('error', reject);
      }
    );
    req.on('error', (err) => reject(err));
    req.on('timeout', () => { req.destroy(); reject(new Error('Ollama /api/tags timed out')); });
  });
}

module.exports = { BackendAdapter, checkBackendAvailability, getOllamaModels };
