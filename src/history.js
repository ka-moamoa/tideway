// Each account links to the underlying local record or historical source.
// These illustrations never supply measured inputs to the flood solver.
const stories=[
  {
    year:'2024',replay:'debby',title:'Debby surrounds 37 homes',
    text:'In Tremont Park, water surrounded 37 homes and entered at least six. Dozens of Savannah streets closed. Farther out, the Highway 17 crossing of the Ogeechee River closed from August 9 to 17.',
    question:'How would a family get groceries if their home stayed dry but their street flooded?',
    sources:[['Weather Service · Chatham County, p. 5','https://www.weather.gov/media/chs/TropicalEventSummary/PSHCHS_2024AL04_Debby_ImpactNarratives.pdf#page=5']],
    demo:true
  },
  {
    year:'2023',title:'A canal built from the river back',
    text:'Savannah reported starting Springfield Canal work at its outlet below the Talmadge Bridge. The plan included widening the canal to 100 feet, adding a pump station and improving neighborhood drainage.',
    question:'If one outlet serves several neighborhoods, whose streets should we check after a pump failure?',
    sources:[['City of Savannah · Stormwater projects, p. 4','https://www.savannahga.gov/DocumentCenter/View/30262/2020-2023CoS-AccomplishmentsReport#page=4']]
  },
  {
    year:'2017',replay:'irma',title:'Irma washes away a crossing',
    text:'At Fort Pulaski on Cockspur Island, high water swept away the wooden bridges across the moat. The National Park Service photographed flooding at the former Workers’ Village.',
    question:'Which local place would lose access if a single crossing failed?',
    sources:[['National Park Service · Fort Pulaski','https://www.nps.gov/fopu/learn/historyculture/climate.htm']]
  },
  {
    year:'2016',replay:'matthew',title:'Matthew reaches River Street',
    text:'Water reached business doorways along River Street. The Weather Service reported 3 to 6 inches inside a restaurant on the east end and 10 to 18 inches in the Hyatt ballroom building.',
    question:'What would a survey of the doors and sidewalks tell us that a 20 m terrain grid misses?',
    sources:[['Weather Service · Matthew survey, p. 23','https://www.weather.gov/media/chs/events/PSHCHS_Matthew2016.pdf#page=23']]
  },
  {
    year:'1994',title:'Baker Street floods twice',
    text:'West Savannah residents evacuated in September and again in October. After neighbors pressed for action, the response included new pumping stations and home buyouts. Cleared land held water when pumps fell behind.',
    question:'How could a plan make space for water while keeping neighbors connected?',
    sources:[
      ['Savannah · Flood record, p. 19','https://www.savannahga.gov/DocumentCenter/View/6678/Section_03_Hazard_Identification_and_Analysis_FINAL#page=19'],
      ['Low Land and the High Road, pp. 45–46','https://www.savannahga.gov/DocumentCenter/View/16499/Low-Land-and-the-High-Road#page=53']
    ]
  },
  {
    year:'1896',title:'Pin Point takes root',
    text:'Formerly enslaved people from Ossabaw, Green and Skidaway islands helped establish Pin Point’s Gullah Geechee community. Sweetfield of Eden Baptist Church opened the next year and doubled as the community school until 1926.',
    question:'Which gathering places serve more than one purpose today? What happens when a trip there is interrupted?',
    sources:[['Pin Point Betterment Association and Georgia Historical Society · Marker','https://www.georgiahistory.com/ghmi_marker_updated/pin-point-community/'],['Pin Point Heritage Museum','https://chsgeorgia.org/pin-point-heritage-museum/']]
  },
  {
    year:'1893',title:'The Sea Islands hurricane',
    text:'The storm made landfall near Savannah. At Fort Pulaski, families sheltered in a stairwell after losing their homes. Across the Sea Islands, most people who died during and after the hurricane were Gullah Geechee.',
    question:'Whose accounts of loss and recovery should a community map preserve?',
    sources:[
      ['National Park Service · The storm','https://www.nps.gov/fopu/learn/nature/hurricanes.htm'],
      ['National Park Service · Recovery','https://www.nps.gov/reer/learn/news/south-carolina-s-deadliest-hurricane.htm']
    ]
  }
]

export function historyPanel(){
  return '<button class="wide archiveOpen" data-act="archive">Open storm library →</button><div class="history-list">'+stories.map(({year,title,text,question,sources,demo,replay},i)=>`
    <details class="history-story"${i?'':' open'}>
      <summary><span class="history-year">${year}</span> <strong>${title}</strong></summary>
      <p>${text}</p>
      <p class="history-question">${question}</p>
      <small class="history-sources">${sources.map(([name,url])=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${name}</a>`).join('<br>')}</small>
      ${replay?`<button class="wide archiveOpen" data-act="archive-${replay}">Replay ${replay[0].toUpperCase()+replay.slice(1)} with station data</button>`:''}
      ${demo?`<small class="history-note">Try August 5–6 with WeatherNext 2 Mini rain and Fort Pulaski water levels. This 24-hour experiment misses later river flooding. Street impacts are simulated.</small>
      <button type="button" class="wide" data-act="historyDebby">Try the Debby experiment</button>`:''}
    </details>`).join('')+'</div>'
}
