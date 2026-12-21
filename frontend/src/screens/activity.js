import { load } from '../api.js';
import { escape, shortDate } from '../ui/html.js';

const WEEKDAYS = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];

export async function renderActivity(level) {
  // The calendar needs a GitHub token when the site is built, so it can be missing.
  const [calendar, commits] = await Promise.allSettled([load('code/contributions'), load('code/commits')]);
  if (calendar.status === 'rejected' && commits.status === 'rejected') {
    throw calendar.reason;
  }

  level.innerHTML = `
    ${calendar.status === 'fulfilled' ? calendarView(calendar.value) : ''}
    ${commits.status === 'fulfilled' ? commitsView(commits.value) : ''}`;
}

function calendarView({ total, bestDay, longestStreak, favoriteWeekday, days }) {
  const max = Math.max(1, ...days.map((d) => d.count));
  // Monday is row 1. Empty cells fill the first week up to the first day.
  const firstRow = (new Date(days[0].date).getUTCDay() + 6) % 7;
  const empty = '<i class="day"></i>'.repeat(firstRow);
  const cells = days.map((day, i) => {
    const heat = day.count === 0 ? 0 : Math.ceil((day.count / max) * 4);
    const week = Math.floor((i + firstRow) / 7);
    return `<i class="day heat-${heat}" style="animation-delay:${(week * 0.025).toFixed(3)}s"
      title="${day.date}: ${day.count}"></i>`;
  });

  return `
    <div class="heatmap" role="img" aria-label="${total} contributions in the last year">${empty}${cells.join('')}</div>
    <div class="scores">
      <p>Total<b>${total}</b></p>
      <p>Best day<b>${bestDay ? bestDay.count : 0}</b><span class="muted">${bestDay ? bestDay.date : ''}</span></p>
      <p>Longest streak<b>${longestStreak ? longestStreak.days : 0} days</b></p>
      <p>Favourite day<b>${favoriteWeekday ? capitalize(favoriteWeekday) : '-'}</b></p>
    </div>`;
}

function commitsView(commits) {
  return `
    <h2 class="label">Last moves</h2>
    <ul class="list">
      ${commits.map((c) => `
        <li><a href="${escape(c.url)}">${escape(c.title)}</a>
          <span class="muted">· ${escape(c.repository)} · ${shortDate(c.date)}</span></li>`).join('')}
    </ul>`;
}

function capitalize(weekday) {
  return WEEKDAYS.includes(weekday) ? weekday[0] + weekday.slice(1).toLowerCase() : weekday;
}
