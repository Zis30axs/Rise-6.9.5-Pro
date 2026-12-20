<script lang="ts">
// Generate the three fixed star fields once, not individual elements or a canvas per frame.
function field(seed: number, count: number) {
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  return Array.from({ length: count }, () => 'M' + Math.floor(next() * 1000) + ' ' + Math.floor(next() * 720) + 'h.1').join('');
}
let sky: { dust: string; lights: string; gold: string } | undefined;
</script>

<script setup lang="ts">
defineProps<{ bearing: number }>();
const { dust, lights, gold } = sky ??= { dust: field(41, 560), lights: field(32, 130), gold: field(67, 50) };
</script>

<template>
  <div class="tn-sky" aria-hidden="true">
    <svg viewBox="0 0 1000 720" preserveAspectRatio="xMidYMid slice" fill="none">
      <g stroke-linecap="round">
        <path :d="dust" stroke="#afddff" stroke-width="1.7" opacity=".52"/>
        <path :d="lights" stroke="#e4f9ff" stroke-width="2.3" opacity=".84"/>
        <path :d="gold" stroke="#ffdfac" stroke-width="3"/>
      </g>
      <path d="M44 168 86 148 139 173 172 130 235 123 256 86M714 174 770 140 838 148 852 110 924 64M46 428 98 397 135 402 186 370M829 425 874 370 908 379 968 316" stroke="#a2c8ed" opacity=".32"/>
      <path d="M44 168h.1M86 148h.1M139 173h.1M172 130h.1M235 123h.1M256 86h.1M714 174h.1M770 140h.1M838 148h.1M852 110h.1M924 64h.1M46 428h.1M98 397h.1M135 402h.1M186 370h.1M829 425h.1M874 370h.1M908 379h.1M968 316h.1" stroke="#d3ebff" stroke-linecap="round" stroke-width="4"/>
      <path d="M139 159q1 13 12 14-11 1-12 14-1-13-12-14 11-1 12-14M852 96q1 13 12 14-11 1-12 14-1-13-12-14 11-1 12-14M874 358l2 10 9 2-9 2-2 10-2-10-9-2 9-2ZM98 387l2 8 7 2-7 2-2 8-2-8-7-2 7-2Z" fill="#fff1cc"/>
      <path fill="#c6ffff" opacity=".6" d="M162 317 322 203 168 316 158 325ZM660 245 742 190 661 247 655 253ZM690 508 782 440 692 509Z"/>
    </svg>
    <svg class="tn-dial" viewBox="-340 -340 680 680" fill="none" stroke="currentColor">
      <circle r="327" opacity=".53"/><circle r="310" opacity=".58"/>
      <circle r="320" stroke-width="6" stroke-dasharray="1 7.38" opacity=".58"/>
      <circle r="319" stroke-width="13" stroke-dasharray="1.5 82.01"/>
      <circle r="239" stroke-dasharray="2 7" opacity=".55"/>
      <circle r="166" opacity=".29"/>
      <ellipse rx="308" ry="148" transform="rotate(-32)" opacity=".33"/>
      <ellipse rx="308" ry="148" transform="rotate(32)" opacity=".33"/>
      <path d="M-332 0H332M0-332V332M-218-218 218 218M-218 218 218-218" stroke-dasharray="4 6" opacity=".42"/>
      <path d="M-327 0-310-6-293 0-310 6ZM327 0 310-6 293 0 310 6ZM0-327-6-310 0-293 6-310ZM0 327-6 310 0 293 6 310Z" fill="currentColor"/>
      <g stroke="#fee3ab">
        <circle r="72" stroke-dasharray="1 6.54" stroke-width="4"/>
        <circle r="62" opacity=".55"/>
        <circle r="34" opacity=".75"/>
        <path d="M-44-44 0-14 44-44 14 0 44 44 0 14-44 44-14 0Z" fill="#b5d6db" fill-opacity=".14"/>
        <path d="M0-82 10-10 64 0 10 10 0 82-10 10-64 0-10-10Z" fill="#13283d"/>
        <path d="M0 0V-82L10-10ZM0 0H64L10 10ZM0 0V82L-10 10ZM0 0H-64L-10-10Z" fill="#f5d796"/>
        <g class="tn-pointer" :style="{ transform: 'rotate(' + bearing + 'deg)' }">
          <path d="M0-105 9-70 0-77-9-70Z" fill="#fff1b8"/>
          <path d="M0-78V58" stroke-width="2"/>
          <circle cy="57" r="4" fill="#173252"/>
        </g>
        <circle r="5" fill="#fffce7"/>
      </g>
    </svg>
    <svg class="tn-horizon" viewBox="0 0 1000 180" preserveAspectRatio="none">
      <path fill="#426388" d="m0 33 69 14 36 17 27-4 64 20 58-17 46 20 34-5 30 14 44-17 32 6 21-3 59 16 116-41 37 14 24-3 29 15 78-25 29 6 73-24 28 3 66-27v170H0Z"/>
      <path fill="#233e61" d="m0 56 76 19 57-6 116 45 42-17 61 4 42-8 82 15 128-12 106-26 51 12 48-3 30-11 20 1 64-18 77-9v140H0Z"/>
      <path fill="#112844" d="M0 82h27V71h25v15h9V68h6V56h2v12h9v19h38v18h47V88h34v18h36v11h73V95h15v-8h6v8h18v13h18v-6h12v-7h22v14h37V91h28v9h88v-7h34V80h8v13h19V81h20v10h33V72h34v17h14V66h26v24h40V75h36v26h23V84h38V59h10V42h2v17h14v14h35V60h39v22h48V60h30v125H0Z"/>
      <path stroke="#ffd99b" stroke-width="3" stroke-dasharray="4 5 3 9 2 5 4 12" d="M0 92H119M69 80h9M0 114h330M307 102h36m41 0h13m12 17h200M557 98h30m17-8h15m10 7h220M679 79h18m10 0h15m140-11h15m7 14h98m-146 8h142"/>
      <path fill="#071424" d="m0 81 77 26 100 8 116 23 64-19 75-9 15-7 84-9 30 2 49 10 14 10 40 9 51-6 20-8 96-14 52 2 77-30v115H0Z"/>
      <g fill="#09192c" stroke="#142e49" stroke-width="2">
        <path d="M430 119V83h36v-9h68v7h30v36Z"/>
        <path d="M467 72a33 33 0 0 1 66 0Z"/>
        <path d="M495 71q-1-25 12-31l7 3q-8 6-9 28Z" fill="#355576"/>
        <path d="M461 72h78v5h-78Z"/>
        <path d="M452 79V55m-3 24V67h6v12M550 80V62"/>
      </g>
      <path fill="none" stroke="#fde1a9" d="M467 71a33 33 0 0 1 40-31M460 72h78M430 83h35m70-2h30"/>
      <path stroke="#ffcb80" stroke-width="8" stroke-dasharray="3 5" d="M438 91h23m11-6h58m11 4h16"/>
      <path fill="#050e1d" d="m0 103 58 16 97 19 104 11 166-33 102-17 79 10 100 20 153-19 141-15v85H0Z"/>
    </svg>
  </div>
</template>
