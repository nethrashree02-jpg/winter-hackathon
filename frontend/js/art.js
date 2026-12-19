// Original Midnight Luxury Christmas SVG artwork & animated visual components

export function fairyLightsBar() {
  const colors = ["#F1D99A", "#B5122B", "#D4AF37", "#1FA176", "#F8F4EA", "#D4AF37", "#B5122B"];
  const bulbs = Array.from({ length: 18 }, (_, i) => {
    const c = colors[i % colors.length];
    const delay = ((i * 0.37) % 2.4).toFixed(2);
    return `<span class="fairy-bulb" style="--bulb-color:${c};--bulb-delay:${delay}s;"></span>`;
  }).join("");
  return `<div class="fairy-lights" aria-hidden="true">${bulbs}</div>`;
}

export function santaSleighSvg() {
  return `
    <div class="sleigh-track" aria-hidden="true">
      <div class="sleigh-runner">
        <svg viewBox="0 0 260 64" width="210" height="52" fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="goldSleigh" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#F1D99A"/>
              <stop offset="55%" stop-color="#D4AF37"/>
              <stop offset="100%" stop-color="#9A721C"/>
            </linearGradient>
          </defs>
          <!-- Reins -->
          <path d="M98 34 C132 30 156 31 190 27" stroke="url(#goldSleigh)" stroke-width="1.2" stroke-dasharray="3 2" opacity="0.8"/>
          <!-- Lead Reindeer -->
          <g fill="url(#goldSleigh)" transform="translate(188,16)">
            <ellipse cx="22" cy="18" rx="12" ry="6"/>
            <rect x="13" y="22" width="2.4" height="10" rx="1" transform="rotate(-18 13 22)"/>
            <rect x="28" y="22" width="2.4" height="10" rx="1" transform="rotate(14 28 22)"/>
            <path d="M31 15 L38 7 L43 8 L40 13 L35 17 Z"/>
            <path d="M38 7 L39 0 M39 3 L43 1 M37 4 L34 1" stroke="url(#goldSleigh)" stroke-width="1.3" stroke-linecap="round"/>
            <circle cx="43.5" cy="9.5" r="2" fill="#E32B45"/>
          </g>
          <!-- Second Reindeer -->
          <g fill="url(#goldSleigh)" transform="translate(142,20)" opacity="0.92">
            <ellipse cx="20" cy="16" rx="11" ry="5.5"/>
            <rect x="12" y="20" width="2.2" height="9" rx="1" transform="rotate(-12 12 20)"/>
            <rect x="26" y="20" width="2.2" height="9" rx="1" transform="rotate(18 26 20)"/>
            <path d="M28 13 L34 6 L39 7 L36 12 L32 15 Z"/>
            <path d="M34 6 L35 0 M35 3 L39 1" stroke="url(#goldSleigh)" stroke-width="1.2" stroke-linecap="round"/>
          </g>
          <!-- Sleigh + Santa + Gift Bag -->
          <g transform="translate(22,12)">
            <path d="M8 40 C28 45 64 44 82 34" stroke="url(#goldSleigh)" stroke-width="2.6" stroke-linecap="round"/>
            <path d="M24 38 L24 32 M64 37 L64 31" stroke="url(#goldSleigh)" stroke-width="2"/>
            <path d="M12 28 C20 34 64 36 78 24 C72 23 64 25 56 26 L20 26 Z" fill="#8C1026" stroke="url(#goldSleigh)" stroke-width="1.4"/>
            <!-- Gift sack -->
            <circle cx="29" cy="21" r="9" fill="url(#goldSleigh)" opacity="0.9"/>
            <!-- Santa silhouette -->
            <circle cx="48" cy="15" r="5" fill="#F8F4EA"/>
            <path d="M41 25 C41 19 55 19 56 26 Z" fill="#B5122B"/>
            <path d="M43 12 L52 12 L44 6 Z" fill="#B5122B"/>
            <circle cx="43.5" cy="6" r="1.8" fill="#F8F4EA"/>
          </g>
          <!-- Golden dust trail -->
          <circle cx="14" cy="40" r="2" fill="#F1D99A" opacity="0.9"/>
          <circle cx="6" cy="43" r="1.4" fill="#D4AF37" opacity="0.7"/>
          <circle cx="18" cy="48" r="1.2" fill="#F1D99A" opacity="0.55"/>
        </svg>
      </div>
    </div>
  `;
}

export function grandChristmasTreeSvg() {
  return `
    <svg class="grand-tree-svg" viewBox="0 0 360 400" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Grand decorated Midnight Christmas tree">
      <defs>
        <radialGradient id="starGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#FFF5C8" stop-opacity="1"/>
          <stop offset="45%" stop-color="#D4AF37" stop-opacity="0.55"/>
          <stop offset="100%" stop-color="#D4AF37" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="treeTier1" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#0D7A57"/>
          <stop offset="55%" stop-color="#07543C"/>
          <stop offset="100%" stop-color="#052E22"/>
        </linearGradient>
        <linearGradient id="treeTier2" x1="0" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stop-color="#0F6B4D"/>
          <stop offset="60%" stop-color="#0A3F2F"/>
          <stop offset="100%" stop-color="#06251C"/>
        </linearGradient>
        <linearGradient id="goldTrim" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#F1D99A"/>
          <stop offset="50%" stop-color="#D4AF37"/>
          <stop offset="100%" stop-color="#8A6518"/>
        </linearGradient>
        <radialGradient id="rubyBall" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stop-color="#FF7A8F"/>
          <stop offset="35%" stop-color="#B5122B"/>
          <stop offset="100%" stop-color="#530816"/>
        </radialGradient>
        <radialGradient id="goldBall" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stop-color="#FFF4C8"/>
          <stop offset="45%" stop-color="#D4AF37"/>
          <stop offset="100%" stop-color="#765514"/>
        </radialGradient>
        <linearGradient id="boxRed" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#C81834"/>
          <stop offset="100%" stop-color="#5D0B1B"/>
        </linearGradient>
        <linearGradient id="boxGreen" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#0B7453"/>
          <stop offset="100%" stop-color="#063024"/>
        </linearGradient>
      </defs>

      <!-- Floor golden halo -->
      <ellipse cx="180" cy="356" rx="135" ry="22" fill="url(#starGlow)" opacity="0.55"/>

      <!-- Trunk -->
      <rect x="160" y="308" width="40" height="44" rx="5" fill="#4A2717" stroke="#7A4C2C" stroke-width="1"/>

      <!-- Tree Tiers -->
      <path d="M180 165 L48 318 Q180 342 312 318 Z" fill="url(#treeTier2)" stroke="#1FA176" stroke-opacity="0.28" stroke-width="1.2"/>
      <path d="M180 116 L76 254 Q180 274 284 254 Z" fill="url(#treeTier1)" stroke="#23B082" stroke-opacity="0.32" stroke-width="1.2"/>
      <path d="M180 66 L108 190 Q180 208 252 190 Z" fill="url(#treeTier1)" stroke="#F1D99A" stroke-opacity="0.28" stroke-width="1"/>

      <!-- Snow dusting accents -->
      <path d="M114 188 Q140 198 164 191 Q186 202 214 193 Q234 198 246 189" fill="none" stroke="#F8F4EA" stroke-width="3" stroke-linecap="round" opacity="0.35"/>
      <path d="M84 251 Q124 264 166 254 Q205 267 248 256 Q270 261 278 252" fill="none" stroke="#F8F4EA" stroke-width="3.2" stroke-linecap="round" opacity="0.3"/>

      <!-- Gold Garland Ribbons -->
      <path d="M140 132 Q182 158 222 140" fill="none" stroke="url(#goldTrim)" stroke-width="3" stroke-linecap="round" opacity="0.9"/>
      <path d="M112 204 Q182 238 250 208" fill="none" stroke="url(#goldTrim)" stroke-width="3.5" stroke-linecap="round" opacity="0.9"/>
      <path d="M78 282 Q182 322 284 282" fill="none" stroke="url(#goldTrim)" stroke-width="4" stroke-linecap="round" opacity="0.88"/>

      <!-- Glossy Ruby & Metallic Gold Baubles -->
      <circle cx="152" cy="160" r="8" fill="url(#rubyBall)" class="tree-orb"/>
      <circle cx="206" cy="166" r="7" fill="url(#goldBall)" class="tree-orb"/>
      <circle cx="132" cy="222" r="9.5" fill="url(#goldBall)" class="tree-orb"/>
      <circle cx="182" cy="212" r="8.5" fill="url(#rubyBall)" class="tree-orb"/>
      <circle cx="228" cy="230" r="9.5" fill="url(#rubyBall)" class="tree-orb"/>
      <circle cx="106" cy="292" r="10.5" fill="url(#rubyBall)" class="tree-orb"/>
      <circle cx="156" cy="284" r="10" fill="url(#goldBall)" class="tree-orb"/>
      <circle cx="208" cy="294" r="11" fill="url(#goldBall)" class="tree-orb"/>
      <circle cx="258" cy="288" r="10" fill="url(#rubyBall)" class="tree-orb"/>

      <!-- Twinkling Tree Lights -->
      <circle cx="180" cy="112" r="3" fill="#FFF3BD" class="twinkle-dot"/>
      <circle cx="164" cy="184" r="3" fill="#F1D99A" class="twinkle-dot d2"/>
      <circle cx="208" cy="196" r="2.8" fill="#FFF3BD" class="twinkle-dot d3"/>
      <circle cx="144" cy="252" r="3.2" fill="#FFF3BD" class="twinkle-dot d2"/>
      <circle cx="218" cy="264" r="3" fill="#F1D99A" class="twinkle-dot"/>
      <circle cx="122" cy="310" r="3" fill="#F1D99A" class="twinkle-dot d3"/>
      <circle cx="240" cy="312" r="3.2" fill="#FFF3BD" class="twinkle-dot"/>

      <!-- Topper Star + Halo -->
      <circle cx="180" cy="54" r="34" fill="url(#starGlow)"/>
      <path d="M180 26 L187.2 46.2 L208.5 46.8 L191.6 59.5 L197.6 80 L180 67.8 L162.4 80 L168.4 59.5 L151.5 46.8 L172.8 46.2 Z" fill="url(#goldTrim)" stroke="#FFF5C8" stroke-width="1"/>

      <!-- Velvet Gift Boxes at Base -->
      <g transform="translate(88,312)">
        <rect x="0" y="10" width="56" height="40" rx="5" fill="url(#boxRed)" stroke="#D4AF37" stroke-width="1"/>
        <rect x="-3" y="4" width="62" height="10" rx="3" fill="#D21938" stroke="#F1D99A" stroke-width="0.9"/>
        <rect x="23" y="4" width="10" height="46" fill="url(#goldTrim)"/>
        <path d="M28 4 C16 -8 8 4 23 4 M28 4 C40 -8 48 4 33 4" fill="url(#goldTrim)"/>
      </g>
      <g transform="translate(212,318)">
        <rect x="0" y="10" width="52" height="36" rx="5" fill="url(#boxGreen)" stroke="#D4AF37" stroke-width="1"/>
        <rect x="-2" y="4" width="56" height="9" rx="3" fill="#0B825D" stroke="#F1D99A" stroke-width="0.9"/>
        <rect x="21" y="4" width="9" height="42" fill="url(#goldTrim)"/>
        <path d="M25 4 C15 -7 7 4 21 4 M25 4 C35 -7 43 4 29 4" fill="url(#goldTrim)"/>
      </g>
      <g transform="translate(152,326)">
        <rect x="0" y="8" width="46" height="30" rx="4" fill="url(#goldBall)" stroke="#FFF4C8" stroke-width="0.8"/>
        <rect x="19" y="8" width="8" height="30" fill="#B5122B"/>
        <path d="M23 8 C13 -2 7 8 19 8 M23 8 C33 -2 39 8 27 8" fill="#B5122B"/>
      </g>
    </svg>
  `;
}

export function palaceSkylineSvg() {
  return `
    <svg class="palace-skyline" viewBox="0 0 1440 200" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="ridgeGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#102F27" stop-opacity="0.88"/>
          <stop offset="100%" stop-color="#090B12" stop-opacity="1"/>
        </linearGradient>
      </defs>
      <!-- Distant snowy hills -->
      <path d="M0 155 Q190 105 380 148 Q580 110 780 140 Q1000 98 1220 140 Q1350 115 1440 135 L1440 200 L0 200 Z" fill="#0D221D" opacity="0.72"/>
      <!-- Palace silhouette with warm lit windows -->
      <g fill="#0A141A" opacity="0.92">
        <rect x="1040" y="96" width="170" height="72"/>
        <rect x="1055" y="70" width="26" height="40"/>
        <polygon points="1051,70 1068,36 1085,70"/>
        <rect x="1108" y="48" width="34" height="58"/>
        <polygon points="1102,48 1125,8 1148,48"/>
        <rect x="1172" y="72" width="26" height="38"/>
        <polygon points="1168,72 1185,40 1202,72"/>
        <polygon points="1028,96 1044,68 1060,96"/>
        <polygon points="1194,96 1210,68 1226,96"/>
      </g>
      <!-- Warm golden palace windows -->
      <g fill="#F1D99A" opacity="0.9">
        <rect x="1065" y="78" width="6" height="10" rx="3"/>
        <rect x="1121" y="60" width="8" height="13" rx="4"/>
        <rect x="1182" y="80" width="6" height="10" rx="3"/>
        <rect x="1062" y="112" width="8" height="14" rx="4"/>
        <rect x="1086" y="112" width="8" height="14" rx="4"/>
        <rect x="1120" y="114" width="11" height="22" rx="5.5"/>
        <rect x="1156" y="112" width="8" height="14" rx="4"/>
        <rect x="1180" y="112" width="8" height="14" rx="4"/>
      </g>
      <!-- Pine forest foreground ridge -->
      <path d="M0 175 L25 142 L44 172 L62 128 L85 170 L106 146 L128 175 L155 138 L178 174 L218 156 L246 130 L272 168 L302 146 L332 178 Q560 154 780 176 L805 144 L828 176 L852 132 L878 172 L912 152 L936 178 Q1120 158 1290 172 L1315 136 L1342 170 L1370 124 L1396 168 L1420 144 L1440 166 L1440 200 L0 200 Z" fill="url(#ridgeGrad)"/>
      <!-- Tiny village golden lights -->
      <circle cx="195" cy="172" r="2.2" fill="#F1D99A"/>
      <circle cx="206" cy="170" r="1.8" fill="#D4AF37"/>
      <circle cx="892" cy="171" r="2.2" fill="#F1D99A"/>
      <circle cx="904" cy="173" r="1.7" fill="#D4AF37"/>
      <circle cx="1310" cy="172" r="2.2" fill="#F1D99A"/>
    </svg>
  `;
}

export function cuteSnowmanSvg(size = 86) {
  return `
    <svg width="${size}" height="${size}" viewBox="0 0 110 110" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" class="char-float">
      <defs>
        <radialGradient id="snowGrad" cx="35%" cy="30%" r="75%">
          <stop offset="0%" stop-color="#FFFFFF"/>
          <stop offset="70%" stop-color="#E5ECF5"/>
          <stop offset="100%" stop-color="#B9C6D6"/>
        </radialGradient>
      </defs>
      <!-- Body -->
      <circle cx="55" cy="76" r="24" fill="url(#snowGrad)"/>
      <circle cx="55" cy="44" r="17" fill="url(#snowGrad)"/>
      <!-- Scarf -->
      <path d="M39 56 Q55 64 71 56" fill="none" stroke="#07543C" stroke-width="7" stroke-linecap="round"/>
      <path d="M64 58 L69 75" stroke="#07543C" stroke-width="6" stroke-linecap="round"/>
      <path d="M64 58 L69 75" stroke="#D4AF37" stroke-width="1.4" stroke-dasharray="2 4"/>
      <!-- Top hat -->
      <ellipse cx="55" cy="29" rx="19" ry="4" fill="#121722"/>
      <rect x="43" y="10" width="24" height="20" rx="3" fill="#181F2D"/>
      <rect x="43" y="23" width="24" height="5" fill="#B5122B"/>
      <rect x="52" y="23" width="6" height="5" fill="#D4AF37"/>
      <!-- Face -->
      <circle cx="49" cy="41" r="2.2" fill="#121722"/>
      <circle cx="61" cy="41" r="2.2" fill="#121722"/>
      <circle cx="45" cy="46" r="2.6" fill="#E36E7B" opacity="0.45"/>
      <circle cx="65" cy="46" r="2.6" fill="#E36E7B" opacity="0.45"/>
      <polygon points="55,44 68,47 55,50" fill="#E87A2B"/>
      <!-- Buttons -->
      <circle cx="55" cy="70" r="2.5" fill="#B5122B"/>
      <circle cx="55" cy="80" r="2.5" fill="#D4AF37"/>
    </svg>
  `;
}

export function cutePenguinSvg(size = 82) {
  return `
    <svg width="${size}" height="${size}" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" class="char-float-slow">
      <ellipse cx="50" cy="60" rx="26" ry="29" fill="#121826" stroke="#C9D3DF" stroke-opacity="0.25"/>
      <ellipse cx="50" cy="64" rx="17" ry="22" fill="#F8F4EA"/>
      <!-- Santa hat -->
      <path d="M30 37 C34 15 62 12 72 34 Z" fill="#B5122B"/>
      <rect x="27" y="33" width="44" height="8" rx="4" fill="#F8F4EA"/>
      <circle cx="72" cy="24" r="5" fill="#F8F4EA"/>
      <!-- Eyes & beak -->
      <circle cx="42" cy="48" r="3" fill="#090B12"/>
      <circle cx="58" cy="48" r="3" fill="#090B12"/>
      <circle cx="43" cy="47" r="1" fill="#fff"/>
      <circle cx="59" cy="47" r="1" fill="#fff"/>
      <polygon points="45,54 55,54 50,61" fill="#D4AF37"/>
      <!-- Golden scarf -->
      <path d="M34 62 Q50 69 66 62" fill="none" stroke="#D4AF37" stroke-width="5" stroke-linecap="round"/>
      <!-- Feet -->
      <ellipse cx="40" cy="89" rx="8" ry="4" fill="#D4AF37"/>
      <ellipse cx="60" cy="89" rx="8" ry="4" fill="#D4AF37"/>
    </svg>
  `;
}

export function cuteGingerbreadSvg(size = 76) {
  return `
    <svg width="${size}" height="${size}" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" class="char-float">
      <g fill="#9A5B2F" stroke="#F1D99A" stroke-width="1.5">
        <circle cx="50" cy="26" r="16"/>
        <path d="M24 48 Q50 42 76 48 Q82 54 74 58 L64 56 L69 82 Q68 90 60 88 L50 68 L40 88 Q32 90 31 82 L36 56 L26 58 Q18 54 24 48 Z"/>
      </g>
      <circle cx="44" cy="24" r="2.2" fill="#F8F4EA"/>
      <circle cx="56" cy="24" r="2.2" fill="#F8F4EA"/>
      <path d="M43 32 Q50 37 57 32" fill="none" stroke="#F8F4EA" stroke-width="2" stroke-linecap="round"/>
      <!-- Bowtie & buttons -->
      <polygon points="42,43 50,47 42,51" fill="#B5122B"/>
      <polygon points="58,43 50,47 58,51" fill="#B5122B"/>
      <circle cx="50" cy="56" r="3" fill="#07543C"/>
      <circle cx="50" cy="65" r="3" fill="#D4AF37"/>
    </svg>
  `;
}

export function cuteReindeerSvg(size = 82) {
  return `
    <svg width="${size}" height="${size}" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" class="char-float-slow">
      <!-- Antlers -->
      <path d="M36 30 L28 12 M31 20 L21 17 M64 30 L72 12 M69 20 L79 17" stroke="#D4AF37" stroke-width="4" stroke-linecap="round"/>
      <!-- Ears -->
      <ellipse cx="28" cy="40" rx="9" ry="5" transform="rotate(-24 28 40)" fill="#8B5630" stroke="#F1D99A" stroke-opacity="0.4"/>
      <ellipse cx="72" cy="40" rx="9" ry="5" transform="rotate(24 72 40)" fill="#8B5630" stroke="#F1D99A" stroke-opacity="0.4"/>
      <!-- Head -->
      <ellipse cx="50" cy="52" rx="22" ry="20" fill="#8B5630" stroke="#D4AF37" stroke-width="1.2"/>
      <ellipse cx="50" cy="62" rx="13" ry="9" fill="#C9986E"/>
      <!-- Eyes -->
      <circle cx="41" cy="49" r="3" fill="#090B12"/>
      <circle cx="59" cy="49" r="3" fill="#090B12"/>
      <circle cx="42" cy="48" r="1" fill="#F8F4EA"/>
      <circle cx="60" cy="48" r="1" fill="#F8F4EA"/>
      <!-- Glowing ruby nose -->
      <circle cx="50" cy="59" r="5" fill="#B5122B"/>
      <circle cx="48.5" cy="57.5" r="1.5" fill="#FFB8C4"/>
      <!-- Emerald & gold scarf -->
      <path d="M32 72 Q50 82 68 72" fill="none" stroke="#07543C" stroke-width="8" stroke-linecap="round"/>
      <path d="M36 74 Q50 82 64 74" fill="none" stroke="#D4AF37" stroke-width="1.6" stroke-dasharray="3 4"/>
      <circle cx="50" cy="79" r="4" fill="#F1D99A"/>
    </svg>
  `;
}

export function cuteElfSvg(size = 78) {
  return `
    <svg width="${size}" height="${size}" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" class="char-float">
      <!-- Ears -->
      <polygon points="24,49 34,46 33,56" fill="#F4C7A8"/>
      <polygon points="76,49 66,46 67,56" fill="#F4C7A8"/>
      <!-- Coat -->
      <path d="M30 88 C30 68 70 68 70 88 Z" fill="#07543C" stroke="#D4AF37" stroke-width="1.3"/>
      <path d="M36 69 L50 78 L64 69 Z" fill="#B5122B"/>
      <circle cx="50" cy="80" r="2.6" fill="#F1D99A"/>
      <!-- Head -->
      <circle cx="50" cy="50" r="17" fill="#F4C7A8"/>
      <!-- Hat -->
      <path d="M31 40 C36 16 64 14 73 36 L68 41 L32 41 Z" fill="#07543C" stroke="#D4AF37" stroke-width="1.2"/>
      <rect x="29" y="37" width="42" height="7" rx="3.5" fill="#B5122B"/>
      <circle cx="74" cy="34" r="4.5" fill="#F1D99A"/>
      <!-- Face -->
      <circle cx="43" cy="50" r="2.3" fill="#090B12"/>
      <circle cx="57" cy="50" r="2.3" fill="#090B12"/>
      <path d="M44 57 Q50 62 56 57" fill="none" stroke="#680D20" stroke-width="2" stroke-linecap="round"/>
    </svg>
  `;
}

export function luxuryWreathSvg(size = 82) {
  return `
    <svg width="${size}" height="${size}" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="wreathGold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#F1D99A"/>
          <stop offset="55%" stop-color="#D4AF37"/>
          <stop offset="100%" stop-color="#9A721C"/>
        </linearGradient>
      </defs>
      <circle cx="50" cy="52" r="28" fill="none" stroke="#07543C" stroke-width="15"/>
      <circle cx="50" cy="52" r="28" fill="none" stroke="#102F27" stroke-width="9" stroke-dasharray="6 5"/>
      <circle cx="50" cy="52" r="28" fill="none" stroke="url(#wreathGold)" stroke-width="2.2" stroke-dasharray="10 9" opacity="0.9"/>
      <!-- Glossy berries -->
      <circle cx="26" cy="40" r="3.5" fill="#B5122B"/>
      <circle cx="74" cy="40" r="3.5" fill="#B5122B"/>
      <circle cx="32" cy="72" r="3.5" fill="#D4AF37"/>
      <circle cx="68" cy="72" r="3.5" fill="#D4AF37"/>
      <circle cx="50" cy="80" r="3.5" fill="#B5122B"/>
      <!-- Velvet bow on top -->
      <path d="M50 24 C34 10 26 24 44 26 M50 24 C66 10 74 24 56 26" fill="#B5122B" stroke="#F1D99A" stroke-width="1.2"/>
      <path d="M46 27 L38 40 M54 27 L62 40" stroke="#B5122B" stroke-width="4" stroke-linecap="round"/>
      <circle cx="50" cy="24" r="4.5" fill="url(#wreathGold)"/>
    </svg>
  `;
}

export function goldenBellsSvg(size = 56) {
  return `
    <svg width="${size}" height="${size}" viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="bellMetal" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#FFF2C2"/>
          <stop offset="48%" stop-color="#D4AF37"/>
          <stop offset="100%" stop-color="#8C6416"/>
        </linearGradient>
      </defs>
      <g transform="rotate(-18 32 42)">
        <path d="M22 24 C22 14 42 14 42 24 L46 46 L18 46 Z" fill="url(#bellMetal)" stroke="#FFF2C2" stroke-width="0.9"/>
        <circle cx="32" cy="50" r="4" fill="#F1D99A"/>
      </g>
      <g transform="rotate(18 48 42)">
        <path d="M38 24 C38 14 58 14 58 24 L62 46 L34 46 Z" fill="url(#bellMetal)" stroke="#FFF2C2" stroke-width="0.9"/>
        <circle cx="48" cy="50" r="4" fill="#F1D99A"/>
      </g>
      <path d="M40 20 C27 8 20 20 35 22 M40 20 C53 8 60 20 45 22" fill="#B5122B" stroke="#F1D99A" stroke-width="1"/>
      <circle cx="40" cy="20" r="4" fill="#B5122B" stroke="#F1D99A" stroke-width="1"/>
    </svg>
  `;
}

export function giftBox3DMarkup() {
  return `
    <div class="gift-stage-wrap">
      <div class="gift-aura" aria-hidden="true"></div>
      <div class="gift-orbit-particles" aria-hidden="true">
        <span>✦</span><span>•</span><span>✧</span><span>✦</span><span>•</span><span>✧</span>
      </div>
      <div class="gift-box-3d" id="luxury-gift-box" role="img" aria-label="Ruby-red and metallic-gold Secret Santa gift box">
        <div class="gift-inner-light" aria-hidden="true"></div>
        <div class="gift-lid">
          <div class="gift-bow">
            <span class="bow-loop bow-left"></span>
            <span class="bow-loop bow-right"></span>
            <span class="bow-knot"></span>
          </div>
          <div class="gift-lid-ribbon"></div>
        </div>
        <div class="gift-base">
          <div class="gift-ribbon-v"></div>
          <div class="gift-ribbon-h"></div>
          <div class="gift-gloss"></div>
          <div class="gift-seal-tag">✦</div>
        </div>
      </div>
    </div>
  `;
}

export function categoryArtwork(category) {
  const configs = {
    Technology: {
      bg: "linear-gradient(135deg, #0D1E2E 0%, #07543C 65%, #12362B 100%)",
      glyph: `<rect x="28" y="20" width="44" height="32" rx="5" fill="none" stroke="#F1D99A" stroke-width="2.5"/><path d="M22 58 L78 58 L72 64 L28 64 Z" fill="#D4AF37"/><circle cx="50" cy="36" r="6" fill="#B5122B"/>`,
      tag: "TECH",
    },
    Books: {
      bg: "linear-gradient(135deg, #4B0A18 0%, #680D20 55%, #102F27 100%)",
      glyph: `<path d="M24 22 L48 26 L48 64 L24 60 Z" fill="rgba(241,217,154,0.2)" stroke="#F1D99A" stroke-width="2.3"/><path d="M76 22 L52 26 L52 64 L76 60 Z" fill="rgba(241,217,154,0.14)" stroke="#D4AF37" stroke-width="2.3"/><path d="M50 26 L50 64" stroke="#F1D99A" stroke-width="2"/>`,
      tag: "BOOKS",
    },
    "Fashion Accessories": {
      bg: "linear-gradient(135deg, #680D20 0%, #B5122B 58%, #470815 100%)",
      glyph: `<path d="M35 28 L65 28 L72 62 L28 62 Z" fill="rgba(241,217,154,0.15)" stroke="#F1D99A" stroke-width="2.4"/><path d="M40 28 C40 16 60 16 60 28" fill="none" stroke="#D4AF37" stroke-width="2.5"/><circle cx="50" cy="44" r="5" fill="#D4AF37"/>`,
      tag: "FASHION",
    },
    Stationery: {
      bg: "linear-gradient(135deg, #102F27 0%, #07543C 62%, #594112 100%)",
      glyph: `<rect x="30" y="18" width="32" height="46" rx="4" fill="rgba(248,244,234,0.14)" stroke="#F1D99A" stroke-width="2.3"/><path d="M36 28 H56 M36 37 H54 M36 46 H50" stroke="#D4AF37" stroke-width="2" stroke-linecap="round"/><path d="M68 18 L74 18 L72 60 L69 66 L67 60 Z" fill="#B5122B" stroke="#F1D99A" stroke-width="1"/>`,
      tag: "STATIONERY",
    },
    Lifestyle: {
      bg: "linear-gradient(135deg, #07543C 0%, #102F27 52%, #680D20 100%)",
      glyph: `<rect x="34" y="34" width="32" height="28" rx="6" fill="rgba(241,217,154,0.18)" stroke="#F1D99A" stroke-width="2.4"/><path d="M50 30 C44 22 48 16 50 14 C52 16 56 22 50 30 Z" fill="#F1D99A"/><path d="M42 46 H58" stroke="#D4AF37" stroke-width="2" stroke-linecap="round"/>`,
      tag: "LIFESTYLE",
    },
    "Personalised Gifts": {
      bg: "linear-gradient(135deg, #4E370B 0%, #680D20 55%, #07543C 100%)",
      glyph: `<rect x="28" y="30" width="44" height="32" rx="5" fill="rgba(181,18,43,0.45)" stroke="#F1D99A" stroke-width="2.3"/><rect x="46" y="30" width="8" height="32" fill="#D4AF37"/><path d="M50 30 C36 16 28 28 46 30 M50 30 C64 16 72 28 54 30" fill="#F1D99A"/>`,
      tag: "PERSONALISED",
    },
  };
  const cfg = configs[category] || configs["Personalised Gifts"];
  return `
    <div class="gift-card-art" style="background:${cfg.bg};">
      <svg viewBox="0 0 100 76" width="94" height="72" aria-hidden="true">${cfg.glyph}</svg>
      <span class="gift-art-sparkle">✦</span>
      <span class="gift-art-tag">${cfg.tag}</span>
    </div>
  `;
}

export function miniGiftLoader(message = "Unwrapping midnight magic...") {
  return `
    <div class="loading-box" role="status">
      <div class="mini-gift-bounce" aria-hidden="true">
        <div class="mini-lid"></div>
        <div class="mini-box"></div>
      </div>
      <span>${message}</span>
    </div>
  `;
}
