<script setup lang="ts">
import backdrop from '../../assets/backgrounds/aquarium-day.webp?inline';
</script>

<template>
  <g>
    <defs>
      <linearGradient id="sa-table" x2=".14" y2="1"><stop stop-color="#e6cb9f"/><stop offset=".35" stop-color="#be885b"/><stop offset="1" stop-color="#664055"/></linearGradient>
      <linearGradient id="sa-blue" x2=".24" y2="1">
        <stop stop-color="#bdfff6"/><stop offset=".2" stop-color="#50f2ed"/><stop offset=".54" stop-color="#0ea7f5"/><stop offset=".84" stop-color="#2261d4"/><stop offset="1" stop-color="#4925a4"/>
      </linearGradient>
      <linearGradient id="sa-highlight" x1="0" x2="1">
        <stop stop-color="#dffdff" stop-opacity="0"/><stop offset=".12" stop-color="#efffff" stop-opacity=".73"/><stop offset=".29" stop-color="#eefcfa" stop-opacity="0"/>
        <stop offset=".8" stop-color="#efffff" stop-opacity=".03"/><stop offset="1" stop-color="#edffff" stop-opacity=".65"/>
      </linearGradient>
      <radialGradient id="sa-seal" cx=".38" cy=".26" r=".71"><stop stop-color="#fffff4"/><stop offset=".65" stop-color="#fffae9"/><stop offset="1" stop-color="#d8bfd4"/></radialGradient>
    </defs>
    <rect width="900" height="560" fill="url(#sa-lagoon)"/>
    <image :href="backdrop" width="900" height="560" preserveAspectRatio="xMidYMid slice"/>
    <path d="M0 0H900V560H0Z" fill="#002756" opacity=".27"/>
    <g class="aq-rays" opacity=".64"><use href="#sa-rays"/></g>
    <path d="M0 340L900 302V560H0Z" fill="url(#sa-table)" stroke="#f4e8c3" stroke-width="4"/>
    <path d="M-10 414L870 349M-10 465L928 392M-16 522L929 462" stroke-width="3" stroke="#623347" opacity=".3"/>
    <ellipse cx="451" cy="432" rx="269" ry="39" fill="#514159" opacity=".38"/>
    <g transform="translate(313 242)">
      <ellipse cy="165" rx="114" ry="27" fill="#164b70"/>
      <ellipse cy="159" rx="114" ry="26" fill="#5599a5" stroke="#dafff6" stroke-width="2"/>
      <path d="M-88 -112Q-5 -141 88 -112L68 143Q1 178 -68 143Z" fill="#aff6ff" fill-opacity=".43" stroke="#e5fff8" stroke-width="5"/>
      <path d="M-81 -86Q-6 -68 81 -86L62 135Q0 166 -62 135Z" fill="url(#sa-blue)"/>
      <ellipse cy="-86" rx="81" ry="17" fill="#b3fafd" stroke="#eaffff" stroke-width="2"/>
      <path d="M-35 91L48 -169L105 -182" fill="none" stroke="#dd8a75" stroke-width="12" stroke-linejoin="round" stroke-linecap="round"/>
      <path d="M-35 91L48 -169L105 -182" fill="none" stroke="#fff1df" stroke-width="12" stroke-dasharray="10 11"/>
      <path d="M-70 -65L65 -61L62 123H-58Z" fill="url(#sa-blue)" opacity=".76"/>
      <g fill="#e6ffff" stroke="#efffff" stroke-width="2" fill-opacity=".46">
        <rect v-for="(p,i) in ['translate(-57 -100) rotate(15)','translate(6 -83) rotate(-12)','translate(-32 -53) rotate(-21)','translate(-66 -19) rotate(22)','translate(31 -23) rotate(14)']" :key="i" :transform="p" width="43" height="42" rx="9"/>
      </g>
      <path d="M-88 -112Q-5 -141 88 -112L68 143Q1 178 -68 143Z" fill="url(#sa-highlight)"/>
      <ellipse cy="-112" rx="88" ry="19" stroke="#faffff" stroke-width="4" fill="none"/>
      <g class="aq-bubbles" fill="#f4ffff" fill-opacity=".21" stroke="#e1fefa" stroke-width="1.5">
        <circle v-for="i in 35" :key="i" :cx="(i*41%107)-54" :cy="(i*97%177)-51" :r="1+i%6"/>
      </g>
      <path d="M-57 87L-66 -55M53 130L60 65" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".82"/>
      <g transform="translate(-66 -97) rotate(-18) scale(.88 1)">
        <circle r="55" fill="#ffd445" stroke="#f89a29" stroke-width="5"/>
        <circle r="49" fill="#fff7c9"/>
        <path v-for="n in 9" :key="n" :transform="'rotate('+n*40+')'" d="M-2 -5L-13 -42Q0 -47 13 -42L2 -5Z" fill="#ffb733"/>
        <path d="M-27 -25Q-17 -39 3 -39M9 34Q27 30 31 18" fill="none" stroke="#ffef97" stroke-width="4"/>
      </g>
    </g>
    <g transform="translate(551 330)">
      <ellipse cy="82" rx="157" ry="42" fill="#7d789d"/>
      <ellipse cy="74" rx="165" ry="44" fill="#eef5fb" stroke="#f7fdff" stroke-width="4"/>
      <ellipse cy="74" rx="149" ry="37" fill="#addfef" stroke="#5297bc" stroke-width="2"/>
      <ellipse cy="70" rx="115" ry="30" fill="#407fa8"/>
      <path d="M61 37Q95 21 105 -17C110 -35 138 -38 128 -9Q156 -27 162 -11C168 9 135 40 104 53Z" fill="url(#sa-seal)"/>
      <path d="M-111 42Q-115 -5 -80 -34Q-52 -79 24 -63Q93 -54 108 22Q119 73 52 78Q-39 91 -91 69Q-107 61 -111 42Z" fill="url(#sa-seal)"/>
      <path d="M-86 44Q-138 18 -130 55Q-125 76 -87 64M52 39Q38 55 41 76Q67 102 86 78Q98 63 81 49" fill="url(#sa-seal)" stroke="#eedecf" stroke-width="2"/>
      <g transform="translate(-33 4) rotate(-7)">
        <ellipse cx="-48" cy="19" rx="12" ry="7" fill="#ffb9b2"/><ellipse cx="48" cy="19" rx="12" ry="7" fill="#ffb9b2"/>
        <circle cx="-37" r="8.5" fill="#33223a"/><circle cx="37" r="8.5" fill="#33223a"/>
        <circle cx="-39" cy="-3" r="2.8" fill="white"/><circle cx="35" cy="-3" r="2.8" fill="white"/>
        <ellipse cy="20" rx="25" ry="17" fill="white"/>
        <path d="M-8 12Q0 5 8 12Q4 20 0 19Q-3 20 -8 12Z" fill="#372338"/>
        <path d="M-12 22Q-7 33 0 20Q9 31 13 22M-18 19L-39 16M-20 23L-40 25M-16 27L-35 34M18 19L39 16M20 23L40 25M16 27L35 34" fill="none" stroke="#654458" stroke-linecap="round" stroke-width="2.4"/>
      </g>
      <path d="M-25 -62Q-39 -82 -12 -89Q-10 -101 -21 -105Q19 -111 24 -85Q45 -82 35 -63Q6 -52 -25 -62Z" fill="#fffdf3"/>
      <path d="M16 -87Q43 -113 67 -84Q37 -78 16 -87ZM16 -87Q9 -120 49 -122Q41 -90 16 -87Z" fill="#4db38a" stroke="#317869" stroke-width="2"/>
      <circle cx="13" cy="-92" r="16" fill="#de5162"/><circle cx="8" cy="-99" r="4" fill="#ffe5c7"/>
    </g>
  </g>
</template>
