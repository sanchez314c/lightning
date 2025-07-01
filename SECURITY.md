# Security Policy

## Supported Versions

| Version | Supported |
|---------|-----------|
| 1.x.x   | Yes       |

## Reporting a Vulnerability

If you discover a security vulnerability, please report it responsibly:

1. Do NOT open a public issue
2. Email security concerns to the maintainer via GitHub
3. Include steps to reproduce if possible

We will respond within 48 hours and work with you to resolve the issue.

## Security Considerations

Lightning runs LLM-to-LLM dialogues locally via configured API endpoints. API keys are stored in environment variables or local config. The Electron app uses context isolation for renderer processes. Conversation data stays local. Be aware that LLM outputs are displayed as-is -- do not use in contexts where untrusted model output could be executed.
