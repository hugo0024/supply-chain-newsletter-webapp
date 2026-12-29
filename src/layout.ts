import { chapters, issue, type Article } from './issue'
import logo from './yusen.png'

const e = (s: string) =>
  s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const icon = (d: string) =>
  `<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.65"><path d="${d}"/></svg>`
const arrow = icon('M12 2v19M3.5 12.5 12 21l8.5-8.5')
const restart = icon('M4 10a8 8 0 1 1 1.3 7.5 M4 3.5v6.6h6.6')
const read = (label: string) =>
  `<button class="text-link" data-read>${label} ${icon('M3 12h18m-8-8 8 8-8 8')}</button>`
const lines = (s: string) =>
  s
    .split('\n')
    .map((line) => `<span class="crop"><span>${e(line)}</span></span>`)
    .join('')
const kicker = (label: string) => `<div class="kicker mono"><i></i>${e(label)}</div>`
export const number = (n: number) => String(n + 1).padStart(2, '0')

export function mount(target: HTMLElement) {
  target.innerHTML = `
  <div id="stage" data-chapter="0">
    <div class="studio" aria-hidden="true"><div class="light"></div></div>
    <div class="slides">
      <article id="cover" class="chapter" aria-label="Cover">
        <h1 aria-label="${e(issue.name)}"><span>SUPPLY</span> <span>CHAIN</span></h1>
        <div class="edition">${kicker('Weekly  /  Issue ' + issue.issueNumber)}<time class="mono">${e(issue.date)}</time></div>
        <p class="standfirst">${lines(issue.cover)}</p>
      </article>
      <article id="market" class="chapter" aria-label="Market news" inert>
        <div class="market-title">${kicker(issue.market.category)}<h2>${lines(issue.market.title)}</h2></div>
        <div class="market-stat">
          <div class="measure"><span class="value">${issue.market.volume.toFixed(2)}</span>${e(issue.market.unit)}</div>
          <p>${e(issue.market.measure)}</p><div class="change">${icon('M5 19 19 5 M5 5H19V19')} ${e(issue.market.comparison)}</div>
        </div>
        <div class="market-more">${read(e(issue.market.link))}</div>
      </article>
      <article id="story" class="chapter" aria-label="Yusen story" inert>
        <div class="copy">
          ${kicker('Customer story  /  ' + issue.customer.industry)}
          <h2>${lines(issue.customer.title)}</h2>
          <p>${e(issue.customer.summary)}</p>
          ${read('Read the story')}
        </div>
      </article>
      <article id="result" class="chapter" aria-label="The result" inert>
        <div class="copy">
          ${kicker('The result  /  ' + issue.customer.industry)}
          <h2 class="saving"><span class="crop"><span>${e(issue.outcome.amount)}</span></span></h2>
          <div class="caption">${e(issue.outcome.label)}</div>
          <p>${e(issue.outcome.summary)}</p>
          ${read('How it worked')}
        </div>
      </article>
    </div>
    <canvas id="model" role="img" aria-label="Matte white cargo ship with an orange container" data-interactive></canvas>
    <div id="backup" aria-hidden="true"></div>
    <div class="grain" aria-hidden="true"></div>
    <header>
      <button class="brand" aria-label="Yusen Logistics — cover" data-goto="0"><img src="${logo}" alt="Yusen Logistics"></button>
      <nav aria-label="Chapters">${chapters.map((c, i) => `<button data-goto="${i}"><span>${e(c.label)}</span></button>`).join('')}</nav>
      <div class="tools">
        <button id="sound" aria-pressed="false"><i>${'<b></b>'.repeat(5)}</i>Sound <span>off</span></button>
        <button id="contents" aria-label="Issue index" aria-haspopup="dialog"><i></i><i></i></button>
      </div>
    </header>
    <footer>
      <button id="prompt" class="mono" data-next><i></i><span>Scroll to explore</span></button>
      <div class="controls">
        <span class="counter mono"><b>01</b><i></i><span>04</span></span>
        <button id="previous" class="round" aria-label="Previous chapter">${arrow}</button>
        <button id="next" class="round" data-next aria-label="Next chapter">${arrow}${restart}</button>
      </div>
    </footer>
    <span id="announcement" class="sr-only" aria-live="polite" aria-atomic="true"></span>
    <div class="pointer mono" hidden>Drag to rotate</div>
  </div>
  <dialog id="index" aria-label="Issue index">
    <div class="index-bar">
      ${kicker('In this issue')}
      <button class="close" aria-label="Close issue index" data-dismiss>${icon('m4 4 16 16M4 20 20 4')}</button>
    </div>
    <div class="index-main">
      <div class="index-title"><strong>${e(issue.name)}</strong><div class="mono">${e(issue.edition)} &nbsp; / &nbsp; ${e(issue.date)}</div></div>
      ${chapters.map((c, i) => `<button data-goto="${i}"><small class="mono">${number(i)}</small><span>${e(c.label)}</span><span class="index-sub">${e(c.title)}</span>${icon('M3 12h18m-8-8 8 8-8 8')}</button>`).join('')}
    </div>
    <div class="index-bottom">
      <button id="motion" aria-pressed="false">Reduce motion <i></i></button>
      <span class="mono">Yusen Logistics</span>
    </div>
  </dialog>
  <dialog id="reader" aria-labelledby="article-title">
    <div class="reader-bar"><div class="mono"></div><button class="close" aria-label="Close article" data-dismiss>${icon('m4 4 16 16M4 20 20 4')}</button></div>
    <div class="reading" tabindex="0"></div>
  </dialog>`
}

export function fillArticle(chapter: number) {
  const story: Article = [issue.market, issue.customer, issue.outcome][chapter - 1].article
  document.querySelector('.reader-bar .mono')!.textContent =
    number(chapter) + '   /   ' + chapters[chapter].label
  const body = document.querySelector<HTMLElement>('.reading')!
  body.innerHTML = `
    <h2 id="article-title">${e(story.heading)}</h2>
    <p class="lead">${e(story.intro)}</p>
    ${story.sections.map((s) => `<h3>${e(s.label)}</h3><p>${e(s.text)}</p>`).join('')}
    <div class="credit">${story.url ? `<a href="${e(story.url)}" target="_blank" rel="noopener noreferrer">${e(story.credit)} ↗</a>` : e(story.credit)}</div>
    <button class="continue" data-goto="${(chapter + 1) % chapters.length}">${chapter === 3 ? 'Back to cover' : chapters[chapter + 1].label} ${icon('M3 12h18m-8-8 8 8-8 8')}</button>`
  body.scrollTop = 0
}
