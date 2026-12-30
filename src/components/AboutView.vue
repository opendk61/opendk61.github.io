<script lang="ts" setup>
import PanelSection from './PanelSection.vue'

const REPOSITORIES = [
  {name: 'Firmware', url: 'https://github.com/opendk61/firmware'},
  {name: 'Editor', url: 'https://github.com/opendk61/opendk61.github.io'},
]

const mit = (copyright: string) => `The MIT License (MIT)

${copyright}

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.`

// These licenses ask for their text to come along with the built firmware and the built editor
const LIBRARIES = [
  {
    name: 'Raspberry Pi Pico SDK', use: 'firmware', license: 'BSD 3-Clause',
    text: `Copyright 2020 (c) 2020 Raspberry Pi (Trading) Ltd.

Redistribution and use in source and binary forms, with or without modification, are permitted provided that the following conditions are met:

1. Redistributions of source code must retain the above copyright notice, this list of conditions and the following disclaimer.

2. Redistributions in binary form must reproduce the above copyright notice, this list of conditions and the following disclaimer in the documentation and/or other materials provided with the distribution.

3. Neither the name of the copyright holder nor the names of its contributors may be used to endorse or promote products derived from this software without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.`,
  },
  {name: 'TinyUSB', use: 'firmware', license: 'MIT', text: mit('Copyright (c) 2018, hathach (tinyusb.org)')},
  {name: 'Vue', use: 'editor', license: 'MIT', text: mit('Copyright (c) 2018-present, Yuxi (Evan) You')},
]
</script>

<template>
  <main class="text about">
    <PanelSection title="About">
      <p>OpenDK61 is a custom firmware for the Crumar DK61, a MIDI organ controller, and the editor that goes with it.
        The firmware is written from scratch and replaces the original one on the device. You can go back to the original
        at any time.</p>
      <p><strong>Built with AI, tested by hand.</strong> I tested the whole system and checked the general workflow, but
        let Claude write the code. What I could not test is listed below. This is still a hobby project.</p>
      <p><strong>Still at home with VB3.</strong> Crumar designed the DK61 for VB3, the organ software by
        <a href="https://www.genuinesoundware.com/?a=showproduct&amp;b=44" rel="noopener" target="_blank">Genuine
          Soundware</a>. With the default settings, this firmware sends the control numbers printed on the panel, so VB3
        should work just as it did with the original. If you have changed the assignments, the revert button of each section in the
        <a href="#mode">Mode tab</a> brings Crumar's back.</p>
      <p><strong>Not affiliated with Crumar.</strong> This is an independent project. Crumar did not make, check or
        approve this firmware and cannot help with it, so please ask on GitHub instead, see the links below. Crumar and
        DK61 are names of their respective owner and are only used here to say which device this is for.</p>
      <p><strong>At your own risk.</strong> You install this firmware on your own responsibility. There is no warranty,
        and nobody here is liable if your device stops working, gets damaged or loses its settings. It may also affect
        the warranty of your device.</p>
    </PanelSection>

    <PanelSection title="What it can do">
      <ul>
        <li><strong>Free MIDI mapping.</strong> The drawbars, the knobs and most buttons can each have a control number
          and channel of their own. The buttons can work as toggle or momentary.</li>
        <li><strong>Octaves on the keyboard.</strong> SHIFT + B4 goes down, SHIFT + D5 goes up, SHIFT + C5 goes back to
          normal.</li>
        <li><strong>Adjustable fixed velocity.</strong> With velocity off, every note plays at the same velocity, and you
          can choose which one.</li>
        <li><strong>Split keyboard.</strong> The lower keys can have a channel, octave and key mode of their own.</li>
        <li><strong>Four presets.</strong> They are stored in the DK61. SHIFT and one of the four percussion buttons loads
          one. You can also save them as files.</li>
        <li><strong>Your own velocity curve.</strong> You can shape it in the <a href="#config">Config tab</a>.</li>
        <li><strong>Lights.</strong> You can dim them and switch off the animation of the rotary button.</li>
      </ul>
    </PanelSection>

    <PanelSection title="Still to do">
      <p>I could not test these three things yet, because I do not have the hardware for them:</p>
      <ul>
        <li><strong>5-pin MIDI output</strong> connected to another device.</li>
        <li><strong>Sustain pedal.</strong></li>
        <li><strong>Windows and Linux:</strong> copying the firmware to the DK61 and opening this editor.</li>
      </ul>
      <p>If you try one of them, please <a href="https://github.com/opendk61/firmware/issues" rel="noopener"
                                           target="_blank">tell me on GitHub</a> whether it works.</p>
    </PanelSection>

    <PanelSection title="How the controller works">
      <p>Inside the DK61 is an RP2040, the same chip as on a Raspberry Pi Pico. It makes no sound itself. It reads the
        keys, buttons and drawbars and sends MIDI over USB and the 5-pin socket.</p>
      <ul>
        <li><strong>Two cores.</strong> One core only reads the hardware, at a steady pace: every key about 7,800 times
          per second. The other one does the rest: notes, MIDI, settings and this editor. So nothing disturbs the timing
          of the keys.</li>
        <li><strong>Few pins, many keys.</strong> The keys are wired as a matrix and read column by column. Shift
          registers collect the contacts and pass them to the chip one after the other.</li>
        <li><strong>Settings.</strong> They are stored in the DK61, not in your browser. The editor talks to it with
          MIDI SysEx messages.</li>
        <li><strong>Bootloader.</strong> A small program that is built into the chip and cannot be overwritten. When it
          runs, the DK61 shows up as a USB drive named RPI-RP2. Copy a firmware file (.uf2) onto it, and the chip
          installs it and restarts.</li>
      </ul>
      <p>That is why you can usually recover from a broken firmware. Hold SHIFT and press MANUAL, or hold SHIFT while
        plugging in. If the firmware does not even get that far, there is a BOOT button on the circuit board inside: hold
        it while plugging in. The <a href="#install">Install tab</a> has the steps, also for going back to the
        original.</p>
      <p><strong>Careful with fast chargers.</strong> Without a computer, over the 5-pin socket, the DK61 needs a 5 V USB
        power supply. <a href="https://lnx.crumar.it/help/knowledgebase.php?article=51" rel="noopener" target="_blank">Crumar
          warns</a> that some cheap fast chargers can put out voltages that may damage it. Poor chargers can also cause
        hanging notes, missing notes or restarts.</p>
    </PanelSection>

    <PanelSection title="Source code and license">
      <ul>
        <li v-for="repository in REPOSITORIES" :key="repository.name">
          {{ repository.name }}:
          <a :href="repository.url" rel="noopener" target="_blank">{{ repository.url }}</a>
        </li>
      </ul>
      <p>The firmware and this editor are open source under the MIT license. You may use, change, share and even sell
        them, as long as you keep the copyright and license notice. They come without any warranty.</p>
      <p>They are built with these libraries, which keep their own licenses:</p>
      <details v-for="library in LIBRARIES" :key="library.name">
        <summary>{{ library.name }} ({{ library.use }}), {{ library.license }}</summary>
        <p class="license">{{ library.text }}</p>
      </details>
    </PanelSection>
  </main>
</template>

<style scoped>
.about p, .about ul, .about details {
    margin: 0 0 16px;
}

.about ul {
    display: grid;
    gap: 8px;
    padding-left: 24px;
}

.about summary {
    cursor: pointer;
}

.about .license {
    margin: 8px 0 0;
    color: var(--muted);
    font-size: var(--small);
    white-space: pre-line;
}
</style>
