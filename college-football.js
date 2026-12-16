(() => {
  const CONFERENCES = {
    'ACC': 'Boston College, California, Clemson, Duke, Florida State, Georgia Tech, Louisville, Miami (FL), NC State, North Carolina, Pittsburgh, SMU, Stanford, Syracuse, Virginia, Virginia Tech, Wake Forest',
    'Big Ten': 'Illinois, Indiana, Iowa, Maryland, Michigan, Michigan State, Minnesota, Nebraska, Northwestern, Ohio State, Oregon, Penn State, Purdue, Rutgers, UCLA, USC, Washington, Wisconsin',
    'Big 12': 'Arizona, Arizona State, Baylor, BYU, Cincinnati, Colorado, Houston, Iowa State, Kansas, Kansas State, Oklahoma State, TCU, Texas Tech, UCF, Utah, West Virginia',
    'SEC': 'Alabama, Arkansas, Auburn, Florida, Georgia, Kentucky, LSU, Mississippi State, Missouri, Oklahoma, Ole Miss, South Carolina, Tennessee, Texas, Texas A&M, Vanderbilt',
    'American': 'Army, Charlotte, East Carolina, Florida Atlantic, Memphis, Navy, North Texas, Rice, South Florida, Temple, Tulane, Tulsa, UAB, UTSA',
    'Conference USA': 'Delaware, FIU, Jacksonville State, Kennesaw State, Liberty, Louisiana Tech, Middle Tennessee, Missouri State, New Mexico State, Sam Houston, UTEP, Western Kentucky',
    'MAC': 'Akron, Ball State, Bowling Green, Buffalo, Central Michigan, Eastern Michigan, Kent State, Miami (OH), Northern Illinois, Ohio, Toledo, UMass, Western Michigan',
    'Mountain West': 'Air Force, Hawaii, Nevada, New Mexico, San Jose State, UNLV, Wyoming, Utah State',
    'Pac-12': 'Boise State, Colorado State, Fresno State, Oregon State, San Diego State, Texas State, Utah State, Washington State',
    'Sun Belt': 'Appalachian State, Arkansas State, Coastal Carolina, Georgia Southern, Georgia State, James Madison, Louisiana, Louisiana-Monroe, Marshall, Old Dominion, South Alabama, Southern Miss, Troy, Texas State',
    'Independents': 'Notre Dame, UConn'
  };
  const RATINGS = {
    'Ohio State': 97, 'Georgia': 96, 'Oregon': 95, 'Texas': 95, 'Alabama': 94, 'Penn State': 93,
    'Notre Dame': 93, 'Clemson': 91, 'LSU': 91, 'Tennessee': 90, 'Miami (FL)': 90, 'Michigan': 89,
    'Ole Miss': 89, 'Oklahoma': 88, 'Texas A&M': 88, 'Florida State': 87, 'USC': 87, 'Boise State': 86,
    'Arizona State': 85, 'BYU': 85, 'Indiana': 84, 'SMU': 84, 'Missouri': 84, 'Iowa': 83, 'Kansas State': 83,
    'Utah': 83, 'Washington': 82, 'Louisville': 82, 'Oklahoma State': 82, 'TCU': 81, 'Kansas': 80,
    'Colorado': 80, 'Virginia Tech': 79, 'Auburn': 79, 'South Carolina': 79, 'Memphis': 78, 'Tulane': 78,
    'Liberty': 77, 'James Madison': 77, 'Army': 77, 'Navy': 76, 'Appalachian State': 76, 'Fresno State': 75
  };
  const TEAM_COLORS = ['#9ecf78', '#94c9bd', '#cfaa78', '#9cadd9', '#d58e83', '#c4b57a', '#8dc2df', '#c395c9'];
  const STORAGE_KEY = 'hoilday-college-football-season';
  const allTeams = Object.entries(CONFERENCES).flatMap(([conference, names]) =>
    names.split(', ').map((name, index) => {
      const rating = RATINGS[name] || 62 + ((name.length * 7 + index * 11) % 20);
      return { name, conference, rating, color: TEAM_COLORS[(name.length + index) % TEAM_COLORS.length] };
    })
  ).filter((team, index, teams) => teams.findIndex((other) => other.name === team.name) === index)
    .map((team) => ({ ...team, rating: RATINGS[team.name] || team.rating }));
  const teamByName = new Map(allTeams.map((team) => [team.name, team]));
  const $ = (selector) => document.querySelector(selector);
  const els = {
    tabs: [...document.querySelectorAll('.cf-tab')],
    views: [...document.querySelectorAll('.cf-view')],
    away: $('#awayTeam'), home: $('#homeTeam'), awayRating: $('#awayRating'), homeRating: $('#homeRating'),
    neutral: $('#neutralSite'), random: $('#randomMatchup'), startGame: $('#startGame'),
    scoreAway: $('#scoreAway'), scoreHome: $('#scoreHome'), clock: $('#gameClock'), situation: $('#gameSituation'),
    possession: $('#possessionLabel'), down: $('#downLabel'), log: $('#playLog'), nextPlay: $('#nextPlay'),
    finishGame: $('#finishGame'), gameResult: $('#gameResult'), seasonTeam: $('#seasonTeam'), startSeason: $('#startSeason'),
    seasonSetup: $('#seasonSetup'), seasonDashboard: $('#seasonDashboard'), seasonStatus: $('#seasonStatus'),
    seasonTeamMark: $('#seasonTeamMark'), seasonTeamConference: $('#seasonTeamConference'),
    seasonTeamName: $('#seasonTeamName'), seasonRecord: $('#seasonRecord'), seasonWeekLabel: $('#seasonWeekLabel'),
    seasonProgressLabel: $('#seasonProgressLabel'), seasonProgress: $('#seasonProgress'), scheduleList: $('#scheduleList'),
    simWeek: $('#simWeek'), simSeason: $('#simSeason'), newSeason: $('#newSeason'), rankingsList: $('#rankingsList'),
    rankingsLabel: $('#rankingsLabel')
  };
  const round = (value) => Math.round(value);
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const randomInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
  const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
  const initials = (name) => name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
  let liveGame = null;
  let season = loadSeason();

  function loadSeason() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (!saved || !teamByName.has(saved.team) || !Array.isArray(saved.schedule) ||
          saved.schedule.length !== 12 || !Number.isInteger(saved.week) || saved.week < 0 || saved.week > 12) return null;
      if (!saved.schedule.every((game) => teamByName.has(game.opponent) && (game.result === null ||
          (Number.isInteger(game.for) && Number.isInteger(game.against))))) return null;
      return saved;
    } catch (error) {
      console.error('College Football season data could not be loaded.', error);
      return null;
    }
  }

  function saveSeason() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(season));
    } catch (error) {
      console.error('College Football season data could not be saved.', error);
      setStatus('Your season could not be saved on this device.');
    }
  }

  function setStatus(message) {
    els.gameResult.textContent = message;
  }

  function teamOptions(select, preferred) {
    const groups = new Map();
    for (const team of allTeams) {
      if (!groups.has(team.conference)) groups.set(team.conference, []);
      groups.get(team.conference).push(team);
    }
    select.replaceChildren();
    for (const [conference, teams] of groups) {
      const group = document.createElement('optgroup');
      group.label = conference;
      for (const team of teams) {
        const option = document.createElement('option');
        option.value = team.name;
        option.textContent = team.name;
        group.append(option);
      }
      select.append(group);
    }
    if (preferred && teamByName.has(preferred)) select.value = preferred;
  }

  function renderRatings() {
    for (const [select, output] of [[els.away, els.awayRating], [els.home, els.homeRating]]) {
      const team = teamByName.get(select.value);
      output.textContent = team ? `${team.conference} · Overall ${team.rating}` : '';
    }
  }

  function setView(name) {
    for (const tab of els.tabs) tab.classList.toggle('active', tab.dataset.view === name);
    for (const view of els.views) {
      const active = view.id === `${name}View`;
      view.classList.toggle('active', active);
      view.hidden = !active;
    }
    if (name === 'rankings') renderRankings();
  }

  function addPlay(text, time, yards, scoring = false) {
    const entry = document.createElement('div');
    entry.className = `cf-play${scoring ? ' scoring' : ''}`;
    entry.innerHTML = `<span class="cf-play-time">${escapeHtml(time)}</span><span class="cf-play-copy">${text}</span><span class="cf-play-yard">${escapeHtml(yards)}</span>`;
    els.log.prepend(entry);
  }

  function renderLiveGame() {
    if (!liveGame) return;
    const awayTeam = teamByName.get(liveGame.away);
    const homeTeam = teamByName.get(liveGame.home);
    els.scoreAway.innerHTML = `<span class="cf-score-name">${escapeHtml(awayTeam.name)}</span><strong>${liveGame.awayScore}</strong><small>${awayTeam.rating} OVR</small>`;
    els.scoreHome.innerHTML = `<span class="cf-score-name">${escapeHtml(homeTeam.name)}</span><strong>${liveGame.homeScore}</strong><small>${homeTeam.rating} OVR</small>`;
    els.clock.textContent = liveGame.done ? 'FINAL' : `Q${liveGame.quarter} · ${String(liveGame.clock).padStart(2, '0')}:00`;
    els.situation.textContent = liveGame.done ? 'Final score' : `${liveGame.neutral ? 'Neutral site' : liveGame.possession === 'home' ? 'Home field' : 'On the road'} · ${liveGame.possession === 'home' ? homeTeam.name : awayTeam.name} ball`;
    els.possession.textContent = liveGame.done ? '🏁 Final whistle' : `🏈 ${liveGame.possession === 'home' ? homeTeam.name : awayTeam.name} possession`;
    els.down.textContent = liveGame.done ? 'Game complete' : `${['1st', '2nd', '3rd', '4th'][liveGame.down - 1]} & ${liveGame.toGo} · ${liveGame.yard <= 50 ? `${liveGame.yard} yards to goal` : `${100 - liveGame.yard} yards to goal`}`;
    els.nextPlay.disabled = liveGame.done;
    els.finishGame.disabled = liveGame.done;
    if (liveGame.done) {
      const awayWon = liveGame.awayScore > liveGame.homeScore;
      const winner = awayWon ? awayTeam.name : homeTeam.name;
      els.gameResult.textContent = liveGame.awayScore === liveGame.homeScore
        ? 'Overtime ends level — what a game!'
        : `${winner} takes it ${awayWon ? liveGame.awayScore : liveGame.homeScore}–${awayWon ? liveGame.homeScore : liveGame.awayScore}!`;
    }
  }

  function beginGame(away, home, neutral = false, logMessage = true) {
    if (!away || !home || away === home) {
      setStatus(away === home ? 'Choose two different teams for your matchup.' : 'Pick both teams to start a game.');
      return;
    }
    liveGame = {
      away, home, awayScore: 0, homeScore: 0, quarter: 1, clock: 15, possession: Math.random() < .5 ? 'away' : 'home',
      yard: 25, down: 1, toGo: 10, neutral, plays: 0, done: false
    };
    els.log.replaceChildren();
    els.gameResult.textContent = '';
    els.nextPlay.disabled = false;
    els.finishGame.disabled = false;
    addPlay(`<strong>${escapeHtml(teamByName.get(liveGame.possession === 'home' ? home : away).name)}</strong> wins the toss and elects to receive.`, 'Q1', 'KICKOFF');
    renderLiveGame();
    if (logMessage) setView('game');
  }

  function switchPossession(turnover = false, kickoff = false) {
    liveGame.possession = liveGame.possession === 'home' ? 'away' : 'home';
    liveGame.yard = kickoff ? 25 : 100 - liveGame.yard;
    liveGame.down = 1;
    liveGame.toGo = 10;
    if (turnover) addPlay('Turnover! The defense comes up with the ball.', `Q${liveGame.quarter}`, 'CHANGE OF POSSESSION');
  }

  function pointsFor(possession, points) {
    const key = possession === 'home' ? 'homeScore' : 'awayScore';
    liveGame[key] += points;
  }

  function playBall() {
    if (!liveGame || liveGame.done) return;
    const game = liveGame;
    game.plays += 1;
    const offense = teamByName.get(game.possession === 'home' ? game.home : game.away);
    const defense = teamByName.get(game.possession === 'home' ? game.away : game.home);
    const time = `Q${game.quarter} · ${String(game.clock).padStart(2, '0')}:00`;
    const clockRun = randomInt(1, 3);
    let scoring = false;
    let description = '';
    let result = '';

    if (game.plays > 140) {
      endGame();
      return;
    }
    const power = offense.rating - defense.rating + (game.possession === 'home' && !game.neutral ? 2 : 0);
    const turnoverChance = clamp(0.13 - power * 0.0015, 0.07, 0.18);
    const playType = Math.random();
    if (Math.random() < turnoverChance) {
      description = `<strong>${escapeHtml(defense.name)}</strong> forces a fumble and recovers!`;
      result = 'FUMBLE';
      switchPossession(true);
    } else {
      let yards;
      if (playType < .4) {
        yards = randomInt(1, 13) + Math.round(power / 10);
        description = `<strong>${escapeHtml(offense.name)}</strong> hands it off for ${yards} yards.`;
      } else if (playType < .84) {
        yards = randomInt(-2, 20) + Math.round(power / 9);
        description = `<strong>${escapeHtml(offense.name)}</strong> completes a pass for ${yards} yards.`;
      } else {
        yards = randomInt(-4, 3);
        description = `<strong>${escapeHtml(defense.name)}</strong> gets into the backfield for a ${Math.abs(yards)}-yard sack.`;
      }
      yards = clamp(yards, -8, 48);
      game.yard += yards;
      if (game.yard >= 100) {
        pointsFor(game.possession, 7);
        description = `TOUCHDOWN! <strong>${escapeHtml(offense.name)}</strong> punches it in!`;
        result = 'TOUCHDOWN +7';
        scoring = true;
        game.yard = 25;
        switchPossession(false, true);
      } else if (game.yard <= 0) {
        pointsFor(game.possession === 'home' ? 'away' : 'home', 2);
        description = `SAFETY! <strong>${escapeHtml(defense.name)}</strong> brings down the ball carrier in the end zone!`;
        result = 'SAFETY +2';
        scoring = true;
        switchPossession(false, true);
      } else if (yards >= game.toGo) {
        game.down = 1;
        game.toGo = Math.min(10, 100 - game.yard);
        result = `+${yards} YDS · FIRST DOWN`;
      } else {
        game.down += 1;
        game.toGo -= yards;
        result = `${yards >= 0 ? '+' : ''}${yards} YDS`;
        if (game.down > 4) {
          description += ' Turnover on downs.';
          result = 'TURNOVER ON DOWNS';
          switchPossession(true);
        }
      }
    }
    game.clock -= clockRun;
    if (game.clock <= 0) {
      if (game.quarter === 4) endGame();
      else { game.quarter += 1; game.clock = 15; }
    }
    addPlay(description, time, result, scoring);
    renderLiveGame();
  }

  function endGame() {
    liveGame.done = true;
    if (liveGame.awayScore === liveGame.homeScore) {
      const overtimeWinner = Math.random() < .5 ? 'away' : 'home';
      pointsFor(overtimeWinner, 3);
      addPlay(`OVERTIME: <strong>${escapeHtml(teamByName.get(overtimeWinner === 'home' ? liveGame.home : liveGame.away).name)}</strong> wins it with a field goal!`, 'OT', 'FIELD GOAL', true);
    }
    renderLiveGame();
  }

  function simulateCompleteGame(teamA, teamB) {
    const a = teamByName.get(teamA);
    const b = teamByName.get(teamB);
    const score = (team, opponent, home) => Math.max(0, Math.round(19 + (team.rating - opponent.rating) * 0.56 + (home ? 2 : 0) + randomInt(-14, 14) / 2));
    let aScore = score(a, b, false);
    let bScore = score(b, a, true);
    if (aScore === bScore) (Math.random() < .5 ? aScore++ : bScore += 3);
    return { for: aScore, against: bScore };
  }

  function makeSchedule(teamName) {
    const ownTeam = teamByName.get(teamName);
    const conferenceTeams = allTeams.filter((team) => team.name !== teamName && team.conference === ownTeam.conference);
    const nonConference = allTeams.filter((team) => team.name !== teamName && team.conference !== ownTeam.conference);
    const shuffle = (teams) => [...teams].sort(() => Math.random() - .5);
    const opponents = [...shuffle(conferenceTeams).slice(0, Math.min(8, conferenceTeams.length)), ...shuffle(nonConference)]
      .slice(0, 12);
    while (opponents.length < 12) opponents.push(nonConference[opponents.length % nonConference.length]);
    return opponents.map((team) => ({ opponent: team.name, home: Math.random() < .5, result: null }));
  }

  function createSeason(teamName) {
    season = { team: teamName, week: 0, schedule: makeSchedule(teamName) };
    saveSeason();
    renderSeason();
    renderRankings();
    setStatus('');
  }

  function simulateWeek() {
    if (!season || season.week >= season.schedule.length) return;
    const game = season.schedule[season.week];
    const teamResult = simulateCompleteGame(season.team, game.opponent);
    game.for = game.home ? teamResult.for : teamResult.against;
    game.against = game.home ? teamResult.against : teamResult.for;
    game.result = game.for > game.against ? 'W' : 'L';
    season.week += 1;
    saveSeason();
    renderSeason();
    renderRankings();
  }

  function renderSeason() {
    const hasSeason = Boolean(season);
    els.seasonSetup.hidden = hasSeason;
    els.seasonDashboard.hidden = !hasSeason;
    if (!season) {
      els.seasonStatus.textContent = 'NO SEASON STARTED';
      return;
    }
    const team = teamByName.get(season.team);
    const wins = season.schedule.filter((game) => game.result === 'W').length;
    const losses = season.schedule.filter((game) => game.result === 'L').length;
    const completed = season.week === 12;
    els.seasonStatus.textContent = completed ? 'SEASON COMPLETE' : `WEEK ${season.week + 1} OF 12`;
    els.seasonTeamMark.textContent = initials(team.name);
    els.seasonTeamMark.style.background = team.color;
    els.seasonTeamConference.textContent = team.conference.toUpperCase();
    els.seasonTeamName.textContent = team.name;
    els.seasonRecord.textContent = `${wins}–${losses}`;
    els.seasonWeekLabel.textContent = completed ? 'REGULAR SEASON COMPLETE' : `WEEK ${season.week + 1} OF 12`;
    els.seasonProgressLabel.textContent = `${Math.round(season.week / 12 * 100)}%`;
    els.seasonProgress.style.width = `${season.week / 12 * 100}%`;
    els.scheduleList.replaceChildren();
    season.schedule.forEach((game, index) => {
      const row = document.createElement('div');
      row.className = `cf-schedule-game${index === season.week ? ' is-next' : ''}${game.result ? ' is-done' : ''}`;
      const result = game.result
        ? `${game.result} · ${game.for}–${game.against}`
        : index === season.week ? 'UP NEXT' : '—';
      row.innerHTML = `<span class="cf-schedule-week">WEEK ${String(index + 1).padStart(2, '0')}</span><span class="cf-schedule-opponent">${game.home ? 'vs.' : '@'} ${escapeHtml(game.opponent)}</span><span class="cf-schedule-result ${game.result === 'W' ? 'win' : game.result === 'L' ? 'loss' : ''}">${result}</span>`;
      els.scheduleList.append(row);
    });
    els.simWeek.disabled = completed;
    els.simSeason.disabled = completed;
    els.simWeek.innerHTML = completed ? 'Season complete ✓' : `Sim week ${season.week + 1} <span>→</span>`;
    els.simSeason.textContent = completed ? 'All 12 games played' : 'Sim rest of season';
  }

  function renderRankings() {
    const playedGames = season?.week || 0;
    const seasonTeams = new Map();
    if (season) {
      const record = season.schedule.reduce((out, game) => {
        if (!game.result) return out;
        out.wins += game.result === 'W' ? 1 : 0;
        out.losses += game.result === 'L' ? 1 : 0;
        out.margin += game.for - game.against;
        return out;
      }, { wins: 0, losses: 0, margin: 0 });
      seasonTeams.set(season.team, record);
    }
    const ranked = [...allTeams].sort((a, b) => {
      if (seasonTeams.has(a.name) || seasonTeams.has(b.name)) {
        const ar = seasonTeams.get(a.name);
        const br = seasonTeams.get(b.name);
        const aWinPct = ar ? ar.wins / Math.max(1, ar.wins + ar.losses) : 0.5;
        const bWinPct = br ? br.wins / Math.max(1, br.wins + br.losses) : 0.5;
        if (aWinPct !== bWinPct) return bWinPct - aWinPct;
        if (ar && br && ar.margin !== br.margin) return br.margin - ar.margin;
      }
      return b.rating - a.rating || a.name.localeCompare(b.name);
    }).slice(0, 25);
    els.rankingsLabel.textContent = playedGames ? `AFTER ${playedGames} WEEK${playedGames === 1 ? '' : 'S'}` : 'PRESEASON';
    els.rankingsList.replaceChildren();
    ranked.forEach((team, index) => {
      const record = seasonTeams.get(team.name);
      const row = document.createElement('div');
      row.className = 'cf-ranking-row';
      row.innerHTML = `<span class="cf-rank-number">${String(index + 1).padStart(2, '0')}</span><span class="cf-rank-name"><i class="cf-rank-mark" style="color:${team.color}">${escapeHtml(initials(team.name))}</i>${escapeHtml(team.name)}</span><span class="cf-rank-conference">${escapeHtml(team.conference)}</span><span class="cf-rank-record">${record ? `${record.wins}–${record.losses}` : '—'}</span><span class="cf-rank-rating">${team.rating}</span>`;
      els.rankingsList.append(row);
    });
  }

  function randomMatchup() {
    const away = allTeams[randomInt(0, allTeams.length - 1)];
    let home = allTeams[randomInt(0, allTeams.length - 1)];
    while (home.name === away.name) home = allTeams[randomInt(0, allTeams.length - 1)];
    els.away.value = away.name;
    els.home.value = home.name;
    renderRatings();
  }

  els.tabs.forEach((tab) => tab.addEventListener('click', () => setView(tab.dataset.view)));
  [els.away, els.home].forEach((select) => select.addEventListener('change', renderRatings));
  els.random.addEventListener('click', randomMatchup);
  els.startGame.addEventListener('click', () => beginGame(els.away.value, els.home.value, els.neutral.checked));
  els.nextPlay.addEventListener('click', playBall);
  els.finishGame.addEventListener('click', () => {
    let safety = 0;
    while (liveGame && !liveGame.done && safety < 150) { playBall(); safety += 1; }
  });
  els.startSeason.addEventListener('click', () => createSeason(els.seasonTeam.value));
  els.simWeek.addEventListener('click', simulateWeek);
  els.simSeason.addEventListener('click', () => {
    while (season && season.week < 12) simulateWeek();
  });
  els.newSeason.addEventListener('click', () => {
    season = null;
    saveSeason();
    renderSeason();
    renderRankings();
  });

  teamOptions(els.away, 'Georgia');
  teamOptions(els.home, 'Ohio State');
  teamOptions(els.seasonTeam, 'Georgia');
  renderRatings();
  renderSeason();
  renderRankings();
})();
