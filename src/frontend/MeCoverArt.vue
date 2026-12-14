<script setup lang="ts">
import { useId } from 'vue';
const uid = useId();
</script>

<template>
  <!-- One continuous illustrated endpaper; the station and the sky are decorative. -->
  <div class="me-scenery" aria-hidden="true">
    <svg class="me-sky" viewBox="0 0 480 480" fill="none">
      <g stroke="currentColor" stroke-width=".8">
        <circle cx="240" cy="240" r="209" opacity=".43" />
        <circle cx="240" cy="240" r="216" stroke-dasharray="1 7.48" stroke-width="3" opacity=".42" />
        <circle cx="240" cy="240" r="166" stroke-dasharray="2 5" opacity=".35" />
        <ellipse cx="240" cy="240" rx="281" ry="87" transform="rotate(-34 240 240)" opacity=".67" />
        <path d="m48 182 54-45 35 19 27-51 69-24 97 28 21 73" opacity=".6" />
      </g>
      <g fill="currentColor">
        <path d="M0-13Q1-1 10 0 1 1 0 13-1 1-10 0-1-1 0-13Z" transform="translate(102 137)" />
        <path d="M0-19Q1-2 13 0 1 2 0 19-1 2-13 0-1-2 0-19Z" transform="translate(394 99)" />
        <path d="M0-11Q1-1 9 0 1 1 0 11-1 1-9 0-1-1 0-11Z" transform="translate(69 358)" />
        <circle cx="48" cy="182" r="2" /><circle cx="137" cy="156" r="2.5" />
        <circle cx="164" cy="105" r="3" /><circle cx="233" cy="81" r="2" />
        <circle cx="330" cy="109" r="3" /><circle cx="351" cy="182" r="2" />
        <circle cx="119" cy="47" r="1.8" /><circle cx="186" cy="55" r="1.4" />
        <circle cx="426" cy="245" r="2" /><circle cx="453" cy="90" r="1.5" />
      </g>
    </svg>
    <svg class="me-town" viewBox="0 0 600 240" preserveAspectRatio="xMidYMax meet">
      <defs>
        <pattern :id="uid + '-windows'" x="0" y="0" width="46" height="30" patternUnits="userSpaceOnUse">
          <path d="M3 3h5m2 0h4m15 0h2m9 9h3M3 12h12M17 22h6m10 0h6" stroke="#ffdeac" stroke-width="2.5" />
          <path d="M3 22h7M21 12h7m-8-9h4m9 0h6" stroke="#dbe0ff" stroke-width="2" />
        </pattern>
        <g :id="uid + '-car'">
          <path d="M0 18V6q0-6 6-6h64q6 0 6 6v12Z" fill="#253551" />
          <path d="M3 10V5h5v5Zm8 0V5h12v5Zm15 0V5h7v5Zm10 0V5h14v5Zm17 0V5h8v5Zm11 0V5h8v5Z" fill="#ffe5ac" />
          <path d="M1 14h74" stroke="#cf8778" stroke-width="2" />
        </g>
      </defs>
      <path fill="#596183" d="M0 134V91h22V63h30v8h10v34h22V80h21v11h45V63h27v35h11V56h35v16h14v18h24V53h8V41h13v12h12v45h36V77h17V43h55v59h31V67h12V55h23v31h18V45h26v34h18V54h33v44h9V67h28v67Z" opacity=".86" />
      <g fill="none" stroke="#50597b" stroke-linejoin="round">
        <path d="M114 109Q137 79 138 11q1 68 24 98m-37-5q13-40 26 0M132 38h12m-18 30h24" stroke-width="3" />
        <path d="M138 10V0m-5 39 11 14h-13l16 14m-4-29-11 15 19 31h-26l18-28" />
        <path d="M125 66h26v5h-26zm7-29h12v3h-12z" fill="#e2a891" />
      </g>
      <g fill="#34405e"><path :id="uid + '-roof'" d="M0 175V70h30v27h10v-6h24v34h14V88h24v35h25v-20h31V80h9v-8h19v8h9v40h24v-10h20V78h8v-7h17v7h7v41h19v-16h28V84h27v27h24V72h25v35h39V94h29v32h18V90h47v23h16V87h19V61h38v114Z" /></g>
      <use :href="'#' + uid + '-roof'" :fill="'url(#' + uid + '-windows)'" opacity=".4" />
      <path d="M0 105h27m15-5h19m22 2h16m63-16h29m-17 14h9m63-15h21m62 11h12m34-13h14m95 13h28m52 4h13m-8-17h25" stroke="#efcca0" stroke-width="2.5" stroke-dasharray="5 3" />
      <g fill="none" stroke="#273652">
        <path d="M0 115h600M0 101q66 6 117 0 68 9 137 0 69 9 137 0 68 8 137 0 35 4 72 4" />
        <path d="M117 97v49m137-49v49m137-49v49m137-49v49" stroke-width="2" />
        <path d="M117 102l11 13h-22m148-13 11 13h-22m148-13 11 13h-22m148-13 11 13h-22" />
      </g>
      <g class="me-train">
        <use :href="'#' + uid + '-car'" x="0" y="123" />
        <use :href="'#' + uid + '-car'" x="78" y="123" />
        <use :href="'#' + uid + '-car'" x="156" y="123" />
        <path d="m102 123 7-7h13l-7 7" stroke="#23314e" stroke-width="2" fill="none" />
        <circle cx="230" cy="136" r="2.5" fill="#fff5c1" />
      </g>
      <path d="M0 141h600v10H0zM45 151h23v42H45zm135 0h23v42h-23zm135 0h23v42h-23zm135 0h23v42h-23zm135 0h15v42h-15z" fill="#182640" />
      <path d="M0 143h600" stroke="#526483" stroke-width="2" />
      <path fill="#25314d" d="M0 240v-65h9l21-12 17 12v4h19v-14h25v5h12v7h28v-13h39v13h38v-18h33v13h26v11h34v-14h22v9h34v-10h33v8h23v-11h41v10h18v13h20v-23h46v8h29v-9h22v-25h31v101Z" />
      <path d="M0 184h600v56H0z" fill="#192842" />
      <path d="M0 182h70m23 0h54m12 0h58m8 0h78m38 0h91m3 0h127m8 0h20" stroke="#f2c488" stroke-width="2" stroke-dasharray="4 8 12 3 5 2" />
      <path d="M12 191h98m54 0h52m56 0h128m45 0h126m-10 9h-29m-473 0h67m29 7h29m-152 5h33m38 10h19m-81 5h32" stroke="#b0bdd8" opacity=".36" stroke-width="2" stroke-dasharray="14 3 18 7" />
      <path d="M35 191h25m75 0h22m-29 7h31m-119 3h12m73 5h22m-13 8h24m-122 1h19" stroke="#e2c3a5" stroke-width="2" opacity=".65" />
    </svg>
  </div>
</template>
