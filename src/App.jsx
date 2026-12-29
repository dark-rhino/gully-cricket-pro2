import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, signInWithCustomToken, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, doc, setDoc, getDoc, onSnapshot } from 'firebase/firestore';
import {
  Trophy,
  Play,
  Home,
  Undo2,
  Flame,
  BarChart3,
  Award,
  Calendar,
  Wifi,
  WifiOff,
  Copy,
  Check,
  Calculator,
  X,
  Users,
  RotateCcw,
  ChevronRight,
  Sparkles
} from 'lucide-react';

// ==========================================
// FIREBASE SYNC SETUP (SAFE FALLBACK)
// ==========================================
const hasFirebaseConfig =
  typeof __firebase_config !== 'undefined' && Boolean(__firebase_config);

let firebaseDb = null;
let firebaseAuth = null;
const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';

if (hasFirebaseConfig) {
  try {
    const parsedConfig = JSON.parse(__firebase_config);
    const fbApp = initializeApp(parsedConfig);
    firebaseAuth = getAuth(fbApp);
    firebaseDb = getFirestore(fbApp);
  } catch (err) {
    console.warn('Firebase init skipped:', err);
  }
}

const makeRoomCode = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
};

const makeMilestoneEvent = (kind, title, subtitle) => ({
  id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  kind,
  title,
  subtitle
});

// ==========================================
// IPL TEAM THEMES & DEFAULTS
// ==========================================
const IPL_TEAMS = [
  { id: 'CSK', name: 'Chennai Super Kings', short: 'CSK', from: '#facc15', to: '#1d4ed8' },
  { id: 'MI', name: 'Mumbai Indians', short: 'MI', from: '#2563eb', to: '#06b6d4' },
  { id: 'RCB', name: 'Royal Challengers', short: 'RCB', from: '#dc2626', to: '#111827' },
  { id: 'KKR', name: 'Kolkata Knight Riders', short: 'KKR', from: '#581c87', to: '#eab308' },
  { id: 'DC', name: 'Delhi Capitals', short: 'DC', from: '#1d4ed8', to: '#ef4444' },
  { id: 'GT', name: 'Gujarat Titans', short: 'GT', from: '#0f172a', to: '#38bdf8' },
  { id: 'RR', name: 'Rajasthan Royals', short: 'RR', from: '#ec4899', to: '#1e3a8a' },
  { id: 'SRH', name: 'Sunrisers Hyderabad', short: 'SRH', from: '#f97316', to: '#111827' },
  { id: 'LSG', name: 'Lucknow Super Giants', short: 'LSG', from: '#0284c7', to: '#f59e0b' },
  { id: 'PBKS', name: 'Punjab Kings', short: 'PBKS', from: '#e11d48', to: '#cbd5e1' }
];

const DEFAULT_PLAYER_POOL = ['Rohit', 'Virat', 'Hardik', 'Bumrah', 'Dhoni', 'Surya', 'Gill', 'Jaddu'];

const createEmptyPlayerStats = (name, team) => ({
  name,
  team,
  runs: 0,
  balls: 0,
  fours: 0,
  sixes: 0,
  wickets: 0,
  runsConceded: 0,
  oversBalls: 0,
  catches: 0,
  out: false,
  dismissal: ''
});

const formatOvers = (balls) => {
  const b = Math.max(0, Number(balls) || 0);
  return `${Math.floor(b / 6)}.${b % 6}`;
};

// ==========================================
// IPL-STYLE BALANCED SCHEDULE GENERATOR
// Circle method (Berger tables) so every team plays equally
// ==========================================
const buildTournamentSchedule = (teams, doubleRoundRobin = false) => {
  const list = [...teams];
  if (list.length < 2) return [];

  const hasBye = list.length % 2 !== 0;
  if (hasBye) list.push({ id: 'BYE', name: 'BYE', short: 'BYE', isBye: true });

  const n = list.length;
  const rounds = n - 1;
  const half = n / 2;
  const rotating = list.slice(1);
  const anchor = list[0];
  const fixtures = [];

  for (let r = 0; r < rounds; r++) {
    const order = [anchor, ...rotating];
    for (let i = 0; i < half; i++) {
      const t1 = order[i];
      const t2 = order[n - 1 - i];
      if (!t1.isBye && !t2.isBye) {
        const swap = r % 2 === 1 && i === 0;
        fixtures.push({
          id: `L-${fixtures.length + 1}`,
          leg: 1,
          round: r + 1,
          teamAIndex: swap ? t2.index : t1.index,
          teamBIndex: swap ? t1.index : t2.index,
          completed: false,
          resultText: '',
          winnerIndex: null
        });
      }
    }
    rotating.unshift(rotating.pop());
  }

  if (doubleRoundRobin) {
    const leg1Count = fixtures.length;
    for (let i = 0; i < leg1Count; i++) {
      const base = fixtures[i];
      fixtures.push({
        id: `L2-${fixtures.length + 1}`,
        leg: 2,
        round: base.round + rounds,
        teamAIndex: base.teamBIndex,
        teamBIndex: base.teamAIndex,
        completed: false,
        resultText: '',
        winnerIndex: null
      });
    }
  }

  return fixtures.map((f, idx) => ({ ...f, matchNum: idx + 1 }));
};

const computeMvpPoints = (p) => {
  if (!p) return 0;
  return Number(
    (
      p.runs * 0.5 +
      p.fours * 2.5 +
      p.sixes * 3.5 +
      p.wickets * 25 +
      p.catches * 10
    ).toFixed(1)
  );
};

// ==========================================
// MAIN APP
// ==========================================
export default function App() {
  const [screen, setScreen] = useState('home'); // 'home' | 'mode_select' | 'setup' | 'live' | 'summary'
  const [activeTab, setActiveTab] = useState('score'); // 'score' | 'scorecard' | 'mvp' | 'rr' | 'fixtures'

  // Setup state
  const [mode, setMode] = useState('tournament'); // 'single' | 'series' | 'tournament'
  const [oversPerInnings, setOversPerInnings] = useState(6);
  const [singleBatterMode, setSingleBatterMode] = useState(false);
  const [namePool, setNamePool] = useState(DEFAULT_PLAYER_POOL);

  // Single / Series team state
  const [teamAThemeId, setTeamAThemeId] = useState('CSK');
  const [teamBThemeId, setTeamBThemeId] = useState('MI');
  const [teamAName, setTeamAName] = useState('Chennai Super Kings');
  const [teamBName, setTeamBName] = useState('Mumbai Indians');
  const [teamAPlayers, setTeamAPlayers] = useState(['Rohit', 'Dhoni', 'Jaddu', 'Surya']);
  const [teamBPlayers, setTeamBPlayers] = useState(['Virat', 'Hardik', 'Bumrah', 'Gill']);

  // Tournament state
  const [teamCount, setTeamCount] = useState(4);
  const [doubleRoundRobin, setDoubleRoundRobin] = useState(true);
  const [tournamentTeams, setTournamentTeams] = useState(() =>
    IPL_TEAMS.slice(0, 4).map((t, index) => ({
      index,
      themeId: t.id,
      name: t.name,
      short: t.short,
      players: DEFAULT_PLAYER_POOL.slice(0, 4),
      played: 0,
      won: 0,
      lost: 0,
      tied: 0,
      pts: 0,
      runsFor: 0,
      ballsFor: 0,
      runsAgainst: 0,
      ballsAgainst: 0
    }))
  );

  // Campaign & Match state
  const [campaign, setCampaign] = useState(null);
  const [match, setMatch] = useState(null);
  const [historyStack, setHistoryStack] = useState([]);

  // Multi-phone Sync state
  const [fbUser, setFbUser] = useState(null);
  const [roomCode, setRoomCode] = useState('');
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [syncStatus, setSyncStatus] = useState('offline'); // 'offline' | 'connecting' | 'synced' | 'error'
  const [isViewer, setIsViewer] = useState(false);
  const [showSyncModal, setShowSyncModal] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [syncNotice, setSyncNotice] = useState('');

  // Milestone animation banner (synced via match.lastMilestone)
  const [activeMilestone, setActiveMilestone] = useState(null);
  const lastSeenMilestoneIdRef = useRef(null);

  // Run Rate Calculator state
  const [calcTarget, setCalcTarget] = useState(120);
  const [calcCurrentRuns, setCalcCurrentRuns] = useState(65);
  const [calcOversBowled, setCalcOversBowled] = useState(3.2);
  const [calcTotalOvers, setCalcTotalOvers] = useState(6);

  // Wicket modal
  const [showWicketModal, setShowWicketModal] = useState(false);
  const [wicketType, setWicketType] = useState('Bowled');
  const [wicketFielder, setWicketFielder] = useState('');

  const saveNamesToPool = useCallback((names) => {
    setNamePool((prev) => {
      const merged = [...prev];
      names.forEach((n) => {
        const clean = (n || '').trim();
        if (clean && !merged.includes(clean)) merged.push(clean);
      });
      return merged.slice(0, 24);
    });
  }, []);

  // Auth init before Firestore queries
  useEffect(() => {
    if (!firebaseAuth || !firebaseDb) return;
    let active = true;
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(firebaseAuth, __initial_auth_token);
        } else {
          await signInAnonymously(firebaseAuth);
        }
      } catch {
        if (active) setSyncStatus('error');
      }
    };
    initAuth();
    const unsub = onAuthStateChanged(firebaseAuth, (u) => {
      if (active) setFbUser(u || null);
    });
    return () => {
      active = false;
      unsub();
    };
  }, []);

  // Subscribe to shared room updates (works for both host & other-phone viewers)
  useEffect(() => {
    if (!firebaseDb || !fbUser || !roomCode) return;
    const roomRef = doc(firebaseDb, 'artifacts', appId, 'public', 'data', 'gully_rooms', roomCode);
    setSyncStatus('connecting');

    const unsub = onSnapshot(
      roomRef,
      (snap) => {
        if (!snap.exists()) {
          setSyncStatus('synced');
          return;
        }
        const data = snap.data();
        setSyncStatus('synced');
        if (data?.matchJson && isViewer) {
          try {
            const remoteMatch = JSON.parse(data.matchJson);
            setMatch(remoteMatch);
            if (remoteMatch?.screen) setScreen(remoteMatch.screen);
          } catch (e) {
            console.warn('Bad remote match JSON', e);
          }
        }
        if (data?.campaignJson && isViewer) {
          try {
            setCampaign(JSON.parse(data.campaignJson));
          } catch (e) {
            console.warn('Bad remote campaign JSON', e);
          }
        }
      },
      () => setSyncStatus('error')
    );

    return () => unsub();
  }, [fbUser, roomCode, isViewer]);

  // Push live state to Firestore room when host scores or triggers milestone
  const pushRoomState = useCallback(
    async (nextMatch, nextCampaign, nextScreen) => {
      if (!firebaseDb || !fbUser || !roomCode || isViewer) return;
      try {
        const roomRef = doc(firebaseDb, 'artifacts', appId, 'public', 'data', 'gully_rooms', roomCode);
        await setDoc(
          roomRef,
          {
            roomCode,
            hostUid: fbUser.uid,
            updatedAt: Date.now(),
            matchJson: nextMatch ? JSON.stringify({ ...nextMatch, screen: nextScreen || screen }) : null,
            campaignJson: nextCampaign ? JSON.stringify(nextCampaign) : null
          },
          { merge: true }
        );
        setSyncStatus('synced');
      } catch {
        setSyncStatus('error');
      }
    },
    [fbUser, roomCode, isViewer, screen]
  );

  useEffect(() => {
    if (!match || isViewer || !roomCode) return;
    pushRoomState(match, campaign, screen);
  }, [match, campaign, screen, isViewer, roomCode, pushRoomState]);

  // Trigger broadcast milestone animation locally AND on synced phones
  useEffect(() => {
    const ms = match?.lastMilestone;
    if (!ms?.id || ms.id === lastSeenMilestoneIdRef.current) return;
    lastSeenMilestoneIdRef.current = ms.id;
    setActiveMilestone(ms);
    const timer = setTimeout(() => setActiveMilestone(null), 3200);
    return () => clearTimeout(timer);
  }, [match?.lastMilestone]);

  const handleCreateSyncRoom = async () => {
    const code = makeRoomCode();
    setRoomCode(code);
    setIsViewer(false);
    setSyncNotice('');
    if (!firebaseDb || !fbUser) {
      setSyncStatus('offline');
      setSyncNotice('Local code generated. Connect cloud config to sync across devices.');
      return;
    }
    setSyncStatus('connecting');
    await pushRoomState(match, campaign, screen);
  };

  const handleJoinSyncRoom = async () => {
    const clean = joinCodeInput.trim().toUpperCase();
    if (!clean) return;
    setSyncNotice('');
    if (!firebaseDb || !fbUser) {
      setRoomCode(clean);
      setIsViewer(true);
      setSyncStatus('offline');
      setSyncNotice('Cloud config not detected in this preview; enter a valid room code once connected.');
      return;
    }
    setSyncStatus('connecting');
    try {
      const roomRef = doc(firebaseDb, 'artifacts', appId, 'public', 'data', 'gully_rooms', clean);
      const snap = await getDoc(roomRef);
      if (!snap.exists()) {
        setSyncStatus('error');
        setSyncNotice('Room not found. Check the 6-character code.');
        return;
      }
      setRoomCode(clean);
      setIsViewer(true);
      setSyncStatus('synced');
      setShowSyncModal(false);
    } catch {
      setSyncStatus('error');
      setSyncNotice('Could not join room right now.');
    }
  };

  const syncTournamentTeamCount = (count) => {
    const safeCount = Math.max(2, Math.min(8, Number(count) || 4));
    setTeamCount(safeCount);
    setTournamentTeams((prev) => {
      if (prev.length === safeCount) return prev;
      if (prev.length > safeCount) return prev.slice(0, safeCount).map((t, index) => ({ ...t, index }));
      const next = [...prev];
      for (let i = prev.length; i < safeCount; i++) {
        const theme = IPL_TEAMS[i % IPL_TEAMS.length];
        next.push({
          index: i,
          themeId: theme.id,
          name: theme.name,
          short: theme.short,
          players: DEFAULT_PLAYER_POOL.slice(0, 4),
          played: 0,
          won: 0,
          lost: 0,
          tied: 0,
          pts: 0,
          runsFor: 0,
          ballsFor: 0,
          runsAgainst: 0,
          ballsAgainst: 0
        });
      }
      return next;
    });
  };

  const initializeNewMatch = ({
    tA,
    tB,
    pA,
    pB,
    overs,
    isSingleBatter,
    matchNum = 1,
    mMode = mode,
    tAId = teamAThemeId,
    tBId = teamBThemeId,
    teamAIndex = 0,
    teamBIndex = 1
  }) => {
    const cleanPA = pA.map((n, i) => (n || '').trim() || `Player A${i + 1}`);
    const cleanPB = pB.map((n, i) => (n || '').trim() || `Player B${i + 1}`);
    saveNamesToPool([...cleanPA, ...cleanPB]);

    const playersMap = {};
    cleanPA.forEach((name) => {
      playersMap[`A:${name}`] = createEmptyPlayerStats(name, 'A');
    });
    cleanPB.forEach((name) => {
      playersMap[`B:${name}`] = createEmptyPlayerStats(name, 'B');
    });

    const newMatch = {
      matchNum,
      mode: mMode,
      teamAIndex,
      teamBIndex,
      teamAThemeId: tAId,
      teamBThemeId: tBId,
      teamAName: tA,
      teamBName: tB,
      teamAPlayers: cleanPA,
      teamBPlayers: cleanPB,
      oversPerInnings: overs,
      singleBatterMode: isSingleBatter,
      innings: 1,
      battingTeam: 'A',
      bowlingTeam: 'B',
      score: 0,
      wickets: 0,
      legalBalls: 0,
      target: null,
      firstInningsScore: null,
      firstInningsWickets: null,
      firstInningsOvers: null,
      strikerKey: `A:${cleanPA[0]}`,
      nonStrikerKey: isSingleBatter || cleanPA.length < 2 ? null : `A:${cleanPA[1]}`,
      bowlerKey: `B:${cleanPB[0]}`,
      thisOver: [],
      players: playersMap,
      status: 'live',
      winner: null,
      resultText: '',
      lastMilestone: null
    };

    setIsViewer(false);
    setMatch(newMatch);
    setHistoryStack([]);
    setActiveTab('score');
    setScreen('live');
  };

  const startCampaignOrMatch = () => {
    if (mode === 'tournament') {
      const teams = tournamentTeams.slice(0, teamCount).map((t, index) => ({ ...t, index }));
      const fixtures = buildTournamentSchedule(teams, doubleRoundRobin);
      const newCampaign = {
        mode: 'tournament',
        doubleRoundRobin,
        oversPerInnings,
        singleBatterMode,
        teams,
        fixtures,
        currentFixtureIndex: 0
      };
      setCampaign(newCampaign);
      const first = fixtures[0];
      const tA = teams[first.teamAIndex];
      const tB = teams[first.teamBIndex];
      initializeNewMatch({
        tA: tA.name,
        tB: tB.name,
        pA: tA.players,
        pB: tB.players,
        overs: oversPerInnings,
        isSingleBatter: singleBatterMode,
        matchNum: 1,
        mMode: 'tournament',
        tAId: tA.themeId,
        tBId: tB.themeId,
        teamAIndex: tA.index,
        teamBIndex: tB.index
      });
      return;
    }

    const newCampaign = {
      mode,
      totalMatches: mode === 'series' ? 3 : 1,
      oversPerInnings,
      singleBatterMode,
      teamAThemeId,
      teamBThemeId,
      teamAName,
      teamBName,
      teamAPlayers,
      teamBPlayers
    };
    setCampaign(newCampaign);
    initializeNewMatch({
      tA: teamAName,
      tB: teamBName,
      pA: teamAPlayers,
      pB: teamBPlayers,
      overs: oversPerInnings,
      isSingleBatter: singleBatterMode,
      matchNum: 1,
      mMode: mode,
      tAId: teamAThemeId,
      tBId: teamBThemeId
    });
  };

  const finalizeMatch = (m) => {
    m.status = 'completed';
    if (m.innings === 2 && m.target !== null) {
      if (m.score >= m.target) {
        m.winner = m.battingTeam;
        const winName = m.battingTeam === 'A' ? m.teamAName : m.teamBName;
        const wktsLeft = Math.max(1, m.teamAPlayers.length - 1 - m.wickets);
        m.resultText = `${winName} won by ${wktsLeft} wkt(s)`;
      } else if (m.score === m.target - 1) {
        m.winner = 'TIE';
        m.resultText = 'Match Tied!';
      } else {
        m.winner = m.bowlingTeam;
        const winName = m.bowlingTeam === 'A' ? m.teamAName : m.teamBName;
        m.resultText = `${winName} won by ${m.target - 1 - m.score} runs`;
      }
    }

    if (campaign?.mode === 'tournament') {
      setCampaign((prev) => {
        if (!prev) return prev;
        const idx = prev.currentFixtureIndex;
        const fixture = prev.fixtures[idx];
        if (!fixture || fixture.completed) return prev;

        const teams = prev.teams.map((t) => ({ ...t }));
        const tA = teams[fixture.teamAIndex];
        const tB = teams[fixture.teamBIndex];

        const inn1Balls = Math.max(1, Math.round((m.firstInningsOvers || 0) * 6));
        const inn2Balls = Math.max(1, m.legalBalls);

        tA.played += 1;
        tB.played += 1;
        tA.runsFor += m.firstInningsScore || 0;
        tA.ballsFor += inn1Balls;
        tB.runsAgainst += m.firstInningsScore || 0;
        tB.ballsAgainst += inn1Balls;

        tB.runsFor += m.score;
        tB.ballsFor += inn2Balls;
        tA.runsAgainst += m.score;
        tA.ballsAgainst += inn2Balls;

        let winnerIndex = null;
        if (m.winner === 'A') {
          tA.won += 1;
          tA.pts += 2;
          tB.lost += 1;
          winnerIndex = tA.index;
        } else if (m.winner === 'B') {
          tB.won += 1;
          tB.pts += 2;
          tA.lost += 1;
          winnerIndex = tB.index;
        } else {
          tA.tied += 1;
          tB.tied += 1;
          tA.pts += 1;
          tB.pts += 1;
        }

        const fixtures = prev.fixtures.map((f, i) =>
          i === idx ? { ...f, completed: true, resultText: m.resultText, winnerIndex } : f
        );
        return { ...prev, teams, fixtures };
      });
    }
  };

  const recordBall = ({
    runs = 0,
    isWide = false,
    isNoBall = false,
    isWicket = false,
    wType = 'Bowled',
    fielderKey = null
  }) => {
    if (!match || match.status !== 'live' || isViewer) return;
    setHistoryStack((prev) => [...prev.slice(-29), JSON.parse(JSON.stringify(match))]);

    const m = JSON.parse(JSON.stringify(match));
    const prevScore = m.score;
    const isLegal = !isWide && !isNoBall;
    const extraRun = isWide || isNoBall ? 1 : 0;

    m.score += runs + extraRun;
    if (isLegal) m.legalBalls += 1;

    const bowler = m.players[m.bowlerKey];
    if (bowler) {
      bowler.runsConceded += runs + extraRun;
      if (isLegal) bowler.oversBalls += 1;
      if (isWicket && wType !== 'Run Out') bowler.wickets += 1;
    }

    const striker = m.players[m.strikerKey];
    const prevBatterRuns = striker?.runs || 0;
    if (striker && !isWide) {
      striker.runs += runs;
      if (isLegal) striker.balls += 1;
      if (runs === 4) striker.fours += 1;
      if (runs === 6) striker.sixes += 1;
    }

    if (isWicket && fielderKey && m.players[fielderKey]) {
      m.players[fielderKey].catches += 1;
    }

    // Detect & broadcast milestones (50, 100, Team 50, Team 100, Wicket)
    const battingTeamName = m.battingTeam === 'A' ? m.teamAName : m.teamBName;
    let milestone = null;
    if (isWicket) {
      milestone = makeMilestoneEvent(
        'wicket',
        'WICKET!',
        `${striker?.name || 'Batter'} out (${wType}) • ${m.score}/${m.wickets + 1}`
      );
    } else if (striker && prevBatterRuns < 100 && striker.runs >= 100) {
      milestone = makeMilestoneEvent('century', 'CENTURY! 💯', `${striker.name} reaches 100 (${striker.balls}b)`);
    } else if (striker && prevBatterRuns < 50 && striker.runs >= 50) {
      milestone = makeMilestoneEvent('fifty', 'HALF CENTURY! 🔥', `${striker.name} brings up 50 (${striker.balls}b)`);
    } else if (prevScore < 100 && m.score >= 100) {
      milestone = makeMilestoneEvent('team100', 'TEAM 100! 🚀', `${battingTeamName} crosses 100`);
    } else if (prevScore < 50 && m.score >= 50) {
      milestone = makeMilestoneEvent('team50', 'TEAM 50! ⚡', `${battingTeamName} crosses 50`);
    }
    if (milestone) m.lastMilestone = milestone;

    // Ball badge in current over
    const badgeLabel = isWicket ? 'W' : isWide ? `WD${runs ? `+${runs}` : ''}` : isNoBall ? `NB${runs ? `+${runs}` : ''}` : `${runs}`;
    m.thisOver.push({ label: badgeLabel, isWicket, runs, isWide, isNoBall });

    if (isWicket) {
      m.wickets += 1;
      if (striker) {
        striker.out = true;
        striker.dismissal = wType;
      }
      const batRoster = m.battingTeam === 'A' ? m.teamAPlayers : m.teamBPlayers;
      const nextBatter = batRoster.find((name) => {
        const key = `${m.battingTeam}:${name}`;
        return key !== m.strikerKey && key !== m.nonStrikerKey && !m.players[key]?.out;
      });
      m.strikerKey = nextBatter ? `${m.battingTeam}:${nextBatter}` : null;
    } else if (!m.singleBatterMode && runs % 2 === 1 && m.nonStrikerKey) {
      const tmp = m.strikerKey;
      m.strikerKey = m.nonStrikerKey;
      m.nonStrikerKey = tmp;
    }

    const maxBalls = m.oversPerInnings * 6;
    const maxWickets = (m.battingTeam === 'A' ? m.teamAPlayers.length : m.teamBPlayers.length) - 1;
    const allOut = m.wickets >= Math.max(1, maxWickets) || !m.strikerKey;
    const oversDone = m.legalBalls >= maxBalls;
    const targetReached = m.innings === 2 && m.target !== null && m.score >= m.target;

    if (isLegal && m.legalBalls % 6 === 0 && !oversDone && !allOut && !targetReached) {
      m.thisOver = [];
      if (!m.singleBatterMode && m.nonStrikerKey) {
        const tmp = m.strikerKey;
        m.strikerKey = m.nonStrikerKey;
        m.nonStrikerKey = tmp;
      }
      const bowlRoster = m.bowlingTeam === 'A' ? m.teamAPlayers : m.teamBPlayers;
      const curIdx = bowlRoster.findIndex((n) => `${m.bowlingTeam}:${n}` === m.bowlerKey);
      const nextBowler = bowlRoster[(curIdx + 1) % bowlRoster.length];
      m.bowlerKey = `${m.bowlingTeam}:${nextBowler}`;
    }

    if (targetReached || (m.innings === 2 && (oversDone || allOut))) {
      finalizeMatch(m);
      setMatch(m);
      setScreen('summary');
      return;
    }

    if (m.innings === 1 && (oversDone || allOut)) {
      m.firstInningsScore = m.score;
      m.firstInningsWickets = m.wickets;
      m.firstInningsOvers = m.legalBalls / 6;
      m.target = m.score + 1;
      m.innings = 2;
      m.battingTeam = m.battingTeam === 'A' ? 'B' : 'A';
      m.bowlingTeam = m.bowlingTeam === 'A' ? 'B' : 'A';
      m.score = 0;
      m.wickets = 0;
      m.legalBalls = 0;
      m.thisOver = [];

      const nextBatRoster = m.battingTeam === 'A' ? m.teamAPlayers : m.teamBPlayers;
      const nextBowlRoster = m.bowlingTeam === 'A' ? m.teamAPlayers : m.teamBPlayers;
      m.strikerKey = `${m.battingTeam}:${nextBatRoster[0]}`;
      m.nonStrikerKey = m.singleBatterMode || nextBatRoster.length < 2 ? null : `${m.battingTeam}:${nextBatRoster[1]}`;
      m.bowlerKey = `${m.bowlingTeam}:${nextBowlRoster[0]}`;
    }

    setMatch(m);
  };

  const standByPoints = useMemo(() => {
    if (!campaign?.teams) return [];
    return [...campaign.teams].sort((a, b) => {
      if (b.pts !== a.pts) return b.pts - a.pts;
      if (b.won !== a.won) return b.won - a.won;
      const nrrA = a.ballsFor > 0 ? a.runsFor / (a.ballsFor / 6) : 0;
      const nrrB = b.ballsFor > 0 ? b.runsFor / (b.ballsFor / 6) : 0;
      return nrrB - nrrA;
    });
  }, [campaign]);

  const rrCalcResult = useMemo(() => {
    const whole = Math.floor(Number(calcOversBowled) || 0);
    const ballsPart = Math.min(5, Math.round(((Number(calcOversBowled) || 0) - whole) * 10));
    const ballsBowled = Math.max(0, whole * 6 + ballsPart);
    const totalBalls = Math.max(1, (Number(calcTotalOvers) || 1) * 6);
    const ballsLeft = Math.max(0, totalBalls - ballsBowled);
    const runs = Number(calcCurrentRuns) || 0;
    const target = Number(calcTarget) || 0;
    const runsLeft = Math.max(0, target - runs);

    const crr = ballsBowled > 0 ? (runs / ballsBowled) * 6 : 0;
    const rrr = ballsLeft > 0 ? (runsLeft / ballsLeft) * 6 : 0;
    const projected = ballsBowled > 0 ? crr * (totalBalls / 6) : 0;
    return { crr, rrr, runsLeft, ballsLeft, projected };
  }, [calcTarget, calcCurrentRuns, calcOversBowled, calcTotalOvers]);

  const bgStyle = useMemo(() => {
    const tA = IPL_TEAMS.find((t) => t.id === (match?.teamAThemeId || teamAThemeId)) || IPL_TEAMS[0];
    const tB = IPL_TEAMS.find((t) => t.id === (match?.teamBThemeId || teamBThemeId)) || IPL_TEAMS[1];
    const topColor = match?.battingTeam === 'B' ? tB.from : tA.from;
    const bottomColor = match?.battingTeam === 'B' ? tA.to : tB.to;
    return {
      background: `radial-gradient(circle at top, ${topColor}55, transparent 55%), linear-gradient(180deg, #070f26 0%, ${bottomColor}33 100%)`
    };
  }, [match?.teamAThemeId, match?.teamBThemeId, match?.battingTeam, teamAThemeId, teamBThemeId]);

  const renderSyncBadge = () => (
    <button
      type="button"
      onClick={() => setShowSyncModal(true)}
      className="px-2.5 py-1.5 rounded-xl bg-white/15 border border-white/20 text-[10px] font-black flex items-center gap-1.5 text-white"
    >
      {syncStatus === 'synced' ? (
        <Wifi className="w-3.5 h-3.5 text-emerald-300" />
      ) : (
        <WifiOff className="w-3.5 h-3.5 text-amber-300" />
      )}
      <span>{roomCode ? (isViewer ? `VIEW ${roomCode}` : `LIVE ${roomCode}`) : 'SYNC'}</span>
    </button>
  );

  const renderHome = () => (
    <div className="flex flex-col min-h-[90vh] justify-between px-4 py-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#ff007a] to-[#00d4ff] flex items-center justify-center shadow-lg">
            <Trophy className="w-5 h-5 text-white" />
          </div>
          <div>
            <p className="text-[10px] tracking-[0.22em] uppercase text-white/70 font-bold">IPL Round-Robin Edition</p>
            <h1 className="text-lg font-black tracking-tight text-white">GULLY CRICKET</h1>
          </div>
        </div>
        {renderSyncBadge()}
      </div>

      <div className="rounded-3xl bg-white/10 backdrop-blur-md border border-white/20 overflow-hidden shadow-2xl my-6">
        <div className="h-1.5 w-full bg-gradient-to-r from-[#00d4ff] via-[#ff007a] to-[#facc15]" />
        <div className="p-5 space-y-4">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 text-[10px] font-bold uppercase tracking-wider text-cyan-200">
            <Sparkles className="w-3.5 h-3.5" /> Broadcast Milestones + Multi-Phone Sync
          </div>
          <h2 className="text-2xl font-black leading-tight text-white">
            Score Every Ball. Sync Every Phone.
          </h2>
          <p className="text-xs text-white/75 leading-relaxed">
            Balanced IPL-style round-robin schedules, live CRR/RRR chase calculator, and synced 50/100/Wicket animations.
          </p>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-xl bg-black/30 p-2.5 border border-white/10">
              <span className="text-cyan-300 font-black">4s</span> = +2.5 pts
            </div>
            <div className="rounded-xl bg-black/30 p-2.5 border border-white/10">
              <span className="text-emerald-300 font-black">Catch</span> = +10 pts
            </div>
            <div className="rounded-xl bg-black/30 p-2.5 border border-white/10">
              <span className="text-amber-300 font-black">6s</span> = +3.5 pts
            </div>
            <div className="rounded-xl bg-black/30 p-2.5 border border-white/10">
              <span className="text-rose-300 font-black">Wicket</span> = +25 pts
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-2.5">
        <button
          type="button"
          onClick={() => {
            setIsViewer(false);
            setScreen('mode_select');
          }}
          className="w-full py-4 rounded-2xl bg-gradient-to-r from-[#ff007a] to-[#c90060] text-white font-black text-base shadow-xl flex items-center justify-center gap-2"
        >
          <Play className="w-5 h-5 fill-current" />
          NEW TOURNAMENT / MATCH
        </button>
        <button
          type="button"
          onClick={() => setShowSyncModal(true)}
          className="w-full py-3 rounded-2xl bg-cyan-500/20 border border-cyan-300/40 text-cyan-200 font-black text-xs flex items-center justify-center gap-2"
        >
          <Wifi className="w-4 h-4" />
          SYNC / JOIN MATCH ON ANOTHER PHONE
        </button>
        {match && (
          <button
            type="button"
            onClick={() => setScreen('live')}
            className="w-full py-3 rounded-2xl bg-white/10 border border-white/20 text-white font-bold text-xs flex items-center justify-center gap-2"
          >
            <RotateCcw className="w-4 h-4" />
            Resume Match ({match.teamAName} vs {match.teamBName})
          </button>
        )}
      </div>
    </div>
  );

  const renderModeSelect = () => (
    <div className="px-4 py-6 space-y-4">
      <div className="flex items-center justify-between">
        <button type="button" onClick={() => setScreen('home')} className="p-2 rounded-xl bg-white/10">
          <Home className="w-4 h-4" />
        </button>
        <h2 className="text-base font-black uppercase tracking-wider">Choose Mode</h2>
        {renderSyncBadge()}
      </div>

      {[
        {
          id: 'tournament',
          title: 'Tournament Mode (IPL)',
          desc: 'Pick 2–8 teams, single or double round-robin, equal fixtures & live NRR table.',
          badge: 'Recommended'
        },
        {
          id: 'series',
          title: 'Series Match',
          desc: '3-match gully showdown between two squads.',
          badge: '3 Matches'
        },
        {
          id: 'single',
          title: 'Single Match',
          desc: 'Quick one-off match with instant scorecard.',
          badge: 'Quick'
        }
      ].map((m) => (
        <button
          key={m.id}
          type="button"
          onClick={() => {
            setMode(m.id);
            setScreen('setup');
          }}
          className="w-full text-left rounded-2xl bg-white/10 hover:bg-white/15 border border-white/20 p-4 flex items-center justify-between gap-3"
        >
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="font-black text-sm text-white">{m.title}</span>
              <span className="px-2 py-0.5 rounded-full bg-cyan-400/20 text-cyan-200 text-[10px] font-bold">
                {m.badge}
              </span>
            </div>
            <p className="text-xs text-white/70">{m.desc}</p>
          </div>
          <ChevronRight className="w-5 h-5 text-white/60 shrink-0" />
        </button>
      ))}
    </div>
  );

  const renderSetup = () => {
    const previewFixtures =
      mode === 'tournament'
        ? buildTournamentSchedule(
            tournamentTeams.slice(0, teamCount).map((t, index) => ({ ...t, index })),
            doubleRoundRobin
          )
        : [];

    return (
      <div className="px-4 py-5 space-y-4 pb-24">
        <div className="flex items-center justify-between">
          <button type="button" onClick={() => setScreen('mode_select')} className="p-2 rounded-xl bg-white/10">
            <Home className="w-4 h-4" />
          </button>
          <h2 className="text-sm font-black uppercase tracking-wider">
            {mode === 'tournament' ? 'Tournament Setup' : 'Match Setup'}
          </h2>
          {renderSyncBadge()}
        </div>

        <div className="rounded-2xl bg-white/10 border border-white/15 p-3.5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-white/80">Overs per innings</span>
            <div className="flex gap-1.5">
              {[2, 4, 6, 8, 10, 20].map((o) => (
                <button
                  key={o}
                  type="button"
                  onClick={() => setOversPerInnings(o)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-black ${
                    oversPerInnings === o ? 'bg-[#ff007a] text-white' : 'bg-black/30 text-white/70'
                  }`}
                >
                  {o}
                </button>
              ))}
            </div>
          </div>

          <label className="flex items-center justify-between text-xs font-bold text-white/85">
            <span>Single Batter Gully Mode</span>
            <input
              type="checkbox"
              checked={singleBatterMode}
              onChange={(e) => setSingleBatterMode(e.target.checked)}
              className="w-4 h-4 accent-[#ff007a]"
            />
          </label>
        </div>

        {mode === 'tournament' ? (
          <>
            <div className="rounded-2xl bg-white/10 border border-white/15 p-3.5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-cyan-200 flex items-center gap-1.5">
                  <Users className="w-4 h-4" /> How many teams?
                </span>
                <span className="text-xs font-bold text-white/75">
                  {previewFixtures.length} matches total
                </span>
              </div>
              <div className="grid grid-cols-7 gap-1.5">
                {[2, 3, 4, 5, 6, 7, 8].map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => syncTournamentTeamCount(cnt)}
                    className={`py-2 rounded-xl text-xs font-black ${
                      teamCount === cnt ? 'bg-cyan-400 text-slate-950' : 'bg-black/30 text-white/80'
                    }`}
                  >
                    {cnt}
                  </button>
                ))}
              </div>
              <label className="flex items-center justify-between text-xs font-bold text-white/85 pt-1">
                <span>IPL Double Round-Robin (Home &amp; Away)</span>
                <input
                  type="checkbox"
                  checked={doubleRoundRobin}
                  onChange={(e) => setDoubleRoundRobin(e.target.checked)}
                  className="w-4 h-4 accent-cyan-400"
                />
              </label>
            </div>

            <div className="space-y-2.5">
              {tournamentTeams.slice(0, teamCount).map((t, idx) => (
                <div key={t.index} className="rounded-2xl bg-white/10 border border-white/15 p-3 space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-black text-amber-300">T{idx + 1}</span>
                    <input
                      value={t.name}
                      onChange={(e) => {
                        const val = e.target.value;
                        setTournamentTeams((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, name: val } : item))
                        );
                      }}
                      className="flex-1 rounded-xl bg-black/35 border border-white/20 px-3 py-1.5 text-xs font-bold text-white"
                    />
                    <select
                      value={t.themeId}
                      onChange={(e) => {
                        const themeId = e.target.value;
                        const theme = IPL_TEAMS.find((x) => x.id === themeId) || IPL_TEAMS[0];
                        setTournamentTeams((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, themeId, short: theme.short } : item
                          )
                        );
                      }}
                      className="rounded-xl bg-black/45 border border-white/20 px-2 py-1.5 text-xs font-bold text-white"
                    >
                      {IPL_TEAMS.map((th) => (
                        <option key={th.id} value={th.id}>
                          {th.short}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {t.players.map((pName, pIdx) => (
                      <input
                        key={pIdx}
                        value={pName}
                        placeholder={`Player ${pIdx + 1}`}
                        onChange={(e) => {
                          const val = e.target.value;
                          setTournamentTeams((prev) =>
                            prev.map((item, i) => {
                              if (i !== idx) return item;
                              const nextPlayers = [...item.players];
                              nextPlayers[pIdx] = val;
                              return { ...item, players: nextPlayers };
                            })
                          );
                        }}
                        className="rounded-lg bg-black/25 border border-white/15 px-2.5 py-1 text-xs text-white"
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : (
          <div className="space-y-3">
            {[
              {
                label: 'Team A',
                name: teamAName,
                setName: setTeamAName,
                themeId: teamAThemeId,
                setThemeId: setTeamAThemeId,
                players: teamAPlayers,
                setPlayers: setTeamAPlayers
              },
              {
                label: 'Team B',
                name: teamBName,
                setName: setTeamBName,
                themeId: teamBThemeId,
                setThemeId: setTeamBThemeId,
                players: teamBPlayers,
                setPlayers: setTeamBPlayers
              }
            ].map((side) => (
              <div key={side.label} className="rounded-2xl bg-white/10 border border-white/15 p-3 space-y-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-black text-cyan-300">{side.label}</span>
                  <input
                    value={side.name}
                    onChange={(e) => side.setName(e.target.value)}
                    className="flex-1 rounded-xl bg-black/35 border border-white/20 px-3 py-1.5 text-xs font-bold text-white"
                  />
                  <select
                    value={side.themeId}
                    onChange={(e) => side.setThemeId(e.target.value)}
                    className="rounded-xl bg-black/45 border border-white/20 px-2 py-1.5 text-xs font-bold text-white"
                  >
                    {IPL_TEAMS.map((th) => (
                      <option key={th.id} value={th.id}>
                        {th.short}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {side.players.map((p, idx) => (
                    <input
                      key={idx}
                      value={p}
                      onChange={(e) => {
                        const next = [...side.players];
                        next[idx] = e.target.value;
                        side.setPlayers(next);
                      }}
                      className="rounded-lg bg-black/25 border border-white/15 px-2.5 py-1 text-xs text-white"
                    />
                  ))}
                </div>
                <div className="flex flex-wrap gap-1 pt-1">
                  {namePool.slice(0, 6).map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => {
                        const next = [...side.players];
                        const emptyIdx = next.findIndex((x) => !x.trim());
                        next[emptyIdx >= 0 ? emptyIdx : 0] = chip;
                        side.setPlayers(next);
                      }}
                      className="px-2 py-0.5 rounded-full bg-white/10 text-[10px] text-white/80"
                    >
                      + {chip}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={startCampaignOrMatch}
          className="w-full py-4 rounded-2xl bg-gradient-to-r from-[#ff007a] to-[#00d4ff] text-slate-950 font-black text-sm shadow-xl"
        >
          START {mode === 'tournament' ? `TOURNAMENT (${previewFixtures.length} MATCHES)` : 'MATCH'}
        </button>
      </div>
    );
  };

  const renderLive = () => {
    if (!match) return null;
    const battingTeamName = match.battingTeam === 'A' ? match.teamAName : match.teamBName;
    const striker = match.players[match.strikerKey];
    const nonStriker = match.nonStrikerKey ? match.players[match.nonStrikerKey] : null;
    const bowler = match.players[match.bowlerKey];
    const crr = match.legalBalls > 0 ? ((match.score / match.legalBalls) * 6).toFixed(2) : '0.00';

    const ballsLeft = Math.max(0, match.oversPerInnings * 6 - match.legalBalls);
    const runsNeeded = match.target !== null ? Math.max(0, match.target - match.score) : null;
    const rrr =
      match.innings === 2 && ballsLeft > 0 && runsNeeded !== null
        ? ((runsNeeded / ballsLeft) * 6).toFixed(2)
        : null;

    const bowlRoster = match.bowlingTeam === 'A' ? match.teamAPlayers : match.teamBPlayers;

    return (
      <div className="min-h-screen flex flex-col justify-between pb-20">
        <div>
          <div className="sticky top-0 z-30 bg-black/45 backdrop-blur-md border-b border-white/15 px-3 py-2.5 flex items-center justify-between">
            <button type="button" onClick={() => setScreen('home')} className="p-2 rounded-xl bg-white/10 text-white">
              <Home className="w-4 h-4" />
            </button>
            <div className="text-center">
              <p className="text-[11px] font-black uppercase tracking-widest text-white">
                M{match.matchNum} • INN {match.innings} • {battingTeamName}
              </p>
              <p className="text-[10px] text-white/75">
                {match.teamAName} vs {match.teamBName}
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              {renderSyncBadge()}
              <button
                type="button"
                onClick={() => {
                  if (!historyStack.length || isViewer) return;
                  setMatch(historyStack[historyStack.length - 1]);
                  setHistoryStack((s) => s.slice(0, -1));
                }}
                disabled={!historyStack.length || isViewer}
                className="p-2 rounded-xl bg-white/10 text-white disabled:opacity-30"
              >
                <Undo2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="px-3 pt-3">
            <div
              className={`grid ${
                campaign?.mode === 'tournament' ? 'grid-cols-5' : 'grid-cols-4'
              } gap-1 p-1 rounded-2xl bg-black/35 border border-white/15`}
            >
              {[
                { id: 'score', label: 'SCORE', icon: Flame },
                { id: 'scorecard', label: 'CARD', icon: BarChart3 },
                { id: 'mvp', label: 'MVP', icon: Award },
                { id: 'rr', label: 'RR CALC', icon: Calculator },
                ...(campaign?.mode === 'tournament' ? [{ id: 'fixtures', label: 'TABLE', icon: Calendar }] : [])
              ].map((t) => {
                const Icon = t.icon;
                const active = activeTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTab(t.id)}
                    className={`py-2 rounded-xl text-[10px] font-black flex items-center justify-center gap-1 ${
                      active ? 'bg-white text-slate-950' : 'text-white/75'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {activeTab === 'score' && (
            <div className="px-3 pt-3 space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-2xl bg-black/40 border border-cyan-300/40 p-3">
                  <p className="text-[10px] uppercase text-cyan-300 font-bold">Striker *</p>
                  <p className="text-sm font-black text-white truncate">{striker?.name || 'All Out'}</p>
                  {striker && (
                    <p className="text-xs text-white/80 mt-0.5">
                      {striker.runs} ({striker.balls}b) • 4s:{striker.fours} 6s:{striker.sixes}
                    </p>
                  )}
                </div>
                <div className="rounded-2xl bg-black/35 border border-white/15 p-3">
                  <p className="text-[10px] uppercase text-white/60 font-bold">
                    {match.singleBatterMode ? 'Mode' : 'Non-Striker'}
                  </p>
                  <p className="text-sm font-black text-white truncate">
                    {match.singleBatterMode ? 'Single Batter' : nonStriker?.name || '-'}
                  </p>
                  {!match.singleBatterMode && nonStriker && (
                    <p className="text-xs text-white/70 mt-0.5">
                      {nonStriker.runs} ({nonStriker.balls}b)
                    </p>
                  )}
                </div>
              </div>

              <div className="rounded-2xl bg-black/35 border border-white/15 px-3 py-2 flex items-center justify-between text-xs">
                <span className="text-white/75">
                  Bowler: <strong className="text-white">{bowler?.name}</strong>
                </span>
                <span className="font-black text-amber-300">
                  {bowler?.wickets || 0}-{bowler?.runsConceded || 0} ({formatOvers(bowler?.oversBalls || 0)})
                </span>
              </div>

              <div className="rounded-2xl bg-black/35 border border-white/15 p-3 flex items-center justify-between">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[10px] uppercase text-white/60 font-bold mr-1">This Over</span>
                  {match.thisOver.length === 0 ? (
                    <span className="text-xs text-white/40">-</span>
                  ) : (
                    match.thisOver.map((b, i) => (
                      <span
                        key={i}
                        className={`px-2 py-0.5 rounded-full text-[11px] font-black ${
                          b.isWicket
                            ? 'bg-rose-500 text-white'
                            : b.runs === 6
                            ? 'bg-amber-400 text-slate-950'
                            : b.runs === 4
                            ? 'bg-cyan-400 text-slate-950'
                            : b.isWide || b.isNoBall
                            ? 'bg-purple-500 text-white'
                            : 'bg-white/15 text-white'
                        }`}
                      >
                        {b.label}
                      </span>
                    ))
                  )}
                </div>
                <span className="text-xs font-black text-cyan-300">CRR {crr}</span>
              </div>

              {isViewer ? (
                <div className="rounded-2xl bg-cyan-500/15 border border-cyan-300/30 p-4 text-center text-xs font-bold text-cyan-200">
                  Viewer Mode active — watching live room <span className="font-black">{roomCode}</span>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="grid grid-cols-4 gap-2">
                    {[0, 1, 2, 3].map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => recordBall({ runs: r })}
                        className="py-3.5 rounded-2xl bg-white/15 hover:bg-white/25 font-black text-base"
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    <button
                      type="button"
                      onClick={() => recordBall({ runs: 4 })}
                      className="py-3.5 rounded-2xl bg-cyan-400 text-slate-950 font-black text-base"
                    >
                      4
                    </button>
                    <button
                      type="button"
                      onClick={() => recordBall({ runs: 6 })}
                      className="py-3.5 rounded-2xl bg-amber-400 text-slate-950 font-black text-base"
                    >
                      6
                    </button>
                    <button
                      type="button"
                      onClick={() => recordBall({ isWide: true })}
                      className="py-3.5 rounded-2xl bg-purple-500/80 text-white font-black text-xs"
                    >
                      WD
                    </button>
                    <button
                      type="button"
                      onClick={() => recordBall({ isNoBall: true })}
                      className="py-3.5 rounded-2xl bg-purple-500/80 text-white font-black text-xs"
                    >
                      NB
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setWicketType('Bowled');
                      setWicketFielder('');
                      setShowWicketModal(true);
                    }}
                    className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-rose-600 to-red-500 text-white font-black text-sm shadow-lg"
                  >
                    WICKET
                  </button>
                </div>
              )}
            </div>
          )}

          {activeTab === 'scorecard' && (
            <div className="px-3 pt-3 space-y-2">
              {Object.values(match.players).map((p) => (
                <div
                  key={`${p.team}:${p.name}`}
                  className="rounded-xl bg-black/35 border border-white/10 px-3 py-2 flex items-center justify-between text-xs"
                >
                  <div>
                    <span className="font-black text-white">{p.name}</span>
                    <span className="ml-2 text-[10px] text-white/60">({p.team})</span>
                    {p.out && <span className="ml-2 text-[10px] text-rose-300">OUT • {p.dismissal}</span>}
                  </div>
                  <div className="text-right font-bold text-white/90">
                    {p.runs}({p.balls}) • {p.wickets}W
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'mvp' && (
            <div className="px-3 pt-3 space-y-2">
              {Object.values(match.players)
                .map((p) => ({ ...p, pts: computeMvpPoints(p) }))
                .sort((a, b) => b.pts - a.pts)
                .map((p, i) => (
                  <div
                    key={`${p.team}:${p.name}`}
                    className="rounded-xl bg-black/35 border border-white/10 px-3 py-2 flex items-center justify-between text-xs"
                  >
                    <span className="font-black text-white">
                      #{i + 1} {p.name}
                    </span>
                    <span className="font-black text-amber-300">{p.pts} pts</span>
                  </div>
                ))}
            </div>
          )}

          {activeTab === 'rr' && (
            <div className="px-3 pt-3 space-y-3">
              <div className="rounded-2xl bg-black/45 border border-white/20 p-4 space-y-3">
                <p className="text-xs font-black uppercase text-cyan-300 flex items-center gap-1.5">
                  <Calculator className="w-4 h-4" /> Live Run Rate &amp; Chase Calculator
                </p>
                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <label className="space-y-1">
                    <span className="text-white/70">Target</span>
                    <input
                      type="number"
                      value={calcTarget}
                      onChange={(e) => setCalcTarget(e.target.value)}
                      className="w-full rounded-xl bg-black/40 border border-white/20 px-3 py-2 font-bold text-white"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-white/70">Current Runs</span>
                    <input
                      type="number"
                      value={calcCurrentRuns}
                      onChange={(e) => setCalcCurrentRuns(e.target.value)}
                      className="w-full rounded-xl bg-black/40 border border-white/20 px-3 py-2 font-bold text-white"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-white/70">Overs Bowled (e.g. 3.2)</span>
                    <input
                      type="number"
                      step="0.1"
                      value={calcOversBowled}
                      onChange={(e) => setCalcOversBowled(e.target.value)}
                      className="w-full rounded-xl bg-black/40 border border-white/20 px-3 py-2 font-bold text-white"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-white/70">Total Overs</span>
                    <input
                      type="number"
                      value={calcTotalOvers}
                      onChange={(e) => setCalcTotalOvers(e.target.value)}
                      className="w-full rounded-xl bg-black/40 border border-white/20 px-3 py-2 font-bold text-white"
                    />
                  </label>
                </div>
                <div className="grid grid-cols-3 gap-2 pt-1 text-center">
                  <div className="rounded-xl bg-white/10 p-2.5">
                    <p className="text-[10px] text-white/65">CRR</p>
                    <p className="text-lg font-black text-cyan-300">{rrCalcResult.crr.toFixed(2)}</p>
                  </div>
                  <div className="rounded-xl bg-white/10 p-2.5">
                    <p className="text-[10px] text-white/65">RRR</p>
                    <p className="text-lg font-black text-amber-300">
                      {rrCalcResult.runsLeft === 0 ? '0.00' : rrCalcResult.rrr.toFixed(2)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-white/10 p-2.5">
                    <p className="text-[10px] text-white/65">PROJ</p>
                    <p className="text-lg font-black text-emerald-300">{Math.round(rrCalcResult.projected)}</p>
                  </div>
                </div>
                <p className="text-xs text-white/80 text-center">
                  Need <span className="font-black text-white">{rrCalcResult.runsLeft}</span> runs in{' '}
                  <span className="font-black text-white">{rrCalcResult.ballsLeft}</span> balls
                </p>
              </div>
            </div>
          )}

          {activeTab === 'fixtures' && campaign?.mode === 'tournament' && (
            <div className="px-3 pt-3 space-y-3">
              <div className="rounded-2xl bg-black/40 border border-white/15 p-3 space-y-1.5">
                <p className="text-xs font-black uppercase text-amber-300">Points Table</p>
                {standByPoints.map((t, i) => (
                  <div key={t.index} className="flex items-center justify-between text-xs py-1 border-b border-white/10 last:border-none">
                    <span className="font-bold text-white">
                      {i + 1}. {t.short}
                    </span>
                    <span className="text-white/75">
                      P:{t.played} W:{t.won} L:{t.lost} • <strong className="text-cyan-300">{t.pts} pts</strong>
                    </span>
                  </div>
                ))}
              </div>
              <div className="rounded-2xl bg-black/40 border border-white/15 p-3 space-y-1.5">
                <p className="text-xs font-black uppercase text-cyan-300">Schedule</p>
                {campaign.fixtures.map((f) => (
                  <div key={f.id} className="flex items-center justify-between text-xs py-1">
                    <span className="text-white/85">
                      M{f.matchNum}: {campaign.teams[f.teamAIndex]?.short} vs {campaign.teams[f.teamBIndex]?.short}
                    </span>
                    <span className="text-[10px] font-bold text-emerald-300">
                      {f.completed ? f.resultText : 'Upcoming'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md bg-[#050b1c]/95 border-t border-white/15 px-4 py-2.5 flex items-center justify-between text-xs">
          <div>
            <span className="text-[10px] uppercase text-white/60 block">{battingTeamName}</span>
            <span className="text-lg font-black text-white">
              {match.score}-{match.wickets}
            </span>
            <span className="ml-2 text-white/70">
              ({formatOvers(match.legalBalls)}/{match.oversPerInnings})
            </span>
          </div>
          <div className="text-right">
            {match.target !== null ? (
              <>
                <span className="text-xs font-black text-amber-300 block">
                  Need {runsNeeded} in {ballsLeft}b
                </span>
                <span className="text-[10px] text-white/70">RRR {rrr || '0.00'}</span>
              </>
            ) : (
              <span className="text-xs font-bold text-cyan-300">CRR {crr}</span>
            )}
          </div>
        </div>

        {showWicketModal && (
          <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
            <div className="w-full max-w-sm rounded-3xl bg-[#0f172a] border border-white/20 p-4 space-y-3">
              <h3 className="text-sm font-black text-white">Confirm Wicket</h3>
              <select
                value={wicketType}
                onChange={(e) => setWicketType(e.target.value)}
                className="w-full rounded-xl bg-black/40 border border-white/20 px-3 py-2 text-xs text-white"
              >
                {['Bowled', 'Caught', 'LBW', 'Run Out', 'Stumped'].map((wt) => (
                  <option key={wt} value={wt}>
                    {wt}
                  </option>
                ))}
              </select>
              {wicketType === 'Caught' && (
                <select
                  value={wicketFielder}
                  onChange={(e) => setWicketFielder(e.target.value)}
                  className="w-full rounded-xl bg-black/40 border border-white/20 px-3 py-2 text-xs text-white"
                >
                  <option value="">Select Fielder</option>
                  {bowlRoster.map((name) => (
                    <option key={name} value={`${match.bowlingTeam}:${name}`}>
                      {name}
                    </option>
                  ))}
                </select>
              )}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowWicketModal(false)}
                  className="flex-1 py-2.5 rounded-xl bg-white/10 text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowWicketModal(false);
                    recordBall({
                      isWicket: true,
                      wType: wicketType,
                      fielderKey: wicketType === 'Caught' ? wicketFielder || null : null
                    });
                  }}
                  className="flex-1 py-2.5 rounded-xl bg-rose-600 text-xs font-black text-white"
                >
                  OUT
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderSummary = () => {
    if (!match) return null;
    const mvpList = Object.values(match.players)
      .map((p) => ({ ...p, pts: computeMvpPoints(p) }))
      .sort((a, b) => b.pts - a.pts);
    const motm = mvpList[0];

    const hasNextTournamentMatch =
      campaign?.mode === 'tournament' && campaign.currentFixtureIndex + 1 < campaign.fixtures.length;

    return (
      <div className="px-4 py-6 space-y-4">
        <div className="rounded-3xl bg-white/10 border border-white/20 p-5 text-center space-y-2">
          <Trophy className="w-10 h-10 text-amber-300 mx-auto" />
          <h2 className="text-xl font-black text-white">{match.resultText || 'Match Complete'}</h2>
          <p className="text-xs text-white/75">
            {match.teamAName} ({match.firstInningsScore ?? 0}) vs {match.teamBName} ({match.score}/{match.wickets})
          </p>
        </div>

        {motm && (
          <div className="rounded-2xl bg-black/40 border border-amber-300/40 p-4 flex items-center justify-between">
            <div>
              <p className="text-[10px] uppercase text-amber-300 font-bold">Man of the Match</p>
              <p className="text-base font-black text-white">{motm.name}</p>
            </div>
            <span className="text-lg font-black text-cyan-300">{motm.pts} pts</span>
          </div>
        )}

        {hasNextTournamentMatch && (
          <button
            type="button"
            onClick={() => {
              const nextIdx = campaign.currentFixtureIndex + 1;
              const nextFixture = campaign.fixtures[nextIdx];
              const tA = campaign.teams[nextFixture.teamAIndex];
              const tB = campaign.teams[nextFixture.teamBIndex];
              setCampaign((prev) => ({ ...prev, currentFixtureIndex: nextIdx }));
              initializeNewMatch({
                tA: tA.name,
                tB: tB.name,
                pA: tA.players,
                pB: tB.players,
                overs: campaign.oversPerInnings,
                isSingleBatter: campaign.singleBatterMode,
                matchNum: nextFixture.matchNum,
                mMode: 'tournament',
                tAId: tA.themeId,
                tBId: tB.themeId,
                teamAIndex: tA.index,
                teamBIndex: tB.index
              });
            }}
            className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#ff007a] to-[#00d4ff] text-slate-950 font-black text-sm"
          >
            NEXT TOURNAMENT MATCH
          </button>
        )}

        <button
          type="button"
          onClick={() => setScreen('home')}
          className="w-full py-3 rounded-2xl bg-white/10 border border-white/20 text-white font-bold text-xs"
        >
          Back to Home
        </button>
      </div>
    );
  };

  return (
    <div style={bgStyle} className="min-h-screen text-white">
      <div className="max-w-md mx-auto min-h-screen relative">
        {activeMilestone && (
          <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 w-[92%] max-w-sm pointer-events-none animate-bounce">
            <div className="rounded-2xl border-2 border-amber-300 bg-gradient-to-r from-[#ff007a] via-[#7c3aed] to-[#00d4ff] px-4 py-3 shadow-2xl text-center">
              <p className="text-lg font-black tracking-wide text-white drop-shadow">{activeMilestone.title}</p>
              <p className="text-xs font-bold text-white/95 mt-0.5">{activeMilestone.subtitle}</p>
            </div>
          </div>
        )}

        {screen === 'home' && renderHome()}
        {screen === 'mode_select' && renderModeSelect()}
        {screen === 'setup' && renderSetup()}
        {screen === 'live' && renderLive()}
        {screen === 'summary' && renderSummary()}

        {showSyncModal && (
          <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
            <div className="w-full max-w-sm rounded-3xl bg-[#0f172a] border border-white/20 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-black text-white flex items-center gap-2">
                  <Wifi className="w-4 h-4 text-cyan-300" /> Multi-Phone Live Sync
                </h3>
                <button type="button" onClick={() => setShowSyncModal(false)} className="p-1.5 rounded-xl bg-white/10">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="rounded-2xl bg-white/5 border border-white/15 p-3 space-y-2">
                <p className="text-xs font-bold text-white/80">Host on this phone</p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCreateSyncRoom}
                    className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-[#ff007a] to-[#c90060] font-black text-xs"
                  >
                    {roomCode && !isViewer ? 'NEW ROOM CODE' : 'CREATE ROOM CODE'}
                  </button>
                  {roomCode && (
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(roomCode);
                        setCopiedCode(true);
                        setTimeout(() => setCopiedCode(false), 1500);
                      }}
                      className="px-3 py-2.5 rounded-xl bg-white/15 text-xs font-black flex items-center gap-1"
                    >
                      {copiedCode ? <Check className="w-4 h-4 text-emerald-300" /> : <Copy className="w-4 h-4" />}
                      {roomCode}
                    </button>
                  )}
                </div>
              </div>

              <div className="rounded-2xl bg-white/5 border border-white/15 p-3 space-y-2">
                <p className="text-xs font-bold text-white/80">Watch on another phone (Viewer)</p>
                <div className="flex gap-2">
                  <input
                    value={joinCodeInput}
                    onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                    placeholder="ENTER 6-CHAR CODE"
                    maxLength={6}
                    className="flex-1 rounded-xl bg-black/40 border border-white/20 px-3 py-2 text-sm font-black tracking-widest text-white"
                  />
                  <button
                    type="button"
                    onClick={handleJoinSyncRoom}
                    className="px-4 py-2 rounded-xl bg-cyan-400 text-slate-950 font-black text-xs"
                  >
                    JOIN
                  </button>
                </div>
              </div>

              {syncNotice && <p className="text-xs text-amber-300 font-semibold">{syncNotice}</p>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
