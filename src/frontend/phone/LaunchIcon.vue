<script setup lang="ts">
import type { HandsetApp } from './launcher';
import openAiMark from '../../../assets/openai-mark.svg?inline';
import { storeIcon } from './store-icons';

defineProps<{ app: HandsetApp; date: number; weekday: string }>();
</script>

<template>
  <span class="hs-app-icon" :data-symbol="app" aria-hidden="true">
    <span v-if="app === 'worldcalendar'" class="hs-live-date"><small>{{ weekday }}</small><strong>{{ date }}</strong></span>
    <img v-else-if="app === 'chatgpt'" :src="openAiMark" alt="" draggable="false" />
    <img v-else-if="app === 'appstore' || app === 'radio' || app === 'snapbook' || app === 'tiktok'"
      :src="storeIcon(app)" alt="" draggable="false" />
    <svg v-else viewBox="0 0 56 56" fill="currentColor" stroke-linecap="round" stroke-linejoin="round" focusable="false">
      <g v-if="app === 'worldmessages'">
        <path d="M28 10C17 10 8 17.1 8 26c0 5.6 3 10.1 8 13.2-.3 2.7-1.7 5.2-3.9 7.5 4.9-.6 8.7-2.3 11.3-4.9 1.5.3 3.1.4 4.6.4 11.2 0 20-7.2 20-16.2S39.2 10 28 10Z"/>
        <g fill="#15b782"><circle v-for="x in [20,28,36]" :key="x" :cx="x" cy="26.5" r="2.3"/></g>
      </g>
      <g v-else-if="app === 'notifications'">
        <path d="M16.3 24.3c0-5.6 3.4-10.1 8.4-11.6V11a3.3 3.3 0 0 1 6.6 0v1.7c5 1.5 8.4 6 8.4 11.6 0 8.9 4.8 9.3 4.8 12.4 0 1.6-1.1 2.8-3 2.8h-27c-1.9 0-3-1.2-3-2.8 0-3.1 4.8-3.5 4.8-12.4Z"/>
        <path d="M23.4 42.5a4.7 4.7 0 0 0 9.2 0Z"/>
      </g>
      <g v-else-if="app === 'appie'">
        <rect x="9" y="10" width="38" height="23" rx="5" fill="#ffbe57"/>
        <rect x="9" y="15" width="38" height="24" rx="5" fill="#ef677e"/>
        <rect x="9" y="20" width="38" height="23" rx="5" fill="#5ec6ff"/>
        <path d="M7.5 26h11c4.8 0 3.1 5.3 9.5 5.3s4.7-5.3 9.5-5.3h11v13.5a6.5 6.5 0 0 1-6.5 6.5H14a6.5 6.5 0 0 1-6.5-6.5Z" fill="#e7f1ff"/>
        <path d="M22 37h12" stroke="#45526a" stroke-width="2.2"/>
      </g>
      <g v-else-if="app === 'cityevents'">
        <rect x="5" y="10" width="46" height="37" rx="9" fill="#f3aa50"/><path d="M12 20h32v6a4 4 0 0 0 0 8v6H12v-6a4 4 0 0 0 0-8z" fill="#fff4d8"/><path d="M31 22v16M17 26h9m-9 6h7" stroke="#ad442c" stroke-width="2" fill="none"/>
      </g>
      <g v-else-if="app === 'mail'">
        <rect x="7.5" y="13" width="41" height="30" rx="5"/>
        <path d="m8.5 16.5 16.2 13a5 5 0 0 0 6.6 0l16.2-13M9.5 41l12.2-11.4m24.8 11.4L34.3 29.6" fill="none" stroke="#2487ea" stroke-width="2.1"/>
      </g>
      <g v-else-if="app === 'forum'">
        <path d="M10 12h11.6l25 32H35L10 12Zm5.6 2.7 20.8 26.6H41L20.2 14.7Z" fill-rule="evenodd"/>
        <path d="m11.5 44 13.4-15.3 2.4 2.2L15.8 44Zm17.1-19.7L39.3 12h4.4L30.9 26.6Z"/>
        <circle cx="46" cy="9" r="3" fill="#64e3d4"/>
      </g>
      <g v-else-if="app === 'worldshop'">
        <path d="M13.7 19.5h28.6l3.4 21a5 5 0 0 1-5 5.8H15.3a5 5 0 0 1-5-5.8Z"/>
        <path d="M20.5 20v-3a7.5 7.5 0 0 1 15 0v3" fill="none" stroke="currentColor" stroke-width="3.5"/>
        <path d="M20 29c1.1 9 14.9 9 16 0" fill="none" stroke="#f37a46" stroke-width="3"/>
      </g>
      <g v-else-if="app === 'worlddelivery'">
        <path d="M10 27h36c0 8-7.2 14.5-13 15.4H23c-5.8-.9-13-7.4-13-15.4Z" fill="#493125"/>
        <g stroke="#493125" stroke-width="3.2" fill="none">
          <path d="M9 24h38M18 19l15-9m-5 9 16-7M23 44h10"/>
        </g>
        <path d="M17 31q2.4 4.7 8 6" fill="none" stroke="#ffd860" stroke-width="2.3"/>
      </g>
      <g v-else-if="app === 'music'">
        <path d="M20 15.6a3.4 3.4 0 0 1 2.6-3.4l17.9-3.7c1.9-.4 3.1.5 3.1 2.4v25c0 5.1-3.8 7.6-8.9 7.6-7 0-7.1-9.5-.3-10.6l5.4-1.3V18.4l-16 3.3v18c0 4.8-4 7.4-8.5 7.4-7.4 0-7.6-9.4-.8-10.8l5.5-1.2Z"/>
      </g>
      <g v-else-if="app === 'worldtaxi'">
        <path d="M15 25l3.2-10.2c.5-1.6 2-2.7 3.7-2.7h12.2c1.7 0 3.2 1.1 3.7 2.7L41 25l3 4v11a3 3 0 0 1-3 3h-2a3 3 0 0 1-3-3v-1H20v1a3 3 0 0 1-3 3h-2a3 3 0 0 1-3-3V29Z" fill="#101d2e"/>
        <path d="M20.7 16h14.6l2.6 9H18.1Z" fill="#acdfd3"/>
        <path d="M24 10h8" fill="none" stroke="#fff4ca" stroke-width="4"/>
        <path d="M17 31h5m12 0h5" fill="none" stroke="#ffc057" stroke-width="3.5"/>
      </g>
      <g v-else-if="app === 'worldstock'" fill="none">
        <path d="M15 11v34m13-34v34m13-34v34" stroke="#fff" opacity=".18" stroke-width=".8"/>
        <path d="m3 39 10-11 7 6 12-16 9 6 12-13" stroke="#80f2d0" stroke-width="3.4"/>
        <circle cx="32" cy="18" r="3.7" fill="white"/>
      </g>
      <g v-else-if="app === 'twiitch'">
        <path d="M11 10h34v26L35 45h-8l-7 5v-5h-9Z"/>
        <path d="M16 15h24v18l-7 7H16Z" fill="#7549ea"/>
        <path d="M23 21v10m9-10v10" stroke="white" stroke-width="3.3"/>
      </g>
      <g v-else-if="app === 'peek'" fill="none">
        <rect x="15" y="7" width="26" height="42" rx="6" stroke="currentColor" stroke-width="2.7"/>
        <path d="M24 11h8m-7 33h6" stroke="currentColor" stroke-width="2"/>
        <path d="M9 28q19-23 38 0-19 23-38 0Z" fill="#fff" stroke="#479cba" stroke-width="2"/>
        <circle cx="28" cy="28" r="7" fill="#247898"/><circle cx="31" cy="25" r="2" fill="white"/>
      </g>
      <g v-else-if="app === 'settings'">
        <g fill="none" stroke="#324357">
          <circle cx="28" cy="28" r="18.4" stroke-width="4" stroke-dasharray="1 4.78"/>
          <circle cx="28" cy="28" r="15.6" stroke-width="2.8"/>
          <circle cx="28" cy="28" r="7" stroke-width="3.4"/>
          <path d="M28 19v-5m-8 18-4 2m20-2 4 2" stroke-width="4.5"/>
        </g>
      </g>
      <g v-else fill="none" stroke="currentColor" stroke-width="3">
        <path v-if="app === 'code'" d="m20 17-11 11 11 11m16-22 11 11-11 11M32 11l-8 34"/>
        <path v-else-if="app === 'law'" d="M28 10v33m-10 1h20M11 17l17-3 17 3M15 17 8 33h14Zm26 0-7 16h14ZM9 33q6 7 12 0m14 0q6 7 12 0"/>
        <path v-else-if="app === 'lit'" d="M10 14q9-3 18 3 9-6 18-3v28q-9-3-18 3-9-6-18-3ZM28 17v28M16 22l6 1m12 0 6-1m-24 7 6 1"/>
        <path v-else-if="app === 'math'" d="M12 17h32M10 23q2-6 7-6m5 1c0 7 0 20-6 23m18-23v18q0 8 9 4"/>
        <path v-else-if="app === 'psych'" d="M20 44v-6a16 16 0 1 1 22-13l4 7h-6v6h-9v6M28 19c-4-6-11 0-7 5l7 7 7-7c4-5-3-11-7-5Z"/>
        <path v-else-if="app === 'bio'" d="M15 9c1 19 25 18 26 38M41 9C40 28 16 28 15 47m2-33h22M20 21h16M20 35h16M17 42h22"/>
        <path v-else-if="app === 'econ'" d="M13 45V33h6v12Zm12 0V23h6v22Zm12 0V12h6v33Z"/>
        <path v-else-if="app === 'design'" d="m11 45 3-11 22-22 8 8-22 22ZM31 17l8 8M17 32l6 6m-7 8h29"/>
      </g>
    </svg>
  </span>
</template>
