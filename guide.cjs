const {readFileSync:read,writeFileSync:write}=require('fs')
const {marked}=require('marked')
const txt=p=>read(p,'utf8'),b64=p=>read(p).toString('base64')
// Keep local references inside the single-file guide. Long source scripts
// and data regeneration commands remain in the companion source archive.
const anchors={
  'CAMPAIGN.md':'campaign','FORECAST.md':'forecast','HISTORICAL.md':'historical','STORMS.md':'storms','HISTORY.md':'history','WORKSHOP.md':'workshop','MISSIONS.md':'missions','PLAYBOOK.md':'playbook','COMPARISON.md':'compare','DRILL.md':'drill',
  'community.md':'community','COMMUNITY.md':'community','MODEL.md':'model','network.md':'roads',
  'HYDROLOGY.md':'audit','FREQUENCY.md':'frequency','WN3.md':'wn3','README.md':'weather-file-format',
  'ADDRESSES.md':'addresses','PLACES.md':'places','DATA.md':'downtown','Debby.md':'debby','Evidence.md':'review'
}
function render(body){
 return marked.parse(body)
  .replace(/href="([^":]+\.md)(?:#[^"]*)?"/g,(whole,path)=>{
   const id=path.endsWith('pin/DATA.md')?'pin':anchors[path.split('/').pop()]
   if(!id)throw Error('Missing guide section for '+path)
   return 'href="#'+id+'"'
  })
  .replace(/<h3>(Convert an ensemble CSV|Read one day from Google Cloud Storage|Convert one series for the sandbox|Prepare the CSV)<\/h3>/g,
    (_,title)=>'<h3 id="'+title.toLowerCase().replaceAll(' ','-')+'">'+title+'</h3>')
  .replaceAll('<table>','<div class="table" tabindex="0"><table>').replaceAll('</table>','</table></div>')
  .replaceAll('<a href="https:', '<a target="_blank" rel="noopener noreferrer" href="https:')
}
const markdown=(path,until)=>txt(path).split(until)[0].trim()
const section=(k,title,body,after='')=>'<section id="'+k+'"><a class="back" href="#contents">Contents ↑</a><h2>'+title+'</h2>'+render(body.replace(/^# .+\n/,'').replace(/^(#{2,}) /gm,'#$1 '))+after+'</section>'
const figure=(file,alt,caption)=>'<figure><img src="data:image/webp;base64,'+b64('handbook/'+file+'.webp')+'" alt="'+alt+'"><figcaption>'+caption+'</figcaption></figure>'
const toc=[
 ['Play together',[['play','First round'],['place','Climate and community'],['historical','Historical campaign'],['campaign','30-year campaign'],['forecast','Forecast Challenge'],['missions','Four missions'],['workshop','Workshop controls'],['compare','Compare and navigate'],['trial','Try a pump'],['playbook','Two 12-credit plans']]],
 ['Community choices',[['storms','Storm library'],['history','Local storm history'],['community','Redlining and income'],['drill','Evacuation drill'],['roads','How access works'],['review','Literature review']]],
 ['Storms and data',[['frequency','Nine rainfall scenarios'],['debby','Debby experiment'],['weather-file-format','Import weather'],['wn3','WeatherNext 3 converter']]],
 ['Under the map',[['model','Model and build rules'],['audit','Flood model decisions'],['pin','Pin Point data'],['downtown','Downtown data'],['addresses','Address pins'],['places','Places and parks']]]
]
const contents=toc.map(([heading,items])=>'<div><b>'+heading+'</b>'+items.map(([id,title])=>'<a href="#'+id+'">'+title+'</a>').join('')+'</div>').join('')
const demo=JSON.parse(txt('examples/first-plan.json'))
const logo=txt('src/index.html').match(/<div class="logo">(.*?)<\/div>/)[1]
const intro=`Choose a trip that matters to you. Maybe it’s the walk to school or a drive to check on a neighbor. Follow that route as the water rises. If it closes, what else becomes harder?

**Start Here** opens with a flyover of Savannah. [Play four short lessons](https://ka-moamoa.github.io/tideway/play/#savannah/start) or choose **Campaign → Start Here** in the game. Each illustration shows the next action. Select the chapter name to replay a lesson you’ve opened. Choose **Exit lesson** to explore freely. With local storage enabled you can return through **? → Start Here** and continue where you stopped.

1. **Read a storm.** Select West Gaston Street. Press Play and move the marker to hour 19. Choose Impacts to see full-storm exposure.
2. **Plant a rain garden.** Open Build plan and plant at the marked site. Compare the same storm before and after the garden.
3. **Check road access.** Drag the white handle or use the arrow keys. Choose Access. In the model, just over a centimeter of water makes the difference between open and closed at hour 15. Both plans lose the road by hour 16.
4. **Plan the pickup.** In a separate Helene exercise, try backup power at Eastern Wharf. Choose one bus and then try the other. Who could travel earlier? Who had to wait?

These exercises use a 10-year rain scenario and recorded weather for Helene. The outage, road closures and ride requests are simulated. The night preview makes the outage visible. Tutorial decisions stay separate from your plans and campaigns. If you already have a Sandbox plan, **Return to my Sandbox** keeps it intact.

**Continue with my garden** brings your garden into an untouched Sandbox. Try **Build plan → Raise road → Raise here** on West Gaston Street. Check the road at hour 16, then see how many hours of access the deck adds across the storm. **Undo road** gives you back the credits. Choose **Show all controls** to skip this exercise, or **Explore freely** after you finish. **Baseline** shows the street without either project. **My plan** restores your changes. The map totals include other streets, which may still flood.

Choose **Other ways to play** at the end of the lessons to try a campaign or Forecast Challenge.

Open [Sandbox](https://ka-moamoa.github.io/tideway/play/#savannah) to start at hour 14 of a synthetic coastal storm. Choose **Flyover** to see the waterfront. Rewind, press Play and watch which streets change first.

Open **Campaign** for the [historical campaign](HISTORICAL.md) or manage the city for 30 years. Select [**Forecast**](FORECAST.md) to send a bus before you know which storm will hit. Choose **Missions** for four short challenges. **Discover** and **History** on the impact panel open clue cards and local stories. Use the **?** button to revisit this guide while playing. For an open-ended plan, start here.

Outside the guided lessons, choose **How to Play** (the play symbol inside a circle) for a short video. The game waits while you watch. You can turn on English captions or read the transcript. In the historical campaign, **Teaser** opens a 30-second introduction. **Back to tour** returns to the same moment. Choose **Back to game** or press **Escape** to continue playing.

1. **Inspect a block.** Choose **Impacts** to see the peak water reached at each location. Click a block to see the hour it peaked. A peak map combines different moments.
2. **Spend 12 credits.** Choose **Build plan**, use **Find exposed block** to locate a cluster, select an action and tap land. Try **Find cut road** to test road access. Select **Raise road** and tap a flooded segment. Undo and placement guidance are at the top of the panel. Switch between **My plan** and **Baseline**. Under **View breakdown**, look for both newly exposed buildings and buildings spared.
3. **Test access.** Choose **Access** and scrub through the day. The yellow points lost a path to the study boundary. A road can stay dry and still become isolated.
4. **Check who benefits.** In **Community**, choose a focus and compare local results under **Stress test**. Try **Evacuation drill** with different shuttle counts. Save before opening the other study area.
5. **Change the conditions.** Select the storm name. Try more rain, an earlier high tide, lower drainage capacity or loss of pump power. Run the same plan again. Save it to a local JSON file before leaving.`
const trial=`Download the sample below. In the Savannah simulator, load it using **Coastal storm → Import weather or plan**. Choose **Impacts**. The sample spends four credits on one pump. Eight remain. The peak number of isolated junctions drops from **${demo.baseline.maxIsolated.toLocaleString('en-US')} to ${demo.plan.maxIsolated.toLocaleString('en-US')}**. Six buildings fall below the exposure cutoff and no new buildings cross it. Turn off pump power and rerun the same storm. All the gains disappear. What would you spend the remaining credits on?

The example plan uses a different pump location from the Chatham Square comparison. Both the site and capacity are hypothetical. This exercise illustrates dependence on power. It does not establish the suitability of that site.`
const dataLink=`<a class="action" download="first-plan.json" href="data:application/json;base64,${b64('examples/first-plan.json')}">Download example plan</a>`
const historic=`Select **Coastal storm → Debby · WeatherNext 2 Mini → Run scenario** to use the built-in historical experiment. It covers August 5–6, 2024, from 8 a.m. to 8 a.m. EDT. Four [WeatherNext 2 Mini](https://huggingface.co/weathernext-community/weathernext2-mini) runs used reanalyzed ERA5 weather from before the event. A single 1° regional grid point supplies the entire study area. Each six-hour total was divided into six equal installments. The detailed street pattern comes from local terrain and modeling assumptions.

For a fair comparison, start with an empty plan and select each run in the storm settings. Use **Impacts** to compare the whole day. To see how much the choice of rainfall matters, leave sea level, drainage and pump power unchanged.`
const availableWeather=txt('README.md').split('## Weather file format')[1].split('\n## ')[0]
const comparison=markdown('COMPARISON.md').replace('## Find a familiar block',
 figure('compare','A shared clock and vertical divider compare the same view before and after a project.','Drag the divider to see both outcomes at the same location. Compare at several times, including after the rain stops.')+'\n\n## Find a familiar block')
const river=figure('river','Aerial view of the Savannah riverfront with storm playback and impact controls.','Downtown includes part of Hutchinson Island. Switch to Pin Point from Community or Search for a separate view of the marshes, roads and nearby neighborhoods.')
const html=`<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Tideway • Savannah flood-resilience field guide</title><meta name="viewport" content="width=device-width,initial-scale=1">
<style>
@font-face{font-family:Manrope;src:url(data:font/woff2;base64,${b64('node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2')});font-weight:200 800}
*{box-sizing:border-box}body{margin:0;background:#f6f7f2;color:#13292b;font:520 16px/1.7 Manrope,Arial,sans-serif}
header{background:#11272d;color:#f7fbf6}
.wrap,main{width:min(900px,88%);margin:auto}
nav{display:flex;gap:22px;align-items:center;padding:24px 0;flex-wrap:wrap}
nav b{font-size:23px;display:flex;align-items:center;gap:10px;letter-spacing:-.6px;margin-right:auto}
svg{width:32px;color:#c2f77c}nav a{font-size:14px;color:#d1e8dc;text-decoration:none;font-weight:700}
h1,h2,h3{font-weight:800;line-height:1.15;letter-spacing:-.032em;text-wrap:balance}
h1{font-size:clamp(36px,6vw,66px);margin:40px 0 20px;max-width:790px}
header p{font-size:18px;color:#d8e8e6;max-width:710px;margin:0 0 23px}
.intro{padding-bottom:43px}
.action{display:inline-block;border-radius:10px;background:#c2f77c;padding:12px 20px;font-weight:800;font-size:15px;text-decoration:none;color:#12342a}
header .action:hover,.action:hover{background:#dbffab;color:#14352b}
section{padding:38px 0;border-bottom:1px solid #bdccc3}
h2{font-size:clamp(27px,3.8vw,39px);margin:0 0 20px}
h3{font-size:23px;margin:34px 0 14px}p,li{max-width:76ch;text-wrap:pretty}li{margin-bottom:12px}
a{color:#006454;text-underline-offset:3px}a:hover{color:#138369}
figure{margin:27px 0 0}img{display:block;width:100%;border-radius:13px}
figcaption,footer{font-size:14px;color:#48615e;margin-top:11px}
.table{overflow:auto;margin:20px 0 26px}
table{border-spacing:0;border-collapse:collapse;font-size:14px;line-height:1.55;width:100%;min-width:630px}
th{background:#203d40;color:white;font-size:13px}
td,th{text-align:left;vertical-align:top;padding:12px 14px}
tr td{border-bottom:1px solid #d1dcd6}
tbody tr:nth-child(odd){background:#e7eee8}
td:first-child{font-weight:760;min-width:135px}
#debby td:not(:first-child),#debby th:not(:first-child){font-variant-numeric:tabular-nums;text-align:right}
footer{padding:16px 0 52px}footer a{font-weight:700}
#contents{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:22px;padding:30px 0;border-bottom:1px solid #bdccc3}
#contents b,#contents a{display:block}#contents b{margin-bottom:7px}#contents a{font-size:14px;line-height:1.55;padding:3px 0}
.back{display:inline-block;font-weight:700;font-size:13px;line-height:1.3;margin-bottom:14px;color:#48615e}
h4{font-weight:800;font-size:19px;margin:24px 0 8px}
a:focus-visible,.table:focus-visible{outline:3px solid #dd8a1f;outline-offset:3px}
p,li,td,th{overflow-wrap:anywhere}
pre{font:13px/1.6 ui-monospace,monospace;background:#163338;color:#f7fbf6;overflow:auto;padding:16px;border-radius:10px}
code{font-size:.9em}pre code{font-size:inherit}
.secondary{margin:0 10px 0 18px;color:#d8e8e6;font-weight:700;font-size:15px}
header a:hover{color:#c2f77c}
@media(max-width:800px){#contents{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:450px){.secondary{display:block;margin:15px 0 0}}
@media print{.back,.secondary,#contents{display:none}pre{white-space:pre-wrap;overflow-wrap:anywhere;color:#162f31;background:white}.table{overflow:visible}h4{break-after:avoid}}
@media(max-width:680px){nav{gap:10px 15px}nav b{width:100%}h1{margin-top:20px}body{font-size:15px}.wrap,main{width:90%}.table{margin-right:-5vw}}
@media print{body{background:white;font-size:10pt}header,header p,th{background:white;color:#162f31}header .wrap,main{width:100%}.intro{padding-bottom:0}nav a,.action,figure{display:none}h1{margin:0 0 12px;font-size:27pt}h2{font-size:19pt}h3{font-size:14pt}h2,h3{break-after:avoid}section{padding:18px 0}table{min-width:0;font-size:9pt}td,th{padding:6px}tr{break-inside:avoid}p,li{max-width:none}}
</style></head><body>
<header id="top"><div class="wrap"><nav><b>${logo}</b><a href="#play">Play</a><a href="#campaign">Campaign</a><a href="#community">Community</a><a href="#frequency">Storms</a><a href="#review">Literature review</a><a href="#model">Model</a></nav>
<div class="intro"><h1>Keeping Savannah and Pin Point connected during a flood</h1>
<p>Tideway is a game for learning together. Bring a question about a place you know, compare two plans and ask what the simulation leaves out. The storm records are real. Street flooding, closures and residents’ stories are fictional.</p>
<a href="Tideway.html#savannah/start" class="action">Start Here</a><a href="Tideway.html#pin-point" class="secondary">Switch to Pin Point →</a></div></div></header>
<main>
<div id="contents" role="navigation" aria-label="Guide contents">${contents}</div>
${section('play','A first round at the riverfront',intro,river)}
${section('place','What shapes flood risk here?',markdown('PLACE.md'))}
${section('historical','Between storms · Historical campaign',markdown('HISTORICAL.md').replace('### What actually happened',figure('repairs','A repaired rain park in Yamacraw while East Park still has work left','The day Helene arrives, a new rain park is ready in one block while another needs more rides. This is one simulated outcome.')+'### What actually happened'),'<a class="action" href="Tideway.html#savannah/history/pair">Debby and Helene</a> <a class="action" href="Tideway.html#pin-point/history">Pin Point campaigns</a>')}
${section('campaign','Thirty years in six storms',markdown('CAMPAIGN.md').replace('## Try this first',figure('campaign','East Park and new teal roofs during the first five-year turn','The first storm in the Savannah campaign. Select a block to inspect it before investing.')+'\n\n## Try this first').replace('## Follow a neighbor through time',figure('park','Zora previews an East Park rain park after the first storm','Toggle Repairs and the next year to see the block during construction and after reopening.')+'\n\n## Follow a neighbor through time').replace('## Where should the mobile pump go?',figure('bus','Shuttle and coach routes during the 2035 storm','The raised street restored a coach route. Choosing it would miss eight urgent requests in East Park.')+'\n\n## Where should the mobile pump go?').replace('## How to earn 18 stars',figure('dispatch','Dispatch choices in the 2040 storm','Send the pump to one block. In Results, move the pump to test a different destination.')+'\n\n## How to earn 18 stars').replace('## Discoveries and local history',figure('end','Zora in East Park after thirty years of decisions','Open the neighborhood album from a portrait. Pick a year or press play to see how the neighborhood changed.')+'\n\n## Discoveries and local history'),figure('journal','Discovery clues in the workshop sandbox','Discoveries appear after the model demonstrates an effect.'))}
${section('forecast','Forecast Challenge',markdown('FORECAST.md'),'<a class="action" href="Tideway.html#savannah/forecast">Play East Park</a> <a class="action" href="Tideway.html#pin-point/forecast">Play Sweetfield</a>')}
${section('storms','Storm library',markdown('STORMS.md'),'<a class="action" href="Tideway.html#savannah/storms">Savannah replays</a> <a class="action" href="Tideway.html#pin-point/storms/matthew">Pin Point replays</a>')}
${section('history','Seven stories from Savannah and the coast',markdown('HISTORY.md'),figure('history','Storm history in the sandbox','Open a year for sources and a question to take back to the map.'))}
${section('missions','Four missions, twelve stars',markdown('MISSIONS.md'),figure('missionMenu','Four mission cards for Savannah and Pin Point','Open Missions beside Flyover to start a round. Each goal earns one star.')+'<a class="action" href="Playthroughs.html">Reveal the four playthroughs</a>')}
${section('workshop','Free build, rainfall odds and effects',markdown('WORKSHOP.md'))}
${section('compare','Compare, navigate and adjust graphics',comparison)}
${section('trial','What happens when a pump loses power?',trial,dataLink)}
${section('playbook','Can everyone still get home?',markdown('PLAYBOOK.md'))}
${section('community','Whose access changes?',markdown('geo/COMMUNITY.md','## Reproduction'),figure('historic','The grade D district around Yamacraw Village','Yamacraw Village on the 1936 lending map. A historic grade describes the lending context. It does not determine a flood score.'))}
${section('drill','Run a fictional evacuation drill',markdown('DRILL.md','## Implementation and checks'),figure('cars','Blue cars and gold shuttles leaving the area around The Harambee House','Blue markers follow cars and gold markers follow shuttles in one fictional drill near The Harambee House. These paths have no evacuation authority.'))}
${section('roads','How a dry street can lose access',markdown('network.md','## Reproduce the checks'))}
${section('review','What the resilience literature suggests',markdown('Evidence.md'))}
${section('frequency','Test nine rainfall depths from 2 to 1,000 years',markdown('weather/FREQUENCY.md'))}
${section('debby','Debby in downtown Savannah · four weather runs',historic+'\n\n'+txt('Debby.md').split('\n').slice(2).join('\n'))}
${section('weather-file-format','Import hourly rain',availableWeather)}
${section('wn3','Convert a WeatherNext 3 export',markdown('weather/WN3.md'))}
${section('model','How the current model works',markdown('MODEL.md'))}
${section('audit','Flood model decisions',markdown('REVIEW.md')+'\n\n## Earlier downtown review\n\n'+markdown('HYDROLOGY.md').split('\n').slice(2).join('\n'))}
${section('pin','Pin Point map and data sources',markdown('pin/DATA.md','## Rebuild'),figure('pin','Simulated flooding near the Pin Point Heritage Museum','The Pin Point study window uses a separate terrain grid and road network. The coastal water level is a scenario assumption.'))}
${section('downtown','Downtown map and data sources',markdown('geo/DATA.md','## Rebuilding the extract')+'\n\n## Aerial layer'+txt('geo/DATA.md').split('## Aerial layer')[1])}
${section('addresses','Downtown address pins',markdown('geo/ADDRESSES.md','## Rebuild'))}
${section('places','Downtown places and parks',markdown('geo/PLACES.md','## Refreshing the catalog'))}
<footer><a href="#top">Return to top</a> · Tideway · Ka Moamoa · December 2026<br>Map data © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>, <a href="https://docs.overturemaps.org/attribution/">Overture Maps Foundation</a> and Microsoft ML Buildings. USGS 3DEP terrain, USDA NAIP imagery, SAGIS and Chatham County BOA parcels, City of Savannah neighborhoods and SAGIS / Metropolitan Planning Commission parks. Historical lending polygons adapted from <a href="https://dsl.richmond.edu/panorama/redlining/data">Mapping Inequality, University of Richmond</a> under <a href="https://creativecommons.org/licenses/by-nc/2.5/">CC BY-NC 2.5</a>. HUD and US Census Bureau income estimates, USGS hydrography, NOAA Atlas 14 and CO-OPS, WeatherNext 2 Mini and ERA5. Full credits and reproduction instructions are in the source archive.</footer></main></body></html>`
module.exports=html+'\n<!--\n'+txt('licenses/manrope.txt').replaceAll('--','- -')+'\n-->'
