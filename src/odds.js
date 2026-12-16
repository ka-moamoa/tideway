// Educational point-rainfall frequency experiment. Never edits the storm.
const spanYears=30
function annual(years,factor){
  years=Number(years)
  factor=Number(factor)
  if(!Number.isFinite(years)||years<1||!Number.isFinite(factor)||factor<0)
    throw new RangeError('Use a positive return period and a nonnegative rate multiplier.')
  return Math.min(1,factor/years)
}

// P(at least one exceedance) = 1 - P(no exceedances).
export function chance(years,factor=1,span=spanYears){
  const p=annual(years,factor)
  if(!Number.isSafeInteger(span)||span<0)throw new RangeError('Use whole years.')
  if(!span||!p)return 0
  if(span===1||p===1)return p
  return -Math.expm1(span*Math.log1p(-p))
}

// One seeded Mulberry32 sequence for both strips. Keeping a shared draw
// per year isolates the effect of the rate when players change the factor.
function draws(seed){
  let state=Number.isInteger(seed)?seed>>>0:Math.floor(Number(seed)*4294967296)>>>0
  return Array.from({length:spanYears},()=>{
    let x=state+=0x6d2b79f5
    x=Math.imul(x^(x>>>15),x|1)
    x^=x+Math.imul(x^(x>>>7),x|61)
    return ((x^(x>>>14))>>>0)/4294967296
  })
}
function pct(p){
  // A very likely outcome can still have a small chance of not occurring.
  if(p<1&&p>.999)return '&gt;99.9%'
  if(p>0&&p<.001)return '&lt;0.1%'
  return Number((100*p).toFixed(1))+'%'
}
export function oddsPanel(years,factor=2,seed=1){
  years=Number(years)
  factor=Number(factor)
  if(![1,2,4].includes(factor))factor=2
  const rolls=draws(seed)
  function row(name,multiplier,style){
    const p=annual(years,multiplier),q=chance(years,multiplier)
    const odds=p<1&&q===1?'&gt;99.9%':pct(q)
    const hits=[]
    const cells=rolls.map((roll,i)=>{
      if(roll<p)hits.push(i+1)
      return '<i'+(roll<p?' class="hit"':'')+'></i>'
    })
    const decades=[0,10,20].map(i=>'<span>'+cells.slice(i,i+10).join('')+'</span>').join('')
    const description=hits.length?'Reached in year'+(hits.length===1?'':'s')+' '+hits.join(', '):'No years reached the threshold'
    return {count:hits.length,html:`
      <div class="odds-line ${style}">
        <div class="odds-rate"><span>${name} · ${pct(p)} yearly</span><strong>${odds}</strong></div>
        <div class="odds-strip" role="img" aria-label="${name} sample. ${description}.">${decades}</div>
      </div>`}
  }
  const baseline=row('Historical',1,'odds-base')
  const test=row('What if',factor,'odds-test')
  const choices=[1,2,4].map(n=>`<button type="button" data-act="odds-${n}" aria-pressed="${n===factor}" aria-label="${n===1?'Keep the historical annual chance':n+' times the historical annual chance'}${n>years?', capped at 100%':''}">${n}×</button>`).join('')
  return `<div class="odds-game">
    <div>How often could the historical <b>${years.toLocaleString('en-US')}-year rain</b> happen? Change its annual chance.</div>
    <div class="odds-choices" role="group" aria-label="Annual chance multiplier">${choices}</div>
    ${factor>years?'<div class="odds-cap">Annual chance capped at 100%.</div>':''}
    <div class="odds-question">Chance of at least one in 30 years</div>
    ${baseline.html}${test.html}
    <div class="odds-score">
      <span role="status">${Number.isSafeInteger(seed)&&seed>0&&seed<10000?'Roll '+seed:'This roll'} · <b class="odds-base">${baseline.count}</b> vs <b class="odds-test">${test.count}</b></span>
      <button type="button" data-act="odds-roll" aria-label="Roll another 30 years"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"/><path d="M8 8h.1M16 8h.1M12 12h.1M8 16h.1M16 16h.1"/></svg>Roll again</button>
    </div>
    <div class="odds-note">Both rows use the same rolls. Each lit tile marks a year that reaches the rain amount at this point.</div>
    <div class="odds-note">Assumes independent years and a constant chance. This exercise makes no climate prediction and leaves the storm unchanged.</div>
  </div>`
}
