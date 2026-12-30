# OpenDK61 Editor

Web editor for [OpenDK61](https://github.com/opendk61/firmware), a custom firmware for the Crumar DK61, a MIDI organ
controller. Unofficial hobby project, not affiliated with Crumar.

**Open it: https://opendk61.github.io**

It runs in Chrome, Edge, Opera and Firefox on a computer. Safari, iPhone and iPad do not support Web MIDI. The Install
tab offers the [released versions of the firmware](https://github.com/opendk61/firmware/releases) and explains how to
install them, and how to go back to the original one.

The project is built with AI and tested by hand on a real DK61.

## Before you install

You can go back to Crumar's current firmware at any time with their updater. Crumar does not give a version number for the
firmware, though. If you want to keep exactly the one that is on your DK61 now, back it up first. The firmware repository
[explains how to do that on a Mac](https://github.com/opendk61/firmware#before-you-install).

## Run it yourself

```bash
npm install
npm run dev     # local server
npm run build   # type check and build
npm test        # unit tests
```

Vue 3, TypeScript and Vite. The editor talks to the DK61 with MIDI SysEx messages, which are described in
[docs/protocol.md](https://github.com/opendk61/firmware/blob/main/docs/protocol.md) of the firmware.

## License

MIT, see `LICENSE`. The About tab lists the libraries and their licenses.
