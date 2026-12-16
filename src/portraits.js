// Original character art for the six fictional neighbors. Public entry point
// takes a campaign turn, so a rewind also rewinds the people in the story.
const ink='#202337',cream='#fff3cf',gold='#ffcf51',teal='#186462'
const shape=(color,d)=>`<path fill="${color}" d="${d}"/>`
const pen=(color,w,d)=>`<path stroke="${color}" stroke-width="${w}" fill="none" d="${d}"/>`
const oval=(color,x,y,rx,ry=rx)=>`<ellipse fill="${color}" cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"/>`
const mirror=art=>`<g transform="translate(120 0) scale(-1 1)">${art}</g>`
const fade=(alpha,art)=>`<g opacity="${alpha}">${art}</g>`

// Light catches the same side of each face, hair and skyline.
function sky(color,far,near,reverse=false){
 const shore=oval(cream,18,40,14)+shape(cream,'M70 26h18q9-14 19-2l8 2h5v3H67Z')+
   shape(far,'M0 78l9-6 8 1 4-5 18 6 33-1 21 3 7-4 7 1 7-5 6 1v51H0Z')+
   pen(cream,1.6,'M2 81h14m-4 5h13m74-6h16m-9 5h6')+
   shape(near,'M0 84l11 14-5-17 10 15-2-10 10 14 3-4 1 15h64l5-19 1 7 10-19-5 19 11-11-9 16 15-8v24H0Z')+
   pen(ink,1.5,'M94 44q4-1 7 3 1-4 6-5M103 52q3-1 5 2 1-3 5-4')
 return shape(color,'M0 0h120v120H0Z')+(reverse?mirror(shore):shore)
}
const eye=(x,y,w=6,h=3.4)=>`<g transform="translate(${x} ${y}) scale(${w/6} ${h/3.4})">`+
 shape(cream,'M-6 0Q0-6 6 0 1 5-6 0')+oval(ink,.6,0,2.85,3.1)+oval('#fff',1.7,-1,.86)+
 pen(ink,1.45,'M-6.2-.3Q0-6 6 0')+'</g>'
const smile=(x,y,k=1)=>`<g transform="translate(${x} ${y}) scale(${k})">`+
 shape('#762e36','M-11-2Q-3 0 0-.3L3-.1 10-2Q1 11-11-2')+shape(cream,'M-9-1.4Q1 .65 8-1.1 2 5-9-1.4')+'</g>'
const worried=(x,y,color='#6e2634')=>`<g transform="translate(${x} ${y})">`+
 pen(color,2.25,'M-7 1Q1-2 7 0')+pen(color,1,'M-2 2L2 2')+'</g>'
function glasses(color,x1,x2,y,r){
 return pen(color,2.25,`M${x1-r} ${y-2}l-9-2m${2*r+9} 2q${(x2-x1-2*r)/2}-3 ${x2-x1-2*r} 0m${r*2} 0 4-2`)+
  [x1,x2].map(x=>`<g transform="translate(${x} ${y})">`+
    pen(color,2.35,`M${-r}-2Q${-r}-8 0-8T${r}-2Q${r} 8 0 8T${-r}-2Z`)+
    pen(cream,1.2,`M${3-r}-2l2-2`)+'</g>').join('')
}
function age(years,concerned){
 const part=Math.max(0,Math.min(1,(years-32)/50))
 const mix=(a,b)=>Math.round(a+(b-a)*part)
 const tone=(r,g,b)=>`rgb(${mix(r,222)},${mix(g,225)},${mix(b,215)})`
 return {years,concerned,hair:tone(31,32,49),glint:tone(67,63,81),
   copper:tone(129,51,52),copperLight:tone(195,87,53),
   silver:arts=>fade(Math.min(1,part*1.46),arts),
   lines:d=>fade(Math.max(0,part-.16),pen('#6c383c',1.15,d))}
}

// Zora Bell, school garden coordinator. Seed-print headband, high puff and hoop.
function zora({years,hair,glint,silver,lines,concerned}){
 const skin='#af5941',lit='#d77a4e',shade='#72363a'
 return sky('#ff9866','#bf5e59','#753f50')+
 shape(hair,'M31 63Q18 58 21 47 14 43 19 35 14 27 21 22 21 11 32 11 36 1 46 5 54-3 63 5 75 0 79 11 90 9 92 20 101 24 95 33L88 51 74 54Z')+
 shape(glint,'M24 24Q24 14 34 15 38 6 47 10 55 2 64 11 58 9 51 15 43 11 37 19 30 18 24 24M69 9Q77 7 79 16 88 14 90 23 83 18 77 21Z')+
 silver(pen(cream,2,'M28 21q3-5 8-4 2-6 9-6M66 11q8-1 10 6M24 26q5-3 7-1'))+
 shape('#db7539','M22 49Q38 10 81 29L87 39Q56 27 31 59Z')+
 shape(gold,'M21 45Q38 10 80 27L85 34Q54 20 28 53Z')+
 shape(gold,'M34 35Q15 37 14 22 28 20 34 31 31 15 45 15 46 30 34 35')+
 shape(cream,'M42 30q0-4 5-4-1 4-5 4m10-4q0-4 6-3-3 4-6 3m10 0q2-4 7-2-2 4-7 2m10 1q2-3 7 1-3 2-7-1M20 26q5-1 8 3-4 1-8-3')+
 shape('#efb56a','M8 123Q9 102 31 96L53 89 75 91Q107 94 116 123')+
 shape('#ffe4af','M65 95L88 94Q111 96 117 122H43Z')+
 shape(skin,'M44 70L71 78 73 94Q65 109 43 101L35 95Q45 90 44 70')+
 shape(shade,'M44 73L71 79 71 86Q55 89 44 96L39 93Z')+
 shape(skin,'M36 45Q47 26 76 32 88 38 86 56L88 62Q88 77 74 85 57 90 41 72L33 68Q25 68 24 57 23 49 33 52Z')+
 shape(lit,'M53 36Q64 31 75 33 85 37 84 54L85 63Q84 75 72 82L61 81Q46 75 45 66L56 61 49 55 52 49 43 45Z')+
 shape(hair,'M32 54L28 50Q47 24 81 31L85 41Q78 40 74 34 64 40 57 36 52 42 45 41 43 48 38 47L36 57Z')+
 silver(pen(cream,2,'M33 50l8-10M38 48l5-7M75 32q4 6 9 6'))+
 pen(shade,2,'M28 57q4-2 5 4m29-6 1 7 5 2-4 2-4-1')+
 shape(ink,concerned?'M43 50Q49 46 56 44L58 47Q48 49 43 50M70 45Q78 47 82 49L80 50 69 48Z':'M43 50Q51 42 58 48L57 50Q50 47 43 50M70 48Q76 42 82 48L81 49Q75 47 71 51Z')+
 eye(51.5,54,6)+eye(76,53,5.2)+
 fade(.54,oval('#c9513b',50,63,6,3)+oval('#c9513b',80,61,4,2.7))+
 (concerned?worried(64,73):smile(64,72,1.09))+lines('M43 55l-3 1m4 2-3 2m14 8-4 4m25-7 2 4')+
 (years>=52?glasses('#453044',51,76,54,10.4):'')+
 pen(gold,2.8,'M34 65C24 68 27 83 34 83S42 70 38 67')+oval(cream,34,66,2)+
 shape(teal,'M30 95L39 92 45 111H76L81 93 88 95 85 121H37Z')+
 shape('#2d9381','M38 111H86V121H38Z')+oval(gold,43,113,1.9)+oval(gold,79,113,1.9)
}

// Leon Hayes, bicycle mechanic. A canvas cycling cap and a forked beard.
function leon({hair,glint,silver,lines,concerned}){
 const skin='#854435',lit='#af6043',shade='#522b32'
 return sky('#66c9be','#268780','#10546a',true)+mirror(
 shape('#255275','M0 122Q10 95 29 94L34 82 74 83 86 96Q105 97 120 117V122Z')+
 shape('#4e90a5','M0 122L9 106 33 96 46 122M79 122L85 94Q111 97 116 122')+
 shape(gold,'M39 96L74 91 77 123H47Z')+
 shape(skin,'M37 72L70 79 72 103 53 109 31 96Z')+
 shape(shade,'M39 73L68 82 71 100 53 101 36 87Z')+
 shape('#20415c','M33 84L51 110 55 124H45L23 99Z')+
 pen('#84c3ca',1.8,'M30 92l13 22m36-13-3 16')+
 shape(hair,'M26 42Q22 62 36 77L79 54 86 29Z')+
 shape(skin,'M33 41L77 28Q88 36 86 58L89 70Q87 91 72 93L51 86 37 69Q26 72 24 58 24 50 32 53Z')+
 shape(lit,'M45 42L81 35 84 55 79 60 88 65 83 75 72 82 50 76 44 64 55 60 43 52Z')+
 pen(shade,2.4,'M28 58q4-2 5 4m33-7q1 6 5 8l-4 3-6-1')+
 shape(hair,'M30 52L28 37 40 39 38 52 33 58ZM36 64Q42 64 47 69L57 71Q70 63 82 69L86 62Q96 87 78 95L69 98 65 95 59 96Q35 87 36 64')+
 shape(glint,'M37 66L43 70 50 79 51 75 60 87 63 85 69 93 76 90 82 92 71 96 62 93 52 91 44 84Z')+
 (concerned?worried(67,77,'#341e2a'):shape('#341e2a','M54 77Q66 73 80 75 68 87 54 77')+shape(cream,'M56 76L78 75Q67 81 56 76'))+
 silver(pen(cream,1.9,'M39 71l4 8m1-5 5 9m4 1 6 5m4 0 3 3m5-4 1 5m9-8 4-5M32 44l2 7M46 70l3 3'))+
 shape(hair,concerned?'M43 49L57 44 60 47 46 51ZM70 44L83 47 83 50 70 48Z':'M43 50Q48 45 58 46L59 50 47 50ZM70 47Q76 43 83 46L83 49 71 51Z')+
 eye(52,55,6,2.9)+eye(77,54,5.1,2.8)+lines('M44 54l-4-1m4 4-4 2m18 4-5 3m23-4 4 3')+
 shape('#bf4033','M20 50Q12 19 44 12 75 3 88 32L94 37 36 47Z')+
 shape('#f6653f','M24 38Q21 16 49 11 69 10 78 23L66 31 36 34Z')+
 pen('#ffe090',2,'M63 13q-15 9-10 22')+
 shape('#762633','M33 44Q49 31 87 29L107 36Q99 41 86 41L42 44Z')+
 shape('#ff964a','M28 43Q64 21 91 29L107 36Q69 32 28 43')+
 oval(cream,69,21,4.7)+pen('#c84331',1.8,'M66 22l6-2')
 )
}

// Tess Nguyen, ferry deckhand. Windblown bob and a high-visibility rain shell.
function tess({years,hair,glint,silver,lines,concerned}){
 const skin='#e1905d',lit='#ffc080',shade='#ac5040'
 return sky('#9bdae2','#51aac8','#287395',true)+mirror(
 shape(hair,'M12 86Q22 73 15 51C7 25 29 9 53 10Q82 1 94 39L94 70Q96 78 103 80L92 82 98 89Q84 104 47 97L28 94 30 97Q14 95 12 86')+
 shape(glint,'M16 50Q13 20 47 15 24 25 16 50M24 58Q30 80 20 84 36 81 24 58M88 46Q89 72 96 79L89 76Z')+
 shape('#b63934','M11 119Q13 104 30 101L17 82Q18 79 44 83L74 83Q95 76 102 84L90 99 112 119Z')+
 shape(skin,'M44 68L70 75 73 98 62 115 39 95Z')+
 shape(shade,'M43 75L69 82 69 90 44 97 39 91')+
 shape(skin,'M34 44Q43 28 65 25L84 39Q88 49 87 63L85 76Q81 82 70 87Q49 86 37 68 27 70 25 59 26 53 32 55Z')+
 shape(lit,'M48 37L73 29 84 44Q87 57 84 66L87 69Q82 83 70 85L58 81 47 68 46 61 56 55 45 49Z')+
 shape(hair,'M25 55L18 41 43 19Q63 6 77 21L90 42Q70 42 67 28 57 45 44 48L51 40Q35 50 41 74 30 70 34 55Z')+
 shape(glint,'M31 43Q41 26 60 23 44 31 31 43M70 22Q77 24 82 34Z')+
 silver(shape(cream,'M30 54Q28 38 54 29 36 40 34 55M66 25Q63 35 50 43L60 33ZM80 26L87 39 84 37Z'))+
 pen(shade,1.85,'M28 59l4 4m36-8 3 8-5 1')+
 shape(ink,concerned?'M44 50L60 44 60 47 44 50M72 44L84 47 83 48 72 47Z':'M44 50Q50 44 60 47L60 49Q53 47 44 50M72 46Q78 42 84 47L74 48Z')+
 eye(54,54,6,2.8)+eye(78,53,5,2.7)+
 pen(ink,1.2,'M49 53l-3-2m36 1 2-2')+
 fade(.5,oval('#eb6b53',50,62,6,3)+oval('#eb6b53',81,61,4,3))+
 oval('#74343a',54,67,.85)+
 (concerned?worried(67,72,'#98393b'):shape('#bb473c','M56 71L65 70 67 71 70 70 77 69Q71 80 62 76Z')+
 pen('#70323c',1.25,'M56 71Q65 75 77 69'))+
 lines('M46 54l-4 1m5 2-3 2m12 8-4 5m26-6 2 3M61 80l6 1')+
 (years>=51?glasses('#224962',53,78,54,9.8):'')+
 oval(cream,32,68,2.5)+(years>=31?oval(gold,29,65,1.4):'')+
 shape('#15415d','M35 93Q65 107 80 92L81 122H36Z')+
 pen(cream,3,'M44 103q16 7 32 1m-28 7q11 5 27 1')+
 shape('#ef5036','M4 122L15 102 33 98 21 78Q48 81 62 114L70 122ZM70 122Q75 96 99 80L94 96 110 103 117 122Z')+
 shape('#ff8a45','M5 122L16 103 31 99 24 83Q35 89 42 101L29 105 27 122ZM101 99L106 101 113 115 100 112Z')+
 pen('#ffef93',3.6,'M32 88L57 115M94 88L77 111')+
 pen(ink,2,'M48 108l-1 10m36-10-1 10')
 )
}

// Ruth Cole, quilter. Soft silver curls, tortoiseshell readers and a pieced collar.
function ruth({hair,glint,silver,lines,concerned}){
 const skin='#994934',lit='#bc6346',shade='#6d3031',rose='#8b2945'
 return sky('#fdcd6f','#f18462','#a84a52')+
 shape('#215e5b','M5 122Q15 91 42 91L72 89Q100 90 117 122Z')+
 shape(skin,'M41 73L69 78 75 93 59 111 36 93Z')+
 shape(shade,'M41 73L69 78 70 91 44 97 39 92Z')+
 shape(hair,'M33 70Q17 69 19 57 11 52 17 44 9 35 19 29 14 18 29 17 30 7 43 10 49 1 58 8 68 2 73 11 84 7 85 19 97 20 92 33 100 41 90 47L84 57Z')+
 shape(glint,'M20 34Q20 22 32 22 34 13 45 16 49 8 58 15 70 10 73 20 82 17 84 25L64 31Z')+
 silver(shape(cream,'M22 29Q23 22 32 24 34 14 45 18 50 9 57 17 64 12 69 19 59 18 59 23 49 16 46 24 40 19 35 27ZM19 38Q20 28 31 32L28 36ZM77 17Q84 17 82 23Z'))+
 shape(skin,'M33 44Q43 22 73 26L87 42 87 61Q89 78 74 85 70 91 57 88 40 84 35 71 24 71 24 59 25 53 32 54Z')+
 shape(lit,'M49 35Q59 27 76 32L85 43 83 58 87 64Q85 78 75 82L66 87 52 82 43 70 46 63 55 57 45 49Z')+
 shape(hair,'M32 57Q20 43 31 29L64 19 83 25 88 43Q76 43 74 32 67 40 59 34 50 42 45 37 44 46 37 46L36 54Z')+
 silver(shape(cream,'M31 52L25 41Q29 36 36 42 41 35 46 35 41 44 36 44L35 56ZM61 29Q67 26 72 31L67 34Z'))+
 pen(shade,2.1,'M28 59q3-2 5 3m31-8 1 7 5 3-6 3-6-2')+
 shape(ink,concerned?'M41 51Q49 46 57 43L57 47Q49 48 41 51M69 44L83 47 82 49 68 47Z':'M41 51Q48 42 57 48L56 50Q50 47 41 51M69 47Q76 42 83 47L82 49Q75 46 70 50Z')+
 eye(51,55,5.5,2.6)+eye(76,54,5.4,2.5)+
 lines('M44 58l-4 2m4 0-2 2M56 68q-4 1-4 6m24-7q3 1 3 5M55 40l10-1m-11 4 12-1M59 81q4 2 9 0')+
 glasses('#67213c',51,76,57,11.3)+
 (concerned?worried(65,73):shape(rose,'M52 71L62 71 65 72 68 70 76 70Q66 84 52 71')+
 shape(cream,'M55 72Q66 74 74 71 66 78 55 72'))+
 oval(gold,32,69,4.1)+oval('#ba6c2a',32,69,2)+oval(cream,31,68,1.3)+
 shape(rose,'M7 121L20 101 35 93 58 108 76 91 91 97 110 121Z')+
 shape('#ea654d','M22 100L35 93 58 108 76 91 89 98 60 122Z')+
 shape('#ffcd55','M24 99L38 95 36 107ZM40 97L54 107 39 109ZM42 111L58 109 58 120ZM60 109L74 109 61 119ZM64 105L75 93 76 104ZM78 92L88 98 77 104Z')+
 pen(cream,2,'M31 108L44 117M86 105L76 116')
}

// Sam Brooks, electrician. A dark green overshirt and safety suspenders.
function sam({copper,copperLight,silver,lines,concerned}){
 const skin='#df8558',lit='#ffb782',shade='#ac4a38',red=copper
 return sky('#accb7d','#559475','#285165',true)+mirror(
 shape(teal,'M2 123L14 102 38 93 69 86Q102 94 118 123Z')+
 shape(cream,'M37 99L70 93 74 121H45Z')+
 shape(skin,'M36 74L68 81 70 101 56 109 33 92Z')+
 shape(shade,'M41 76L68 81 69 96 50 95 35 91Z')+
 shape(red,'M27 67Q16 62 21 43L32 22 65 20 84 39 81 59Z')+
 shape(skin,'M29 57Q20 49 21 63 22 70 34 70L48 85 74 90 86 75 86 56 83 34 53 26 37 34Z')+
 shape(lit,'M40 35L78 31 84 46 83 59 87 64 81 75 65 82 46 72 39 60 52 55 42 51Z')+
 pen(shade,1.8,'M25 59l5 6m34-11 6 10-6 2')+
 shape(red,'M22 53Q20 46 17 38L11 38Q12 24 30 22L22 17 54 17Q72 10 85 16L80 20 94 23Q87 38 65 36L70 31 46 37 48 32Q35 35 32 54ZM34 61Q41 76 48 75L63 67Q74 67 83 73L87 66 88 78 80 92 62 94 45 86 34 75Z')+
 shape(copperLight,'M21 33Q26 25 55 23L47 27ZM59 25L82 19Q76 26 59 25M42 78L57 88 48 86Z')+
 silver(shape(cream,'M23 45L29 37 27 51ZM32 36L53 27 35 39ZM40 77L57 88 51 87ZM67 87L77 81 74 88Z'))+
 shape(red,concerned?'M40 47L57 42 58 46 40 49ZM69 43L84 47 84 49 69 46Z':'M40 46Q45 43 58 46L57 49 39 49ZM69 47Q79 43 84 47L83 49 70 50Z')+
 eye(50,54)+eye(77,54,5.2)+
 lines('M38 55l-3 1m3 2-3 2m11 3 7 1m22 0 6-2M59 41h9')+
 glasses('#104458',49,77,55,10.8)+
 [42,49,57,72,80].map((x,i)=>oval('#ba5c3b',x,i%2?67:65,1.05)).join('')+
 (concerned?worried(65,76,ink):smile(65,76,.97))+
 shape('#2d8474','M23 96L32 85 56 116 40 110 32 115ZM70 96L86 91 78 110 69 105 60 119Z')+
 shape(gold,'M21 100L30 94 38 121H26ZM87 93L97 99 89 121H78Z')+
 pen(cream,3,'M24 106l8-3m53 0 8 3')
 )
}

// Imani Reed, audio student. Braids tipped with beads and headphones at her collar.
function imani({years,hair,glint,silver,lines,concerned}){
 const skin='#823f35',lit='#a75740',shade='#552532'
 const braids='M16 101Q27 66 23 51T33 25M21 113Q36 80 30 42M32 109Q40 94 37 68M94 109Q84 79 91 52T82 27M104 101Q94 85 97 59'
 return sky('#f39185','#b66175','#6d435f')+
 shape(hair,'M19 79Q11 19 48 13C85 4 104 26 96 80L85 105H29Z')+
 pen(hair,9,braids)+pen(glint,2.15,braids)+
 shape('#7e507d','M3 122Q17 91 46 90L75 90Q105 97 117 122Z')+
 shape('#dd827f','M0 123L21 100 37 123ZM76 122L93 99 115 122Z')+
 shape(skin,'M45 69L70 72 74 97 57 111 37 95Z')+
 shape(shade,'M44 75L69 75 72 87Q61 87 43 94Z')+
 shape(skin,'M36 51Q22 43 27 60L37 67 45 77Q55 84 67 89 76 86 83 75L88 61 87 42Q66 6 38 42Z')+
 shape(lit,'M49 39Q55 32 74 32L85 47 82 56 87 61 82 73 71 85 59 83 45 69 45 61 56 56 45 48Z')+
 shape(hair,'M36 56L26 41 36 28 74 20 91 40Q80 39 69 28L58 38 59 33Q44 44 40 56Z')+
 pen(glint,2,'M32 41Q36 30 52 26M37 45Q42 34 56 29M43 44Q52 35 60 34M75 25Q82 31 89 34')+
 silver(pen(cream,1.8,'M39 43Q45 32 55 30M35 45L30 53M84 34L76 28M23 51L23 80M94 45L93 72'))+
 pen(shade,2,'M30 54l4 5m30-5 4 8-6 4-4-2')+
 shape(ink,concerned?'M45 49Q51 45 58 44L58 47 45 49M70 44L82 48 81 49 70 47Z':'M45 49Q51 42 59 48L58 50Q51 46 45 49M70 47Q77 42 83 48L71 50Z')+
 eye(52,54,5.9,3.7)+eye(77,54,5.3,3.6)+pen(ink,1.7,'M43 50l4 4m35 0 3-4')+
 (concerned?worried(65,73,'#542238'):shape('#72293c','M53 70L61 71 65 72 69 71 75 70Q68 82 53 70')+
 shape(cream,'M55 71Q64 75 74 71 66 78 55 71'))+
 lines('M45 56l-3 1m12 11-2 4m24-4 2 3M62 80h5')+
 oval(gold,32,65,3)+oval(cream,32,64,1.5)+(years>=26?oval(cream,29,61,1.3):'')+
 shape('#f47333','M21 36Q49-3 88 23L94 32Q61 6 21 43Z')+
 (years>=31?pen('#4cc9ba',3.4,'M24 73l8 1m58 3 6-1'):'')+
 pen(gold,2.6,'M25 34Q55 5 87 26M15 89l7 2m-8 3 7 2m3-19 8 1m58 3 6-1m-6 5 7-1')+
 shape(ink,'M30 91Q61 118 88 93L81 109 59 116 32 109Z')+
 oval('#243e54',38,96,13,15)+oval('#243e54',79,98,13,15)+
 oval('#4cc9ba',35,96,9.5,12)+oval('#4cc9ba',82,98,9.5,12)+
 pen(cream,1.6,'M31 95l-1 4m4-7-1 9m4-6-1 3m43-2 1 4m2-7 2 10m1-7 1 4')+
 (years>=46?pen(cream,1.8,'M58 105l4 5 5-5')+oval(gold,62,111,2):'')
}

const artists=[zora,leon,tess,ruth,sam,imani]
const initialAges=[32,46,26,54,29,21]
export function portrait(site,i,turn=0,concerned=false){
 const index=(site==='pin'?3:0)+i
 if(!Number.isInteger(i)||i<0||i>2)return ''
 const years=initialAges[index]+5*Math.min(6,Math.max(0,Math.trunc(turn)||0))
 return `<svg xmlns="http://www.w3.org/2000/svg" class="residentPortrait" aria-hidden="true" focusable="false" style="border-radius:50%;display:block" width="100%" height="100%" viewBox="0 0 120 120" fill="none" stroke-linecap="round" stroke-linejoin="round">${artists[index](age(years,concerned))}</svg>`
}
