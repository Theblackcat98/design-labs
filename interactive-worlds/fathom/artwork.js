/* FATHOM — original procedural plates. All artwork is drawn here as SVG. */
(() => {
  const TAU = Math.PI * 2;
  const rnd = (i, salt = 0) => {
    const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
    return x - Math.floor(x);
  };
  const line = (x1, y1, x2, y2, extra = "") => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" ${extra}/>`;
  const circle = (cx, cy, r, extra = "") => `<circle cx="${cx}" cy="${cy}" r="${r}" ${extra}/>`;
  const text = (x, y, value, extra = "") => `<text x="${x}" y="${y}" ${extra}>${value}</text>`;
  const svg = (viewBox, body, extra = "") => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" ${extra}>${body}</svg>`;
  const grain = (id, color = "#183538") => `<filter id="${id}" x="-20%" y="-20%" width="140%" height="140%"><feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="3" seed="8" result="n"/><feComposite in="n" in2="SourceGraphic" operator="in" result="t"/><feBlend in="SourceGraphic" in2="t" mode="multiply"/></filter>`;
  const hatch = (id, color = "#173f40") => `<pattern id="${id}" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(24)"><path d="M0 0V7" stroke="${color}" stroke-width=".7" opacity=".32"/></pattern>`;

  function coverSquid() {
    const arms = [
      "M315 324 C250 386 204 459 116 497 C45 528 24 577 68 601 C105 621 140 583 114 557",
      "M333 340 C303 443 300 515 233 575 C189 615 177 670 217 688 C251 702 273 675 255 649",
      "M357 345 C367 435 419 480 403 560 C391 618 413 655 449 644 C478 635 477 601 454 590",
      "M372 337 C441 400 508 394 554 444 C597 491 655 480 664 443 C672 412 641 397 619 416",
      "M302 320 C220 339 156 330 102 370 C57 403 12 388 10 355 C8 329 35 315 55 333",
      "M383 318 C456 325 500 300 563 323 C625 346 679 317 668 281 C660 251 624 251 611 274",
      "M322 350 C275 465 190 498 176 597 C164 677 103 708 63 678 C32 654 52 614 82 619",
      "M366 352 C393 466 489 532 490 617 C491 683 545 711 580 678 C605 654 584 623 556 629"
    ];
    const suckers = arms.map((_, arm) => Array.from({ length: 15 }, (_, j) => {
      const t = j / 14;
      let x, y;
      if (arm % 2 === 0) { x = 310 - t * 220 + Math.sin(t * 8 + arm) * 32; y = 350 + t * 280; }
      else { x = 350 + t * 250 + Math.sin(t * 7 + arm) * 35; y = 350 + t * 270; }
      return circle(x.toFixed(1), y.toFixed(1), (4.4 - t * 2).toFixed(1), `fill="none" stroke="#7f3528" stroke-width="1.4" opacity=".75"`);
    }).join("")).join("");
    const speckles = Array.from({ length: 115 }, (_, i) => circle(210 + rnd(i, 2) * 240, 100 + rnd(i, 3) * 245, .7 + rnd(i, 4) * 2.2, `fill="#f3a066" opacity="${.15 + rnd(i, 5) * .35}"`)).join("");
    return svg("0 0 700 760", `<defs>
      <linearGradient id="mantle" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f08a56"/><stop offset=".5" stop-color="#d85d3f"/><stop offset="1" stop-color="#9f3e30"/></linearGradient>
      <radialGradient id="eye"><stop offset="0" stop-color="#f3ead8"/><stop offset=".15" stop-color="#142e30"/><stop offset=".42" stop-color="#09191b"/><stop offset=".48" stop-color="#e1b168"/><stop offset=".67" stop-color="#b45036"/><stop offset="1" stop-color="#6c3029"/></radialGradient>
      ${hatch("squidHatch", "#672f28")}
    </defs>
    <g transform="rotate(-19 340 340)">
      <path d="M302 277 C224 228 168 126 239 37 C257 15 286 2 305 0 C332 61 382 152 375 243Z" fill="#b94b36" stroke="#f2a16c" stroke-width="2"/>
      <path d="M286 37 C254 89 258 190 302 272 C332 317 388 310 402 263 C428 178 369 57 305 0 C300 4 293 20 286 37Z" fill="url(#mantle)" stroke="#7e342b" stroke-width="2"/>
      <path d="M296 39 C294 128 337 214 377 274" fill="none" stroke="#f5b17a" stroke-width="2" opacity=".6"/>
      <path d="M277 78 C291 163 327 217 354 252M278 111 C292 169 311 199 330 228M316 50 C337 114 372 185 379 236" fill="none" stroke="#80372e" opacity=".55"/>
      ${speckles}
      <path d="M286 250 C263 267 268 323 303 354 C336 383 395 365 411 329 C428 291 408 248 378 239 C347 230 312 231 286 250Z" fill="#cf5b3e" stroke="#7c332b" stroke-width="2"/>
      <path d="M293 264 C318 250 354 252 381 265 C400 275 406 301 396 319 C376 303 347 298 321 307 C300 313 283 291 293 264Z" fill="url(#squidHatch)"/>
      <ellipse cx="360" cy="285" rx="38" ry="34" fill="url(#eye)" stroke="#f19a64" stroke-width="3"/>
      <ellipse cx="353" cy="276" rx="8" ry="5" fill="#fff4d8" opacity=".75"/>
      <path d="M302 324 C323 308 380 306 401 325 C390 361 363 377 336 365 C318 358 307 344 302 324Z" fill="#8f392e"/>
      ${arms.map((d, i) => `<path d="${d}" fill="none" stroke="${i % 2 ? "#c65139" : "#e4744a"}" stroke-width="${16 - (i % 3) * 2}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#f6ad77" stroke-width="2" stroke-linecap="round" opacity=".55"/>`).join("")}
      <path d="M311 337 C188 458 124 535 116 683 C113 730 84 754 51 742" fill="none" stroke="#d45b3e" stroke-width="9" stroke-linecap="round"/>
      <path d="M378 339 C516 435 570 546 614 681 C632 731 668 740 690 720" fill="none" stroke="#e17249" stroke-width="9" stroke-linecap="round"/>
      <path d="M47 742 C24 730 29 698 51 687 C71 677 94 688 91 711 C88 733 68 749 47 742Z" fill="#d45b3e"/><path d="M690 720 C707 698 687 676 666 682 C643 689 639 717 657 730 C670 739 681 732 690 720Z" fill="#e17249"/>
      ${suckers}
    </g>`, 'role="img" aria-label="A coral-orange giant squid with curling arms and two long feeding tentacles"');
  }

  function barcode() {
    const digits = "9772754093007";
    const bars = Array.from({ length: 62 }, (_, i) => {
      const w = i % 7 === 0 ? 2.6 : i % 3 === 0 ? 1.8 : 1;
      const x = i * 2.25;
      const guard = i < 3 || (i > 28 && i < 33) || i > 58;
      return `<rect x="${x}" y="0" width="${w}" height="${guard ? 34 : 29}" fill="#142b29"/>`;
    }).join("");
    return svg("0 0 142 36", bars, 'aria-hidden="true"') + `<span>${digits}</span>`;
  }

  function watch() {
    const ticks = Array.from({ length: 60 }, (_, i) => {
      const a = i * 6 * Math.PI / 180;
      const major = i % 5 === 0;
      const r1 = major ? 115 : 121, r2 = 127;
      return line(210 + Math.sin(a) * r1, 229 + Math.cos(a) * r1, 210 + Math.sin(a) * r2, 229 + Math.cos(a) * r2, `stroke="${major ? "#efdb91" : "#b29b62"}" stroke-width="${major ? 3 : 1}"`);
    }).join("");
    const nums = [[210,119,"12"],[320,235,"3"],[210,349,"6"],[100,235,"9"]].map(([x,y,t]) => text(x,y,t,'text-anchor="middle" fill="#e8e2bc" font-family="monospace" font-size="20" font-weight="700"')).join("");
    const stitches = [0,1].map(side => `<path d="M${184 + side * 50} 0L${184 + side * 50} 116M${184 + side * 50} 343L${184 + side * 50} 520" stroke="#c3932c" stroke-width="2" stroke-dasharray="4 5"/>`).join("");
    return svg("0 0 420 520", `<defs>
      <linearGradient id="steel" x1="0" x2="1"><stop stop-color="#313f3d"/><stop offset=".16" stop-color="#e5d9ab"/><stop offset=".28" stop-color="#65716a"/><stop offset=".48" stop-color="#f5e8ba"/><stop offset=".7" stop-color="#5a6560"/><stop offset=".86" stop-color="#d5c999"/><stop offset="1" stop-color="#283c3a"/></linearGradient>
      <radialGradient id="dial"><stop stop-color="#183c3d"/><stop offset=".8" stop-color="#0b292b"/><stop offset="1" stop-color="#061c1e"/></radialGradient>
      <filter id="watchShadow" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="0" dy="12" stdDeviation="10" flood-color="#725916" flood-opacity=".35"/></filter>
    </defs>
    <g filter="url(#watchShadow)">
      <path d="M156 0H264L253 137H167Z M167 326H253L264 520H156Z" fill="#153b3b" stroke="#102c2d" stroke-width="3"/>
      <path d="M169 0H251L241 124H179Z M179 342H241L251 520H169Z" fill="#214a47"/>${stitches}
      <path d="M142 136L125 166V289L145 320M278 136L295 166V289L275 320" fill="none" stroke="url(#steel)" stroke-width="20"/>
      <rect x="295" y="205" width="24" height="48" rx="5" fill="url(#steel)" stroke="#4c584f" stroke-width="2"/><path d="M301 210V248M307 210V248M313 210V248" stroke="#45514b"/>
      ${circle(210,229,157,'fill="url(#steel)" stroke="#344541" stroke-width="3"')}
      ${circle(210,229,141,'fill="#132f31" stroke="#d5c99f" stroke-width="2"')}
      ${circle(210,229,132,'fill="url(#dial)" stroke="#071d20" stroke-width="3"')}
      <path d="M210 91A138 138 0 0 1 345 203" fill="none" stroke="#f4e9c1" stroke-width="5" opacity=".65"/>
      <path d="M210 97A132 132 0 0 0 90 184" fill="none" stroke="#c77931" stroke-width="11"/>
      ${ticks}${nums}
      <path d="M184 168L194 151H226L236 168L228 183H192Z" fill="#dbe2ae"/><circle cx="112" cy="229" r="9" fill="#dbe2ae"/><circle cx="308" cy="229" r="9" fill="#dbe2ae"/><path d="M200 330H220L226 342H194Z" fill="#dbe2ae"/>
      <text x="210" y="208" text-anchor="middle" fill="#e5dfbd" font-family="Georgia,serif" font-size="14" letter-spacing="3">PELAGIC</text>
      <text x="210" y="276" text-anchor="middle" fill="#91a99b" font-family="monospace" font-size="7" letter-spacing="2">AUTOMATIC · 300 m</text>
      <path d="M210 229L158 175" stroke="#ecdfb1" stroke-width="7" stroke-linecap="round"/><path d="M210 229L281 178" stroke="#ecdfb1" stroke-width="5" stroke-linecap="round"/><path d="M210 229L241 298" stroke="#d67536" stroke-width="2"/><circle cx="210" cy="229" r="8" fill="#e8dba9" stroke="#173535" stroke-width="2"/>
      <path d="M129 139A150 150 0 0 1 249 79" fill="none" stroke="#fff8da" stroke-width="4" opacity=".5"/>
    </g>`, 'role="img" aria-label="Pelagic mechanical dive watch with luminous markers and a steel bezel"');
  }

  function jellyfish() {
    const trails = Array.from({ length: 13 }, (_, i) => {
      const x = 53 + i * 7;
      return `<path d="M${x} 141 C${x - 32} 210 ${x + 40} 245 ${x - 5} 313 S${x + 15} 420 ${x - 17} ${470 + (i % 4) * 22}" fill="none" stroke="#315c58" stroke-width="${i % 3 === 0 ? 1.3 : .65}" opacity=".72"/>`;
    }).join("");
    const ribs = Array.from({ length: 17 }, (_, i) => {
      const a = Math.PI + i * Math.PI / 16;
      return `<path d="M100 139Q${100 + Math.cos(a) * 43} ${78 + Math.sin(a) * 35} ${100 + Math.cos(a) * 81} 139" fill="none" stroke="#315c58" stroke-width=".65"/>`;
    }).join("");
    return svg("0 0 200 540", `<g fill="none" stroke="#315c58"><path d="M18 139C20 60 63 23 101 23C145 23 181 72 182 139C146 126 55 126 18 139Z" fill="#d8d6bd" fill-opacity=".25" stroke-width="1.2"/><path d="M18 139Q38 158 56 139Q76 163 98 139Q119 162 141 139Q160 157 182 139" stroke-width="1.3"/>${ribs}<ellipse cx="100" cy="139" rx="82" ry="14" stroke-width=".7"/><path d="M68 137C60 199 99 192 81 259C70 300 113 330 92 380M123 139C148 188 103 213 131 266C153 309 113 340 139 390" stroke-width="2" opacity=".55"/>${trails}<path d="M83 103Q100 70 117 103Q103 124 83 103Z" stroke-width=".8"/>${circle(100,91,9,'stroke-width=".7"')}</g><text x="100" y="528" text-anchor="middle" fill="#315c58" font-family="monospace" font-size="7" letter-spacing="2">AURELIA AURITA · PLATE IV</text>`, 'role="img" aria-label="Vintage zoological plate of a moon jellyfish"');
  }

  function migration() {
    const fish = Array.from({ length: 155 }, (_, i) => {
      const x = 15 + rnd(i, 1) * 570;
      const y = 65 + rnd(i, 2) * 265;
      const s = 1.5 + rnd(i, 3) * 4;
      const flip = rnd(i, 4) > .5 ? 1 : -1;
      return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${flip * s / 5} ${s / 5})" opacity="${(.3 + rnd(i, 5) * .6).toFixed(2)}"><path d="M-8 0Q0-5 9 0Q0 5-8 0L-14 5V-5Z" fill="#e4d59c"/><circle cx="5" cy="-1" r=".8" fill="#143d40"/></g>`;
    }).join("");
    const rays = Array.from({ length: 12 }, (_, i) => `<path d="M${i * 55 - 70} 0L${i * 55 + 80} 345" stroke="#a9d3be" stroke-width="${8 + (i % 3) * 5}" opacity=".035"/>`).join("");
    const plankton = Array.from({ length: 80 }, (_, i) => circle(rnd(i, 8) * 600, rnd(i, 9) * 370, .6 + rnd(i, 10) * 1.8, `fill="#c8e0c6" opacity="${.15 + rnd(i, 11) * .4}"`)).join("");
    return svg("0 0 600 370", `<defs><linearGradient id="seaLight" x2="0" y2="1"><stop stop-color="#398f8a"/><stop offset="1" stop-color="#073d49"/></linearGradient></defs><path fill="url(#seaLight)" d="M0 0H600V370H0Z"/>${rays}<path d="M0 35Q150 12 300 35T600 32M0 48Q150 25 300 48T600 45" fill="none" stroke="#c9ddbd" opacity=".3"/>${plankton}${fish}<path d="M44 321C187 272 367 316 556 241" fill="none" stroke="#e3c37d" stroke-width="1" stroke-dasharray="3 6" opacity=".65"/><text x="48" y="340" fill="#e3d9b6" font-family="monospace" font-size="8" letter-spacing="2">THE NIGHTLY ASCENT</text>`, 'role="img" aria-label="A school of lanternfish rises through rays of fading ocean light"');
  }

  function depthChart() {
    const h = 550, top = 18, scale = h / 11000;
    const marks = [0, 200, 1000, 2000, 3800, 4000, 6000, 8848, 10000, 10935];
    const names = {0:"SEA LEVEL",200:"SUNLIGHT / TWILIGHT",1000:"MIDNIGHT BEGINS",2000:"Sperm whale hunting limit",3800:"RMS Titanic",4000:"ABYSS BEGINS",6000:"HADAL ZONE",8848:"Everest, inverted",10000:"10 KM",10935:"CHALLENGER DEEP"};
    const ticks = marks.map((d, i) => {
      const y = top + d * scale;
      return `${line(82,y,105,y,'stroke="#375b59" stroke-width="1"')}${text(75,y+3,d.toLocaleString(),'text-anchor="end" fill="#63736d" font-family="monospace" font-size="8"')}${text(112,y+3,names[d],`fill="${marks.includes(d)?"#254b4b":"#63736d"}" font-family="${[0,200,1000,4000,10935].includes(d)?"monospace":"Georgia,serif"}" font-size="${[0,200,1000,4000,10935].includes(d)?7:10}" letter-spacing="${[0,200,1000,4000,10935].includes(d)?1:0}"`)}`;
    }).join("");
    const contours = Array.from({length:12},(_,i)=>`<path d="M275 ${top+i*45}Q330 ${top+i*43+Math.sin(i)*12} 405 ${top+i*45+15}" fill="none" stroke="#6c8980" stroke-width=".5" opacity=".28"/>`).join("");
    return svg("0 0 500 590", `<path d="M92 ${top}V${top+h}" stroke="#315c58" stroke-width="1.5"/><path d="M92 ${top}H430V${top+200*scale}H92Z" fill="#6fa79a" opacity=".28"/><path d="M92 ${top+200*scale}H430V${top+1000*scale}H92Z" fill="#347876" opacity=".16"/><path d="M92 ${top+1000*scale}H430V${top+4000*scale}H92Z" fill="#1e5357" opacity=".13"/><path d="M92 ${top+4000*scale}H430V${top+6000*scale}H92Z" fill="#153c43" opacity=".12"/><path d="M92 ${top+6000*scale}H430V${top+h}H92Z" fill="#102d34" opacity=".15"/>${ticks}${contours}<path d="M382 20L389 40L397 20M386 20V7" stroke="#b64e32" fill="none"/><text x="405" y="24" fill="#b64e32" font-family="monospace" font-size="7">11 KM</text><path d="M299 ${top+8848*scale-25}L323 ${top+8848*scale}L347 ${top+8848*scale-25}Z" fill="none" stroke="#63736d"/><path d="M295 ${top+3800*scale}h58l-8 8h-39Z" fill="none" stroke="#63736d"/><path d="M319 ${top+10935*scale-5}q8-7 16 0q-8 7-16 0" fill="#b64e32"/>`, 'role="img" aria-label="A to-scale vertical chart of ocean depth from sea level to Challenger Deep"');
  }

  function squidEye() {
    const stipple = Array.from({ length: 250 }, (_, i) => circle(rnd(i,1)*600,rnd(i,2)*310,.4+rnd(i,3)*1.8,`fill="#d58958" opacity="${.1+rnd(i,4)*.4}"`)).join("");
    return svg("0 0 600 310", `<defs><radialGradient id="bigEye"><stop offset="0" stop-color="#061416"/><stop offset=".35" stop-color="#071416"/><stop offset=".39" stop-color="#d6b273"/><stop offset=".55" stop-color="#46726b"/><stop offset=".73" stop-color="#173d40"/><stop offset="1" stop-color="#c36945"/></radialGradient></defs><path d="M0 0H600V310H0Z" fill="#153f43"/>${stipple}<path d="M-20 280C128 23 424-35 622 104V310H0Z" fill="#b4533c" opacity=".6"/><ellipse cx="315" cy="156" rx="170" ry="146" fill="url(#bigEye)" stroke="#e0a06a" stroke-width="3"/><ellipse cx="315" cy="156" rx="55" ry="113" fill="#031113"/><ellipse cx="272" cy="105" rx="24" ry="13" fill="#f0e6c8" opacity=".65" transform="rotate(-25 272 105)"/>${Array.from({length:28},(_,i)=>{const a=i/28*TAU;return line(315+Math.cos(a)*66,156+Math.sin(a)*82,315+Math.cos(a)*126,156+Math.sin(a)*120,'stroke="#b1a56f" stroke-width="1" opacity=".35"')}).join("")}<text x="24" y="288" fill="#e1c49b" font-family="monospace" font-size="8" letter-spacing="2">ARCHITEUTHIS DUX · EYE Ø UP TO 27 CM</text>`, 'role="img" aria-label="Anatomical close-up of a giant squid eye"');
  }

  function squidAnatomy() {
    const arms = Array.from({length:8},(_,i)=>{
      const a=(-150+i*42)*Math.PI/180;const x=250+Math.cos(a)*70,y=337+Math.sin(a)*25;const ex=250+Math.cos(a)*170,ey=470+Math.abs(Math.cos(a))*70;
      return `<path d="M${x} ${y}Q${250+Math.cos(a)*95} 405 ${ex} ${ey}" fill="none" stroke="#9f4c37" stroke-width="${8+(i%3)}" stroke-linecap="round"/><path d="M${x} ${y}Q${250+Math.cos(a)*95} 405 ${ex} ${ey}" fill="none" stroke="#d58a60" stroke-width="1"/>`;
    }).join("");
    const callouts = [
      [300,85,430,62,"01  FIN"],[281,177,432,151,"02  MANTLE"],[290,290,437,275,"03  EYE"],[204,359,67,343,"04  ARM CROWN"],[166,481,58,505,"05  SUCKERS"],[353,511,435,540,"06  FEEDING TENTACLE"]
    ].map(([x,y,tx,ty,label])=>`${line(x,y,tx,ty,'stroke="#355955" stroke-width=".8"')}${circle(x,y,2,'fill="#b64e32"')}${text(tx+(tx>250?5:-5),ty-5,label,`text-anchor="${tx>250?"start":"end"}" fill="#355955" font-family="monospace" font-size="8" letter-spacing="1"`)}`).join("");
    return svg("0 0 500 580", `<g transform="translate(0 5)"><path d="M250 25C199 84 189 210 217 287C228 319 273 319 285 286C313 209 300 85 250 25Z" fill="#c56d4d" stroke="#6e4235" stroke-width="1.5"/><path d="M217 92C174 104 151 148 153 196C182 184 203 165 211 138M285 95C325 111 345 147 345 190C318 180 296 157 291 134" fill="#b75e44" stroke="#6e4235" stroke-width="1.3"/><path d="M250 42V280M230 65Q212 174 231 268M270 65Q288 174 269 268" fill="none" stroke="#e2a37b" opacity=".6"/><path d="M213 272C201 296 207 339 250 354C292 339 300 296 286 272Z" fill="#aa533e"/><ellipse cx="278" cy="297" rx="18" ry="16" fill="#1b3b3a" stroke="#d39a69" stroke-width="4"/><circle cx="274" cy="292" r="4" fill="#eee2c5"/>${arms}<path d="M225 336C164 413 151 480 149 552M277 336C341 413 352 479 356 552" fill="none" stroke="#9f4c37" stroke-width="5"/><path d="M137 551Q149 529 162 551Q150 573 137 551M343 551Q356 529 369 551Q356 573 343 551" fill="#bd6749"/>${callouts}</g>`, 'role="img" aria-label="Labelled anatomical plate of Architeuthis dux"');
  }

  function soundingsMap() {
    const contours = Array.from({length:18},(_,i)=>{
      const y=12+i*15;return `<path d="M0 ${y}C80 ${y-20+Math.sin(i)*15} 120 ${y+28} 205 ${y}S370 ${y-15} 600 ${y+4}" fill="none" stroke="#486f66" stroke-width=".65" opacity=".45"/>`;
    }).join("");
    const points=[[92,80,"01"],[245,145,"03"],[410,74,"05"],[500,198,"06"]];
    return svg("0 0 600 270", `<path d="M0 0H600V270H0Z" fill="#d6ded3"/>${contours}<path d="M0 210Q140 155 220 210T410 183T600 198V270H0Z" fill="#b4c7ba" opacity=".6"/><path d="M0 232Q150 182 260 234T600 219" fill="none" stroke="#385e57" stroke-dasharray="2 4"/>${points.map(([x,y,n])=>`${circle(x,y,10,'fill="#e8e2d1" stroke="#a84d34" stroke-width="1"')}${text(x,y+3,n,'text-anchor="middle" fill="#a84d34" font-family="monospace" font-size="7"')}`).join("")}<text x="22" y="250" fill="#385e57" font-family="monospace" font-size="7" letter-spacing="2">NOT A MAP OF PLACES, BUT OF QUESTIONS</text>`, 'role="img" aria-label="Abstract bathymetric chart with numbered discovery locations"');
  }

  function combJelly() {
    const rows=Array.from({length:8},(_,i)=>{
      const a=(i/8)*TAU;const x=250+Math.cos(a)*82;
      return `<path d="M250 45C${x} 90 ${x} 220 250 275" fill="none" stroke="${i%2?"#75e5dc":"#c2a9e8"}" stroke-width="2" stroke-dasharray="2 5" filter="url(#glow)"/>`;
    }).join("");
    const cilia=Array.from({length:42},(_,i)=>{const y=58+i*5;return `${line(164+Math.sin(i*.4)*5,y,151+Math.sin(i*.4)*5,y+2,'stroke="#7ae4dc" stroke-width="1" opacity=".7"')}${line(336-Math.sin(i*.4)*5,y,349-Math.sin(i*.4)*5,y+2,'stroke="#a6e7d8" stroke-width="1" opacity=".7"')}`}).join("");
    return svg("0 0 500 325", `<defs><filter id="glow" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter><radialGradient id="combBody"><stop stop-color="#75d8d2" stop-opacity=".16"/><stop offset=".75" stop-color="#408b8c" stop-opacity=".06"/><stop offset="1" stop-color="#91e9df" stop-opacity=".35"/></radialGradient></defs><ellipse cx="250" cy="157" rx="95" ry="126" fill="#3acfc4" opacity=".035" filter="url(#glow)"/><path d="M250 31C180 31 151 88 158 159C165 232 201 285 250 285C299 285 335 232 342 159C349 88 320 31 250 31Z" fill="url(#combBody)" stroke="#80cfc5" stroke-width=".8"/>${rows}${cilia}<path d="M222 267Q250 308 278 267M232 279Q213 311 194 315M269 279Q287 308 310 312" fill="none" stroke="#7fd8d0" opacity=".55"/><path d="M212 58Q250 29 288 58" fill="none" stroke="#cfacdd" filter="url(#glow)"/><text x="250" y="320" text-anchor="middle" fill="#829f9a" font-family="monospace" font-size="7" letter-spacing="2">CTENOPHORA · EIGHT ROWS OF BEATING CILIA</text>`, 'role="img" aria-label="A luminous comb jelly with eight glowing rows of cilia"');
  }

  function anglerfish() {
    const teethTop=Array.from({length:12},(_,i)=>`<path d="M${140+i*15} ${188+Math.sin(i*.4)*8}l7 31 7-29" fill="#d5dac7" opacity=".9"/>`).join("");
    const teethBottom=Array.from({length:10},(_,i)=>`<path d="M${151+i*17} ${266-Math.sin(i*.4)*5}l7-25 7 27" fill="#d5dac7" opacity=".8"/>`).join("");
    const speckle=Array.from({length:110},(_,i)=>circle(110+rnd(i,2)*280,100+rnd(i,3)*210,.5+rnd(i,4)*1.6,`fill="#8ea18b" opacity="${.08+rnd(i,5)*.25}"`)).join("");
    return svg("0 0 600 480", `<defs><filter id="lureGlow" x="-300%" y="-300%" width="700%" height="700%"><feGaussianBlur stdDeviation="7" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter><radialGradient id="fishBody" cx=".35" cy=".35"><stop stop-color="#3a4a43"/><stop offset=".55" stop-color="#1b2825"/><stop offset="1" stop-color="#080e0e"/></radialGradient></defs><path d="M102 208C100 110 205 72 308 107C374 130 401 181 443 194L527 137L503 225L542 289L443 254C391 306 312 342 221 317C141 295 99 263 102 208Z" fill="url(#fishBody)" stroke="#53635a" stroke-width="1.2"/><path d="M321 111Q382 55 412 129L393 181M361 296Q415 332 445 261" fill="#14211e" stroke="#526259"/>${speckle}<path d="M108 204C174 166 269 177 338 211C273 284 171 292 111 249Z" fill="#020606" stroke="#738076" stroke-width="1"/>${teethTop}${teethBottom}<ellipse cx="218" cy="151" rx="21" ry="18" fill="#060b0a" stroke="#78887a" stroke-width="2"/><circle cx="214" cy="147" r="5" fill="#c4d2b9"/><path d="M179 131C151 75 180 39 229 48C262 54 263 28 246 17" fill="none" stroke="#71867b" stroke-width="3"/><circle cx="246" cy="17" r="17" fill="#75e4d5" opacity=".14" filter="url(#lureGlow)"/><circle cx="246" cy="17" r="5" fill="#d3fff0" filter="url(#lureGlow)"/><path d="M246 17L420 32H509" fill="none" stroke="#80c5b9" stroke-width=".8"/><circle cx="246" cy="17" r="2" fill="#d3fff0"/><text x="512" y="28" text-anchor="end" fill="#a7c5bb" font-family="monospace" font-size="8" letter-spacing="1">01 / ESCA</text><text x="512" y="42" text-anchor="end" fill="#718e86" font-family="Georgia,serif" font-size="10" font-style="italic">a living lure, lit by bacteria</text><path d="M170 318L155 347M222 325L213 363M289 319L300 354" stroke="#5f7468"/><text x="26" y="450" fill="#6f8981" font-family="monospace" font-size="7" letter-spacing="2">MELANOCETUS JOHNSONII · FEMALE · 18 CM</text>`, 'role="img" aria-label="Dark-field illustration of a Black Seadevil anglerfish with a labelled luminous lure"');
  }

  function marineSnow() {
    const flakes=Array.from({length:160},(_,i)=>{const x=rnd(i,1)*600,y=rnd(i,2)*840,r=.4+rnd(i,3)*3;return `<g opacity="${.08+rnd(i,4)*.35}">${circle(x,y,r,'fill="#d2dac7"')}${i%5===0?line(x,y,x-5-rnd(i,5)*15,y+20+rnd(i,6)*45,'stroke="#c2d3c5" stroke-width=".5"'):""}</g>`}).join("");
    return svg("0 0 600 840", `<path d="M0 0H600V840H0Z" fill="#0b181a"/>${flakes}`, 'aria-hidden="true"');
  }

  function whaleFall() {
    const ribs=Array.from({length:14},(_,i)=>`<path d="M${185+i*13} 160Q${174+i*13} ${213+(i%3)*5} ${200+i*13} 231" fill="none" stroke="#c3c4ae" stroke-width="4"/>`).join("");
    const scavengers=Array.from({length:22},(_,i)=>{const x=80+rnd(i,4)*450,y=220+rnd(i,5)*90;return `<path d="M${x} ${y}q7-5 14 0q-7 7-14 0l-5 4v-8Z" fill="#839f92" opacity=".6"/>`}).join("");
    return svg("0 0 600 380", `<path d="M0 0H600V380H0Z" fill="#081113"/><path d="M0 285Q120 252 240 288T480 273T600 290V380H0Z" fill="#172323"/><path d="M0 302Q150 270 300 304T600 295" fill="none" stroke="#4a5c54"/>${Array.from({length:70},(_,i)=>circle(rnd(i,2)*600,rnd(i,3)*330,.5+rnd(i,4)*2,'fill="#b8c4b3" opacity=".18"')).join("")}<path d="M122 169C202 123 338 131 403 169C352 192 220 196 122 169Z" fill="#263c38" stroke="#83978a"/><path d="M133 165Q181 130 198 162M377 164Q431 155 463 178" fill="none" stroke="#bac2ab" stroke-width="5"/><path d="M160 168Q268 141 387 170" fill="none" stroke="#c3c4ae" stroke-width="6"/>${ribs}<path d="M112 161Q77 143 71 173Q91 186 122 169M401 168Q447 151 467 125M413 174Q456 176 483 199" fill="none" stroke="#aebaa5" stroke-width="5"/>${scavengers}<text x="28" y="354" fill="#7e958a" font-family="monospace" font-size="7" letter-spacing="2">A WHALE FALL CAN SUSTAIN A COMMUNITY FOR DECADES</text>`, 'role="img" aria-label="A whale skeleton on the abyssal seafloor surrounded by scavengers"');
  }

  function snailfish() {
    return svg("0 0 600 360", `<defs><linearGradient id="snailBody" x2="0" y2="1"><stop stop-color="#d8d7c5" stop-opacity=".85"/><stop offset="1" stop-color="#7f9992" stop-opacity=".25"/></linearGradient></defs><path d="M0 0H600V360H0Z" fill="#111719"/>${Array.from({length:60},(_,i)=>circle(rnd(i,2)*600,rnd(i,3)*340,.5+rnd(i,4)*1.5,'fill="#d5ddcc" opacity=".12"')).join("")}<g transform="rotate(-8 300 180)"><path d="M104 172C130 96 246 87 334 136C409 177 470 165 542 114C510 183 482 228 413 238C339 249 296 215 230 225C166 235 104 228 104 172Z" fill="url(#snailBody)" stroke="#a9b9ad" stroke-width="1.2"/><path d="M329 140C387 139 420 154 450 176C395 178 358 172 319 166M273 214C315 259 364 265 398 239" fill="#8da59b" fill-opacity=".18" stroke="#92a99f"/><path d="M159 126Q186 173 146 223M189 116Q218 168 180 226M223 116Q245 169 216 222" fill="none" stroke="#718e86" opacity=".45"/><ellipse cx="141" cy="158" rx="13" ry="11" fill="#1a2927" stroke="#c2cbbb" stroke-width="2"/><circle cx="137" cy="154" r="3" fill="#e8e8d5"/><path d="M106 178Q127 188 147 179" fill="none" stroke="#4e6c64"/><path d="M173 211C250 183 320 214 413 212" fill="none" stroke="#c5d1c0" opacity=".35"/><path d="M490 158L544 114L513 185" fill="#8fa49a" fill-opacity=".2"/></g><path d="M119 83H35V48" fill="none" stroke="#7c9990" stroke-width=".8"/><text x="34" y="39" fill="#a9bdb2" font-family="monospace" font-size="7" letter-spacing="1">PSEUDOLIPARIS · GELATINOUS BODY</text><text x="30" y="340" fill="#718c83" font-family="monospace" font-size="7" letter-spacing="2">BUILT TO BEND, NOT TO CRACK</text>`, 'role="img" aria-label="A translucent hadal snailfish in black water"');
  }

  function trenchProfile() {
    return svg("0 0 600 200", `<path d="M0 0H600V200H0Z" fill="#171f20"/><path d="M0 33C110 29 150 47 204 71C251 92 262 162 313 171C363 179 384 97 430 72C482 43 527 30 600 35V200H0Z" fill="#293331"/><path d="M0 33C110 29 150 47 204 71C251 92 262 162 313 171C363 179 384 97 430 72C482 43 527 30 600 35" fill="none" stroke="#7f9488" stroke-width="1.2"/><path d="M313 171V30M302 33H324M302 169H324" stroke="#b9c9b9" stroke-width=".8" stroke-dasharray="3 4"/><text x="330" y="104" fill="#b9c9b9" font-family="monospace" font-size="8" letter-spacing="1">10,935 M</text><text x="23" y="24" fill="#788e84" font-family="monospace" font-size="7" letter-spacing="1">ABYSSAL PLAIN</text><circle cx="313" cy="157" r="3" fill="#d5b06b"/>`, 'role="img" aria-label="Cross section of a deep ocean trench"');
  }

  function submersible() {
    const bubbles=Array.from({length:20},(_,i)=>circle(70+rnd(i,1)*390,20+rnd(i,2)*260,1+rnd(i,3)*3,'fill="none" stroke="#58736c" stroke-width=".7" opacity=".5"')).join("");
    return svg("0 0 500 300", `${bubbles}<path d="M135 135H348L385 173L346 210H139L91 176Z" fill="#d4a83e" stroke="#4e5e54" stroke-width="2"/><path d="M155 135L178 90H275L310 135" fill="#b78b32" stroke="#4e5e54" stroke-width="2"/><circle cx="223" cy="137" r="58" fill="#d7b658" stroke="#4e5e54" stroke-width="3"/><circle cx="223" cy="137" r="43" fill="#274e4c" stroke="#ece0ae" stroke-width="5"/><path d="M197 113Q223 89 249 115" fill="none" stroke="#91b2a3" stroke-width="4" opacity=".5"/><path d="M129 150H77L50 126M124 185H81L54 211M345 151H404L444 123M348 186H399L438 212" fill="none" stroke="#5a6b60" stroke-width="6"/><path d="M46 122L61 127L50 138M49 207L62 213L54 222M443 116V130M435 206L444 218" stroke="#425b53" stroke-width="3"/><path d="M348 142L395 112M349 194L400 222" stroke="#e6d692" stroke-width="3"/><path d="M395 112L470 73M400 222L476 249" stroke="#d8d7ac" stroke-width="16" opacity=".1"/><rect x="172" y="202" width="118" height="22" rx="3" fill="#51675c"/><text x="231" y="216" text-anchor="middle" fill="#e5d9ad" font-family="monospace" font-size="8" letter-spacing="2">LIMITING FACTOR</text><path d="M130 233V255H354V233" fill="none" stroke="#50665c" stroke-width="3"/><text x="250" y="284" text-anchor="middle" fill="#607b70" font-family="monospace" font-size="7" letter-spacing="2">CREWED SUBMERSIBLE · SCHEMATIC</text>`, 'role="img" aria-label="Schematic of a deep-diving research submersible"');
  }

  function lastLook() {
    const snow=Array.from({length:100},(_,i)=>circle(rnd(i,1)*600,rnd(i,2)*840,.4+rnd(i,3)*1.8,`fill="#d6e0d1" opacity="${.06+rnd(i,4)*.25}"`)).join("");
    const arms=Array.from({length:7},(_,i)=>`<path d="M${284+i*6} 399C${245+i*17} 454 ${248+i*20} 505 ${211+i*31} 564" fill="none" stroke="#9cb7aa" stroke-width="${2+(i%2)}" opacity=".45"/>`).join("");
    return svg("0 0 600 840", `<defs><radialGradient id="lastGlow" cx=".5" cy=".42"><stop stop-color="#21423e"/><stop offset=".5" stop-color="#0b2423"/><stop offset="1" stop-color="#061315"/></radialGradient></defs><path d="M0 0H600V840H0Z" fill="url(#lastGlow)"/>${snow}<g transform="rotate(18 300 380)" opacity=".65"><path d="M300 190C257 236 258 337 279 383C289 405 315 405 325 383C347 334 341 237 300 190Z" fill="#75968b" fill-opacity=".25" stroke="#a9c0b2" stroke-width="1"/><path d="M278 234Q245 247 243 285Q267 276 279 258M325 239Q352 250 357 283Q335 275 325 259" fill="#76988c" fill-opacity=".2" stroke="#9ab4a6"/><ellipse cx="315" cy="356" rx="7" ry="6" fill="#d1d9bd"/><circle cx="315" cy="356" r="3" fill="#0d2322"/>${arms}<path d="M284 392C252 478 227 529 189 600M320 392C354 478 377 529 414 600" fill="none" stroke="#a7bcae" stroke-width="1.3" opacity=".5"/></g><circle cx="300" cy="365" r="172" fill="none" stroke="#8aa69a" stroke-width=".5" opacity=".14"/>`, 'aria-hidden="true"');
  }

  window.FathomArt = { coverSquid, barcode, watch, jellyfish, migration, depthChart, squidEye, squidAnatomy, soundingsMap, combJelly, anglerfish, marineSnow, whaleFall, snailfish, trenchProfile, submersible, lastLook };
})();
