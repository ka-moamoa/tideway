// These silent diagrams reuse the controls' shapes and colors. They have
// no timers, IDs or separate media requests, including in the offline build.
const lime='#c2f77c',sea='#6be2cf',ink='#112322'
const hand=`<path fill="#fff" stroke="#08161c" stroke-width="1.5" d="M-2 10V2a2 2 0 0 1 4 0v5c1-2 4-2 4 0 1-1 3-1 4 1 2-1 4 .4 4 3v4l-3 7H1l-7-9c-2-3 0-5 2-3l2 2Z"/>`

function tap(x,y,mode='tap'){
 return `<g transform="translate(${x} ${y})"><g class="lf-${mode}">
   <circle class="lf-wave" r="5" fill="none" stroke="#fff" stroke-width="1.8" vector-effect="non-scaling-stroke"/>
   <g class="lf-hand">${hand}</g>
 </g></g>`
}

// A schematic block with two intersections and a square by the river.
const map=`<path fill="#243b44" d="M0 0h120v78H0z"/>
 <path fill="#16516d" d="M0 0h120v4C88 0 50 21 0 8z"/>
 <path stroke="#427992" fill="none" d="M0 8C50 21 88 0 120 4"/>
 <path stroke="#0a1a23" fill="none" stroke-width="6" d="M-3 22 122 11M-3 50H122M-3 71H122M34 17V80M86 13V80"/>
 <path stroke="#728886" stroke-width="1" stroke-dasharray="4 5" d="M0 50H120M34 22V78M86 18V78"/>
 <path fill="#45606a" d="M0 27h13v18H0zM18 26h11v8H18zM18 36h7v8h-7zM38 23h7v21h-7zM74 21h8v23h-8zM92 18h23v9H92zM92 30h8v14h-8zM104 30h16v14h-16zM3 56h12v10H3zM18 56h11v10H18zM39 56h22v10H39zM66 56h15v10H66zM91 56h29v10H91z"/>
 <path fill="#36564e" d="M49 22h21v22H49z"/>`
const sprout=`<path d="M-7 10H7M0 10C4 4-4 2 2-5M1-3C0-8 4-11 10-11 10-5 7-2 1-3ZM0 3C-6 5-10 1-10-4-4-4 0-2 0 3Z" stroke-width="2.4" fill="none"/>`
const garden=`<g transform="translate(60 34)"><circle r="14" fill="${lime}" stroke="${ink}" stroke-width="2"/><g transform="scale(.81)" stroke="${ink}">${sprout}</g></g>`
const flood=`<path d="M0 32Q24 24 38 36T78 30Q95 24 120 40V78H0Z" fill="#139bca" opacity=".59"/>
 <path d="M-2 42q6-4 12 0t12 0m2 19q6-4 12 0t12 0m17-16q6-4 12 0t12 0m0 21q6-4 12 0t12 0" stroke="#8be2f3" fill="none" stroke-width="1.6"/>`

function chart(x,w){
 const bars=[2,3,4,6,10,14,22,28,26,19,12,15,9,6,4,2]
 return `<g transform="translate(${x} 47) scale(${w/96} 1)">
   <path d="M0 0H96" stroke="#6e8894"/>
   <g fill="#7bc9fc">${bars.map((h,i)=>`<rect x="${i*6}" y="-${h}" width="4" height="${h}" rx="1.2"/>`).join('')}</g>
   <path d="M0-10C21 4 41-37 65-27Q85-24 96-12" stroke="${sea}" stroke-width="2" fill="none" vector-effect="non-scaling-stroke"/>
 </g>`
}
const cursor=`<path d="M0 16V51" stroke="${lime}" stroke-width="2.5"/><circle cy="16" r="5" fill="${lime}"/>`
const windows=Array.from({length:3},(_,i)=>`<path stroke-width="4" stroke-dasharray="5 4" d="M13 ${30+i*9}h20M48 ${20+i*9}h23M87 ${32+i*9}h20"/>`).join('')

const films={
 pin:()=>`${map}
   <ellipse cx="59" cy="50" rx="13" ry="5" stroke="${lime}" stroke-width="1.5" fill="#163e36"/>
   <path d="M59 50C55 46 43 35 43 25a16 16 0 0 1 32 0C75 35 63 46 59 50Z" fill="${lime}" stroke="${ink}" stroke-width="2"/>
   <circle cx="59" cy="25" r="6" fill="${ink}"/>${tap(65,32)}`,
 play:()=>`${chart(47,63)}
   <circle cx="25" cy="36" r="16" fill="${lime}"/>
   <path fill="${ink}" d="M21 28 33 36 21 44Z"/>
   <g transform="translate(48)"><g class="lf-clock">${cursor}</g></g>
   ${tap(30,41)}`,
 scrub:()=>`${chart(12,97)}
   <g transform="translate(21)"><g class="lf-scrub">${cursor}${tap(0,23,'drag')}</g></g>
   <path stroke="${lime}" stroke-width="2" fill="none" d="M25 61H87M82 56l5 5-5 5"/>`,
 impact:()=>`${map}
   <g class="lf-after" fill="none" stroke-width="5">
     <path d="M34 21V78M0 50H122M86 16V77" stroke="#37c7e1"/>
     <path d="M34 50H86V16" stroke="#ffb436"/>
     <path d="M86 50V78" stroke="#ff6243"/>
     <path fill="#ff6243" d="M92 56h28v10H92z" stroke="none"/>
   </g>
   <rect x="39" y="11" width="42" height="38" rx="10" fill="#12262b" stroke="${lime}" stroke-width="1.6"/>
   <path stroke="${lime}" fill="none" stroke-width="2.4" d="M60 18 73 24 60 30 47 24ZM47 30l13 6 13-6M47 36l13 6 13-6"/>
   ${tap(69,37)}`,
 build:()=>`<rect x="9" y="17" width="38" height="35" rx="9" fill="${lime}"/>
   <path stroke="${ink}" stroke-width="2.5" fill="none" d="M28 32 17 43l3 3 11-11M24 23h5l4 2 5 5-5 6-6-5v-4l-3-4Zm8 14 7-8"/>
   <path stroke="${sea}" fill="none" stroke-width="2.4" d="M54 35H66M61 30l5 5-5 5"/>
   <rect x="73" y="17" width="38" height="35" rx="9" fill="#233e38" stroke="${lime}" stroke-width="1.5"/>
   <g transform="translate(92 35)" stroke="${lime}">${sprout}</g>
   ${tap(33,41,'tools')}`,
 place:()=>`${map}
   <circle cx="60" cy="34" r="22" fill="#204936" fill-opacity=".8" stroke="${lime}" stroke-width="2.5" stroke-dasharray="6 5"/>
   <g class="lf-after">${garden}</g>${tap(65,39)}`,
 compare:()=>`${map}${garden}
   <g class="lf-wet">${map}${flood}</g>
   <g class="lf-divider">
     <path stroke="#fff" stroke-width="2" d="M0 0V78"/>
     <circle cy="37" r="13" fill="#10242c" stroke="#fff" stroke-width="2"/>
     <path d="M-3 33l-5 4 5 4M3 33l5 4-5 4" stroke="#fff" fill="none" stroke-width="2"/>
     ${tap(0,43,'drag')}
   </g>`,
 power:()=>`<path d="M7 55V22H38V55M41 55V10H78V55M82 55V24H113V55" fill="#203741"/>
   <g stroke="#101e29">${windows}</g><g class="lf-out" stroke="#ffd17e">${windows}</g>
   <path d="M3 68H117" stroke="#537483" stroke-dasharray="5 4"/>
   <g class="lf-after">
     <ellipse cx="96" cy="61" rx="18" ry="5" fill="#b67f43"/>
     <path d="m90 37-10 24h32l-10-24" fill="#ffce73" opacity=".38"/>
     <path d="M96 37V62" stroke="#f4dca7" stroke-width="2"/>
     <path d="M90 37h12" stroke="#ffefaf" stroke-width="5"/>
   </g>
   <rect x="9" y="25" width="38" height="31" rx="8" fill="${lime}"/>
   <path stroke="${ink}" fill="none" stroke-width="2.4" d="M23 33h-6v15h5M31 33h4v15h-5M39 39v3M28 34l-5 7h6l-5 7"/>
   ${tap(32,46)}`,
 bus:()=>`${map}
   <path d="M18 50H101" stroke="${sea}" stroke-width="4"/>
   <g stroke="${ink}" stroke-width="2" fill="${lime}"><circle cx="18" cy="50" r="6"/><circle cx="101" cy="50" r="6"/></g>
   <g class="lf-bus" stroke="${ink}" stroke-width="1.8">
     <path d="M-16 43V26Q-16 23-13 23H9Q12 23 13 26L17 36V43Z" fill="#ffcf77"/>
     <path d="M-12 27h5v7h-5zm9 0h5v7h-5zm9 0h4l2 7H6Z" fill="${ink}" stroke="none"/>
     <circle cx="-9" cy="43" r="3.7" fill="#fff"/><circle cx="10" cy="43" r="3.7" fill="#fff"/>
   </g>${tap(21,47)}`
}

export function lessonFilm(kind){
 if(!Object.hasOwn(films,kind))return ''
 return `<svg class="lessonFilm" viewBox="0 0 120 78" aria-hidden="true" focusable="false" stroke-linecap="round" stroke-linejoin="round">${films[kind]()}</svg>`
}
