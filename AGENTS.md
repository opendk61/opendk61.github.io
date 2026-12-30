# AGENTS.md

Web editor for the custom firmware of the Crumar DK61. Vue 3, TypeScript, Vite. It talks to the device with SysEx over
Web MIDI.

The firmware is a separate repository, usually checked out next to this one as `../firmware`. The protocol is described
and maintained there, in `docs/protocol.md`.

## Language

Write everything in English: the user interface, code, identifiers, comments, tests, commit messages and documentation.

## Commands

```bash
npm run dev     # local server
npm run build   # type check and build
npm test        # unit tests
```
