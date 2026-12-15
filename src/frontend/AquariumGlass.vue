<script setup lang="ts">
import { computed } from 'vue';
import { dayPhase } from '../runtime/day-phase';
import AquariumTerrace from './AquariumTerrace.vue';
import AquariumDessert from './AquariumDessert.vue';
const props = defineProps<{
  scene: 'lagoon' | 'jelly' | 'sky' | 'cafe' | 'bench' | 'guide';
  hour: number;
}>();
const lagoon = computed(() => ['lagoon', 'bench', 'guide'].includes(props.scene));

// Build the caustics and shoals once per exhibit. A clock tick never reshuffles the tank.
const noise = (n: number) => (Math.sin(n * 418.31 + 17.49) * 1589.4 % 1 + 1) % 1;
const transform = (x:number, y:number, a:number, size:number) =>
  'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') rotate(' + a.toFixed(1) + ') scale(' + size.toFixed(2) + ')';
const shoal = (n: number, offset: number) => Array.from({ length:n }, (_,i) => {
  const t = i / n, j = i + offset;
  return transform(590*t, 41*Math.sin(t*5.1) + (noise(j)-.5)*104*Math.sin(Math.PI*t),
    22*Math.cos(t*5.1) + 15*noise(j+50)-7, .32 + .65*noise(j+35));
});
const silver = shoal(46, 2), far = shoal(34, 97);
const glints = Array.from({ length: 65 }, (_,i) => {
  const x = Math.round(noise(i)*1100)-100, y = Math.round(noise(i+26)**2 * 90);
  return 'M' + x + ' ' + y + 'q29 -6 53 -1t52 -3q-24 11 -49 7t-56 -3Z';
});
const specks = Array.from({ length: 84 }, (_,i) => ({
  cx: Math.round(noise(i+246)*900), cy: Math.round(noise(i+312)*550), r: +(noise(i+486)*2.1+.45).toFixed(1),
}));
const medusae = [[660,96,-14,.54,.58],[66,260,-30,.86,.5],[258,448,25,.53,.6],[758,399,15,.76,.72],
  [341,60,-10,.39,.5],[599,314,12,.32,.53],[166,166,22,.62,.92],[750,232,-21,.84,.95],[436,209,-12,1.25,1]];
</script>

<template>
  <svg class="aq-world" viewBox="0 0 900 560" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
    <defs>
      <radialGradient id="sa-lagoon" cx=".47" cy="0" r=".85" gradientTransform="translate(0 -.05) scale(1 1.24)">
        <stop stop-color="#f2fff6"/><stop offset=".14" stop-color="#72f7fb"/><stop offset=".36" stop-color="#05a6d3"/>
        <stop offset=".64" stop-color="#05579a"/><stop offset=".85" stop-color="#02295e"/><stop offset="1" stop-color="#060e2e"/>
      </radialGradient>
      <linearGradient id="sa-shaft" x2=".15" y2="1">
        <stop stop-color="#efffff" stop-opacity=".76"/><stop offset=".54" stop-color="#c7fff5" stop-opacity=".18"/><stop offset="1" stop-color="#ccffff" stop-opacity="0"/>
      </linearGradient>
      <linearGradient id="sa-glass" x2=".92" y2=".22">
        <stop stop-color="#aaf4ff" stop-opacity=".34"/><stop offset=".07" stop-color="#dffaff" stop-opacity="0"/>
        <stop offset=".77" stop-color="#65baff" stop-opacity="0"/><stop offset=".9" stop-color="#beffff" stop-opacity=".15"/><stop offset="1" stop-color="#cff8ff" stop-opacity="0"/>
      </linearGradient>
      <linearGradient id="sa-ripple" x2="0" y2="1">
        <stop stop-color="#0074a7" stop-opacity=".95"/><stop offset=".44" stop-color="#1385a3" stop-opacity=".42"/><stop offset="1" stop-color="#9cfbff" stop-opacity="0"/>
      </linearGradient>
      <g id="sa-rays" fill="url(#sa-shaft)">
        <path opacity=".66" d="M256 0H367L-70 524H-196Z"/>
        <path opacity=".39" d="M314 0H391L171 401H25ZM356 0H408L270 500H80Z"/>
        <path opacity=".57" d="M423 0H454L392 550H280ZM477 0H493L642 550H573Z"/>
        <path opacity=".64" d="M545 0H571L886 520H753ZM610 0H680L1093 389H973Z"/>
        <path opacity=".26" d="M246 0H561L358 563H-30ZM536 0H636L966 488H745Z"/>
      </g>
      <g id="sa-surface">
        <rect width="900" height="126" fill="url(#sa-ripple)"/>
        <path :d="glints.join('')" fill="#ecfffb" opacity=".38"/>
        <g fill="none" stroke="#cffefa" stroke-linecap="round">
          <path d="M-20 16Q62 35 115 20T263 18T375 18T496 11T669 21T952 7M-40 46Q17 20 93 42T249 39T354 38T466 38T610 39T708 35T808 40T934 28" stroke-width="5" opacity=".34"/>
          <path d="M-20 55Q119 80 155 55T279 48T376 50T547 50T714 51T924 37M7 89Q90 65 190 78T360 70T524 68T697 70T897 70M84 35Q137 43 171 24M269 41Q262 16 284 13M485 45Q488 25 524 11M698 61C680 47 688 37 737 30" stroke-width="3" opacity=".31"/>
          <path d="M95 64Q140 51 179 61T309 58T434 54T580 47T738 62T895 52M207 94Q265 80 307 87T409 82M515 100Q573 84 640 90" opacity=".40"/>
        </g>
      </g>
      <template v-if="lagoon">
        <linearGradient id="sa-fish" x2="0" y2="1">
          <stop stop-color="#0a3d68"/><stop offset=".39" stop-color="#9adcef"/><stop offset=".64" stop-color="#e5fcf8"/><stop offset="1" stop-color="#4ab2e0"/>
        </linearGradient>
        <g id="sa-sardine">
          <path d="M-16 -5L-9 -1Q5 -7 17 0Q10 6 -9 1L-16 5L-13 0ZM-5 -2L-8 -6L1 -3Z" fill="url(#sa-fish)"/>
          <path d="M-10 .2Q-.5 2 9 0" fill="none" stroke="#f8ffff" stroke-width=".8"/>
          <circle cx="11" cy="-.4" r="1" fill="#0c526e"/>
        </g>
        <linearGradient id="sa-back" x1=".18" x2="1" y2=".8">
          <stop stop-color="#42bed3"/><stop offset=".26" stop-color="#102a59"/><stop offset=".7" stop-color="#0a2048"/><stop offset="1" stop-color="#2691bd"/>
        </linearGradient>
        <radialGradient id="sa-belly" cx=".33" cy=".37" r=".66">
          <stop stop-color="#effffc"/><stop offset=".22" stop-color="#c0eef5"/><stop offset=".56" stop-color="#79bcdb"/><stop offset=".79" stop-color="#408bb3"/><stop offset="1" stop-color="#134774"/>
        </radialGradient>
        <linearGradient id="sa-wing" x1=".16" y1=".26" x2=".81" y2=".81">
          <stop stop-color="#7bc4de"/><stop offset=".36" stop-color="#286e98"/><stop offset=".71" stop-color="#153d68"/><stop offset="1" stop-color="#081d43"/>
        </linearGradient>
        <g id="sa-ray">
          <path d="M348 208C406 171 490 92 605 85C582 111 560 151 553 208Q539 247 506 249Z" fill="url(#sa-wing)" stroke="#86deeb" stroke-width="2"/>
          <path d="M357 211C456 143 485 141 586 94Q574 92 558 96C492 110 412 155 357 211Z" fill="#a3ecf5" opacity=".63"/>
          <path d="M549 252C624 267 654 293 727 298Q766 302 816 293Q754 311 690 299C637 291 606 275 553 270Z" fill="#0c2754"/>
          <path d="M557 248Q577 216 578 251L596 270L556 271Z" fill="#163c64"/>
          <path d="M303 220Q293 207 301 199Q310 218 329 207L356 194C436 178 482 182 558 238L595 272Q567 269 552 278C501 293 438 324 397 301L340 271L301 261Q276 254 282 231Q285 217 303 220Z" fill="url(#sa-back)"/>
          <path d="M317 239Q325 210 353 210C432 186 477 201 526 229Q547 242 566 262L542 281C454 304 431 318 386 292L332 267Z" fill="url(#sa-belly)"/>
          <path d="M372 275C405 302 446 353 478 400Q493 422 524 442Q518 394 524 355Q533 309 562 276Q570 263 556 249Q493 222 422 241Z" fill="url(#sa-belly)"/>
          <path d="M357 266C399 280 430 321 474 383Q491 408 510 414Q491 363 524 305Q522 360 534 379Q523 403 525 443Q490 425 462 391C415 330 407 315 357 266Z" fill="url(#sa-wing)"/>
          <path d="M354 258Q391 259 450 340C411 303 408 300 384 285L345 270ZM524 347Q533 299 572 271L555 267Q537 287 524 347Z" fill="#317ba1"/>
          <path d="M330 262C354 258 386 278 413 309Q442 344 466 380C431 342 388 276 330 269Z" fill="#cef9ff" opacity=".87"/>
          <path d="M311 207Q287 211 267 190Q259 222 288 229L317 231Q306 251 283 248Q252 250 250 274Q268 265 291 271Q320 279 339 259Z" fill="url(#sa-back)"/>
          <path d="M270 198Q286 212 299 214L293 222Q270 216 270 198ZM261 263Q267 248 285 252Q315 256 317 237Q322 260 292 261Z" fill="#abeefa"/>
          <path d="M301 228Q317 239 329 223Q326 246 306 239Z" fill="#03162d"/>
          <path d="M302 230Q320 237 330 222M290 245Q313 245 315 237" fill="none" stroke="#97e8f1" stroke-width="2.8"/>
          <ellipse cx="333" cy="242" rx="10" ry="7.5" fill="#1d557b"/><circle cx="330" cy="241" r="4.4" fill="#040e24"/><circle cx="328" cy="239" r="1.6" fill="#d5fffa"/>
          <g fill="none" stroke-linecap="round" stroke="#27638a" stroke-width="3.5">
            <path v-for="n in 5" :key="n" :d="'M'+(350+n*11)+' 243q'+(4+n)+' '+(14+n)+' '+(13+n*2)+' '+(17+n)"/>
          </g>
          <path d="M369 210Q382 220 394 224M399 204Q412 216 428 219M424 202Q439 212 454 214M453 204L476 214" fill="none" stroke="#4e91ab" stroke-width="2.4" opacity=".55"/>
          <g fill="#3e8aaa">
            <circle v-for="n in 26" :key="n" :cx="429+noise(n)*78" :cy="242+noise(n*1.8)*43" :r="noise(n*7.9)*2.7+1.1" opacity=".65"/>
          </g>
          <path d="M357 198Q436 172 491 204Q432 187 409 199L361 210Z" fill="#65bad1" opacity=".78"/>
          <path d="M380 182Q428 147 480 124M491 119Q522 102 568 91" stroke="#befffa" stroke-width="2" fill="none"/>
        </g>
        <g id="sa-coral" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">
          <path d="M0 0Q-7 -52 14 -81L5 -111M4 -66L-27 -84L-39 -110M-4 -38L20 -49L39 -81M-6 -22L-39 -48L-54 -77" stroke-width="9"/>
          <path d="M-26 -84L-21 -108L-28 -120M-39 -111L-49 -117L-53 -132M9 -100L23 -117V-136M9 -110L-1 -127M13 -75L34 -94L36 -109M32 -70L53 -72L64 -90M-42 -55L-41 -72M-53 -74L-67 -81M-3 -32L29 -28L48 -42" stroke-width="5"/>
          <path d="M-24 -98L-12 -108M-38 -102L-62 -109L-66 -119M36 -98L47 -107M22 -126L14 -138M38 -35L36 -49M54 -73L57 -56M62 -84L73 -85M-53 -130L-63 -137M-36 -61L-31 -71" stroke-width="3"/>
        </g>
        <linearGradient id="sa-floor" x2="0" y2="1"><stop stop-color="#081b3a"/><stop offset=".27" stop-color="#1673ae"/><stop offset="1" stop-color="#091428"/></linearGradient>
        <linearGradient id="sa-wood" x2=".85" y2=".5"><stop stop-color="#514452"/><stop offset=".4" stop-color="#50354a"/><stop offset=".85" stop-color="#885c53"/><stop offset="1" stop-color="#352337"/></linearGradient>
      </template>
      <template v-if="scene === 'jelly'">
        <radialGradient id="sa-midnight" cx=".49" cy=".44" r=".7">
          <stop stop-color="#6270de"/><stop offset=".36" stop-color="#39399e"/><stop offset=".73" stop-color="#151958"/><stop offset="1" stop-color="#050d2a"/>
        </radialGradient>
        <radialGradient id="sa-bell" cx=".47" cy=".69" r=".67">
          <stop stop-color="#ffc7ff" stop-opacity=".16"/><stop offset=".55" stop-color="#b4c7ff" stop-opacity=".52"/>
          <stop offset=".83" stop-color="#9aeaef" stop-opacity=".87"/><stop offset="1" stop-color="#edf9ff"/>
        </radialGradient>
        <radialGradient id="sa-light"><stop stop-color="#b2eeff" stop-opacity=".54"/><stop offset=".6" stop-color="#53dfff" stop-opacity=".24"/><stop offset="1" stop-color="#42bfff" stop-opacity="0"/></radialGradient>
        <linearGradient id="sa-trail" x2=".22" y2="1">
          <stop stop-color="#d6fbff" stop-opacity=".8"/><stop offset=".52" stop-color="#ffcfff" stop-opacity=".84"/><stop offset="1" stop-color="#75b9f9" stop-opacity="0"/>
        </linearGradient>
        <g id="sa-jelly">
          <circle r="171" fill="url(#sa-light)"/>
          <g fill="none" stroke="url(#sa-trail)" stroke-linecap="round">
            <path v-for="n in 21" :key="n" :d="'M'+(-93+8.5*n)+' 8c-2 33 '+(40-3*n)+' 48 14 85s-7 53 '+(noise(n)*72-30)+' '+(65+noise(n*6)*75)" :stroke-width=".6+noise(n)*1.4"/>
          </g>
          <g fill="url(#sa-trail)" stroke="url(#sa-trail)" stroke-width="1.6">
            <path v-for="n in 4" :key="n" :transform="'translate('+(-49+20*n)+' 6) rotate('+(14-6*n)+') scale('+(n%2===0 ? '-1 1' : '1 .86')+')'"
              d="M-7 0C-2 25 8 22 -7 44Q-17 51 -7 65Q4 74 -5 81C-31 97 -8 121 11 132Q31 151 17 167Q13 143 3 143Q-17 144 -8 128Q-34 126 -23 108Q-53 87 -24 82Q-37 76 -17 64Q-33 50 -16 43Q-19 34 -8 26Z"/>
          </g>
          <path d="M-105 9C-106 -89 -23 -105 27 -93Q105 -80 108 7C88 48 -85 48 -105 9Z" fill="url(#sa-bell)" stroke="#d1fcff" stroke-width="2.2"/>
          <ellipse cy="9" rx="106" ry="27" fill="#d7aeff" fill-opacity=".3" stroke="#d7ffff" stroke-width="1.8"/>
          <g fill="none" stroke="#e9fbff" stroke-width="1" opacity=".72">
            <path v-for="n in 17" :key="n" :d="'M0 -46 Q'+((n-9)*14)+' -71 '+((n-9)*12)+' '+(34-(n-9)**2*.35)"/>
          </g>
          <g transform="translate(0 -39) scale(1 .81)" stroke="#ffedff" stroke-width="5" fill="#ffcaef" fill-opacity=".4">
            <path v-for="n in 4" :key="n" :transform="'rotate('+(n*90+32)+')'" d="M-4 -5C-37 -39 34 -44 4 -4Q-3 -13 -4 -5Z"/>
          </g>
          <path d="M-101 4Q-96 -59 -40 -77M22 -85Q71 -78 89 -32" fill="none" stroke="#fafaff" opacity=".72" stroke-width="4" stroke-linecap="round"/>
          <ellipse cy="11" rx="103" ry="23" fill="none" stroke="#efffff" stroke-width="4.5" stroke-dasharray="1 5"/>
          <path d="M-104 6Q-86 38 -13 37Q83 39 107 10" stroke="#93ffff" stroke-width="3.4" fill="none"/>
        </g>
      </template>
    </defs>

    <g v-if="lagoon">
      <rect width="900" height="560" fill="url(#sa-lagoon)"/>
      <g class="aq-caustics"><use href="#sa-surface"/></g>
      <g class="aq-rays"><use href="#sa-rays"/></g>
      <path d="M-5 322L45 329L70 306L99 345L125 341L160 399L227 408L267 446L410 458L462 420L535 415L637 365L649 349L683 316L763 323L861 232H914V557H-5Z" fill="#022c58" opacity=".29"/>
      <use href="#sa-coral" transform="translate(152 424) scale(.85)" color="#02406a"/>
      <use href="#sa-coral" transform="translate(733 383) scale(.83)" color="#074577"/>
      <g opacity=".54" transform="translate(985 -18) scale(-.48 .55)"><use href="#sa-ray"/></g>
      <g opacity=".46" transform="translate(-8 242) scale(.43)"><use href="#sa-ray"/></g>
      <g transform="translate(885 136) scale(-.91 .88)" opacity=".65">
        <g class="aq-school aq-school-far">
          <use v-for="(p,i) in far" :key="i" href="#sa-sardine" :transform="p" :opacity=".4+noise(i)*.6"/>
        </g>
      </g>
      <g :transform="scene === 'lagoon' ? 'translate(-15 -24)' : 'translate(140 10) scale(.74)'">
        <g class="aq-glide"><use href="#sa-ray"/></g>
      </g>
      <g transform="translate(-19 286) rotate(-19) scale(.56)" opacity=".8">
        <g class="aq-school"><use v-for="(p,i) in far" :key="i" href="#sa-sardine" :transform="p"/></g>
      </g>
      <path d="M-8 259L31 273L49 302L91 309L127 372L208 409L253 452Q414 478 563 453L599 413L671 392L719 347L761 340L798 298L843 293L875 227L922 233V564H-8Z" fill="#05284a"/>
      <path d="M0 285L45 297L88 324L74 346L101 366L161 397L130 413L245 436L277 477H0ZM899 231L875 302L814 322L786 369L705 388L678 425L604 420L556 463H900Z" fill="#071932"/>
      <use href="#sa-coral" transform="translate(99 423) rotate(-19) scale(1.55)" color="#10325d"/>
      <use href="#sa-coral" transform="translate(131 433) rotate(21) scale(.92)" color="#0b6986"/>
      <use href="#sa-coral" transform="translate(193 460) rotate(13) scale(.71)" color="#164270"/>
      <use href="#sa-coral" transform="translate(62 452) rotate(22) scale(.78)" color="#187096"/>
      <use href="#sa-coral" transform="translate(806 441) rotate(13) scale(1.18)" color="#17587c"/>
      <use href="#sa-coral" transform="translate(762 431) rotate(-6) scale(.66)" color="#287b99"/>
      <use href="#sa-coral" transform="translate(710 482) rotate(-24) scale(.97)" color="#08416b"/>
      <use href="#sa-coral" transform="translate(859 480) rotate(-15) scale(1.07)" color="#061833"/>
      <g class="aq-school">
        <g transform="translate(64 430) rotate(-6) scale(1.1 .9)">
          <use v-for="(p,i) in silver" :key="i" href="#sa-sardine" :transform="p" :opacity=".48+noise(i)*.52"/>
        </g>
      </g>
    </g>
    <g v-else-if="scene === 'jelly'">
      <rect width="900" height="560" fill="url(#sa-midnight)"/>
      <g opacity=".25" class="aq-rays"><use href="#sa-rays"/></g>
      <g v-for="(m,i) in medusae" :key="i" :transform="transform(m[0],m[1],m[2],m[3])" :opacity="m[4]">
        <g class="aq-bell" :style="{animationDelay:-i*1.71+'s'}"><use href="#sa-jelly"/></g>
      </g>
    </g>
    <AquariumTerrace v-else-if="scene === 'sky'" :phase="dayPhase(hour)" />
    <AquariumDessert v-else-if="scene === 'cafe'" />
    <g v-if="scene !== 'cafe'">
      <g class="aq-particles" fill="#e3fffe">
        <circle v-for="(b,i) in specks" :key="i" v-bind="b" :opacity=".16+noise(i*3.4)*.53"/>
      </g>
      <rect width="900" height="560" fill="url(#sa-glass)"/>
      <path d="M-4 0H904V58Q446 -30 -4 58Z" fill="#000f29" opacity=".8"/>
      <path d="M-4 60Q446 -28 904 60" fill="none" stroke="#cefffa" stroke-width="3" opacity=".75"/>
    </g>
    <g v-if="scene === 'bench' || scene === 'guide'">
      <path d="M0 381Q450 436 900 381V560H0Z" fill="url(#sa-floor)" stroke="#5fa5c4" stroke-width="3"/>
      <g transform="translate(0 555) scale(1 -1)"><use href="#sa-surface" opacity=".36"/></g>
      <g stroke="#041b31" fill="none">
        <path d="M0 294Q447 345 900 294M0 325Q447 374 900 325" stroke-width="8"/>
        <path d="M0 289Q447 340 900 289" stroke="#89cdd6" stroke-width="3"/>
        <path v-for="i in 7" :key="i" :d="'M'+(i*139-110)+' '+(318-2.6*(i-4)**2)+'v90'" stroke-width="8"/>
      </g>
      <g v-if="scene === 'bench'">
        <ellipse cx="451" cy="456" rx="232" ry="23" fill="#031020" opacity=".67"/>
        <g fill="#0b1729" stroke="#337691" stroke-width="2.5">
          <path d="M292 280L296 399L278 459H301L315 399L310 275ZM610 279L600 397L611 458H632L618 393L627 274Z"/>
          <path d="M249 380L271 397L259 456L279 458L301 387ZM657 380L621 395L637 453L657 454L642 393Z"/>
        </g>
        <g fill="url(#sa-wood)" stroke="#bb916d" stroke-width="1.6">
          <rect v-for="n in 3" :key="n" x="248" :y="244+26*n" width="416" height="22" rx="4"/>
          <path d="M249 352H664L695 387H220Z"/>
        </g>
        <path d="M220 387H695V398H220Z" fill="#392237"/>
        <path d="M249 271H661M249 297H661M249 324H661M249 353H662M221 387H694" stroke="#8ae3f9" stroke-width="3"/>
        <g stroke="#342231" fill="none" opacity=".72">
          <path v-for="n in 3" :key="n" :d="'M237 '+(351+9*n)+'H675'"/>
          <path d="M251 281C328 270 406 297 560 280L662 282M252 336Q420 343 662 331M248 302Q343 317 450 304T659 309"/>
        </g>
        <path d="M286 272V346M624 272V346" stroke="#b7e7f5" stroke-width="6" stroke-linecap="round" stroke-dasharray="1 25"/>
      </g>
      <g v-else transform="translate(287 179)">
        <path d="M59 171H302L282 340H72Z" fill="#082033" stroke="#40789a" stroke-width="5"/>
        <path d="M63 174H302L331 153H23Z" fill="#72cbda"/>
        <path d="M32 124H331L343 153H14Z" fill="#12547d" stroke="#aae3ff" stroke-width="3"/>
        <path d="M196 131C236 115 274 94 240 41" fill="none" stroke="#072439" stroke-width="9"/>
        <g transform="translate(235 39) rotate(-33)">
          <rect x="-20" y="-40" width="41" height="70" rx="19" fill="#07243e" stroke="#81cfdf" stroke-width="3"/>
          <path d="M-15 -23H15M-16 -15H16M-16 -7H16M-16 1H16M-16 9H16" stroke="#467a87" stroke-width="4"/>
        </g>
        <path d="M70 135L85 115Q155 105 173 121Q213 113 253 120L270 140Q206 130 172 141Q126 124 70 135Z" fill="#d7f7fe"/>
        <path d="M132 234Q150 219 172 243Q194 219 212 234M172 244V265M129 246Q144 234 160 249M184 249Q199 235 215 246" stroke="#83d6e7" stroke-width="5" stroke-linecap="round" fill="none"/>
      </g>
    </g>
  </svg>
</template>
