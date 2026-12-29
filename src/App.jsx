import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Trophy,
  Play,
  Undo2,
  Award,
  Flame,
  ChevronRight,
  Plus,
  Trash2,
  Zap,
  BarChart3,
  ListOrdered,
  Home,
  X,
  UserCheck,
  Sparkles,
  Crown,
  Wifi,
  Copy,
  Check,
  Users
} from 'lucide-react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, signInWithCustomToken, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, doc, setDoc, onSnapshot } from 'firebase/firestore';

// ==========================================
// FIREBASE INITIALIZATION (Real-Time Sync)
// ==========================================
const firebaseConfig = typeof __firebase_config !== 'undefined' ? JSON.parse(__firebase_config) : null;
const app = firebaseConfig ? initializeApp(firebaseConfig) : null;
const auth = app ? getAuth(app) : null;
const db = app ? getFirestore(app) : null;
const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';

// ==========================================
// THEMES: 2023 World Cup Default + 10 IPL Teams
// Each team includes hex stops for smooth top-to-bottom blending
// ==========================================
const DEFAULT_THEME = {
  id: 'wc2023',
  name: 'ICC WC 2023',
  short: 'WC23',
  hexTop: '#0b1942',
  hexMid: '#132a6b',
  hexBot: '#070f26',
  textDark: false,
  accentHex: '#00d4ff',
  goldHex: '#fbbf24',
  bg: 'from-[#070f26] via-[#0d1c47] to-[#08122e]',
  headerBg: 'bg-[#0a1638]/90',
  tickerBg: 'bg-gradient-to-r from-[#0e1f54] via-[#172b6e] to-[#0e1f54]',
  tickerAccent: 'from-[#00d4ff] via-[#ff007a] to-[#fbbf24]',
  primaryBtn: 'bg-gradient-to-r from-[#ff007a] to-[#c90060] hover:from-[#ff268e] hover:to-[#e0006b]',
  accentText: 'text-[#00d4ff]',
  badgeBg: 'bg-[#00d4ff]/20 text-[#00d4ff] border-[#00d4ff]/40',
  border: 'border-[#25408f]/60',
  cardBg: 'bg-[#0f1e4a]/80',
  swatch: 'linear-gradient(135deg, #0d1c47 0%, #ff007a 55%, #00d4ff 100%)'
};

const IPL_TEAMS = [
  {
    id: 'csk',
    name: 'Chennai Super Kings',
    short: 'CSK',
    hexTop: '#d9a406',
    hexMid: '#facc15',
    hexBot: '#9a7002',
    textDark: true,
    accentHex: '#fde047',
    swatch: 'linear-gradient(135deg, #facc15 0%, #f59e0b 65%, #1d4ed8 100%)'
  },
  {
    id: 'dc',
    name: 'Delhi Capitals',
    short: 'DC',
    hexTop: '#0284c7',
    hexMid: '#0057b8',
    hexBot: '#b91c1c',
    textDark: false,
    accentHex: '#38bdf8',
    swatch: 'linear-gradient(135deg, #0284c7 0%, #38bdf8 50%, #dc2626 100%)'
  },
  {
    id: 'gt',
    name: 'Gujarat Titans',
    short: 'GT',
    hexTop: '#0f172a',
    hexMid: '#1e293b',
    hexBot: '#090d16',
    textDark: false,
    accentHex: '#d4af37',
    swatch: 'linear-gradient(135deg, #090d16 0%, #1e293b 55%, #d4af37 100%)'
  },
  {
    id: 'kkr',
    name: 'Kolkata Knight Riders',
    short: 'KKR',
    hexTop: '#4c1d95',
    hexMid: '#3b0764',
    hexBot: '#240a42',
    textDark: false,
    accentHex: '#facc15',
    swatch: 'linear-gradient(135deg, #581c87 0%, #3b0764 55%, #facc15 100%)'
  },
  {
    id: 'mi',
    name: 'Mumbai Indians',
    short: 'MI',
    hexTop: '#004ba0',
    hexMid: '#003b8e',
    hexBot: '#002255',
    textDark: false,
    accentHex: '#38bdf8',
    swatch: 'linear-gradient(135deg, #003b8e 0%, #004ba0 60%, #fbbf24 100%)'
  },
  {
    id: 'rcb',
    name: 'Royal Challengers Bengaluru',
    short: 'RCB',
    hexTop: '#b91c1c',
    hexMid: '#dc2626',
    hexBot: '#5c0c10',
    textDark: false,
    accentHex: '#fbbf24',
    swatch: 'linear-gradient(135deg, #dc2626 0%, #7f1d1d 55%, #111827 100%)'
  },
  {
    id: 'rr',
    name: 'Rajasthan Royals',
    short: 'RR',
    hexTop: '#1e3a8a',
    hexMid: '#be185d',
    hexBot: '#ec4899',
    textDark: false,
    accentHex: '#f472b6',
    swatch: 'linear-gradient(135deg, #1e3a8a 0%, #be185d 55%, #ec4899 100%)'
  },
  {
    id: 'srh',
    name: 'Sunrisers Hyderabad',
    short: 'SRH',
    hexTop: '#ea580c',
    hexMid: '#f97316',
    hexBot: '#9a3412',
    textDark: false,
    accentHex: '#fde047',
    swatch: 'linear-gradient(135deg, #ea580c 0%, #f97316 55%, #18181b 100%)'
  },
  {
    id: 'lsg',
    name: 'Lucknow Super Giants',
    short: 'LSG',
    hexTop: '#ef4444',
    hexMid: '#dc2626',
    hexBot: '#991b1b',
    textDark: false,
    accentHex: '#38bdf8',
    swatch: 'linear-gradient(135deg, #ef4444 0%, #dc2626 50%, #0284c7 100%)'
  },
  {
    id: 'pbks',
    name: 'Punjab Kings',
    short: 'PBKS',
    hexTop: '#991b1b',
    hexMid: '#7f1d1d',
    hexBot: '#450a0a',
    textDark: false,
    accentHex: '#e2e8f0',
    swatch: 'linear-gradient(135deg, #7f1d1d 0%, #b91c1c 60%, #e2e8f0 100%)'
  }
];

// ==========================================
// CONSTANTS & HELPERS
// 2.5 pts for Catch or Four, 3.5 pts for Six or Wicket
// ==========================================
const POINTS = {
  CATCH: 2.5,
  FOUR: 2.5,
  SIX: 3.5,
  WICKET: 3.5
};

const calcPlayerPoints = (stats) => {
  const fours = stats?.fours || 0;
  const sixes = stats?.sixes || 0;
  const wickets = stats?.wickets || 0;
  const catches = stats?.catches || 0;
  return Number((fours * POINTS.FOUR + sixes * POINTS.SIX + wickets * POINTS.WICKET + catches * POINTS.CATCH).toFixed(1));
};

const formatOvers = (legalBalls) => {
  const ov = Math.floor(legalBalls / 6);
  const b = legalBalls % 6;
  return `${ov}.${b}`;
};

const generateRoomCode = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
};

const createEmptyPlayerStats = (name, team) => ({
  name,
  team,
  runs: 0,
  balls: 0,
  fours: 0,
  sixes: 0,
  out: false,
  dismissalText: 'not out',
  oversBalls: 0,
  runsConceded: 0,
  wickets: 0,
  catches: 0
});

const getMVPList = (playersMap) => {
  return Object.values(playersMap || {})
    .map((p) => ({
      ...p,
      points: calcPlayerPoints(p)
    }))
    .sort((a, b) => b.points - a.points || b.runs - a.runs || b.wickets - a.wickets);
};

const mergeCumulativeStats = (baseMap, matchPlayersMap) => {
  const merged = { ...(baseMap || {}) };
  Object.entries(matchPlayersMap || {}).forEach(([key, p]) => {
    if (!merged[key]) {
      merged[key] = { ...p };
    } else {
      merged[key] = {
        ...merged[key],
        runs: merged[key].runs + p.runs,
        balls: merged[key].balls + p.balls,
        fours: merged[key].fours + p.fours,
        sixes: merged[key].sixes + p.sixes,
        oversBalls: merged[key].oversBalls + p.oversBalls,
        runsConceded: merged[key].runsConceded + p.runsConceded,
        wickets: merged[key].wickets + p.wickets,
        catches: merged[key].catches + p.catches
      };
    }
  });
  return merged;
};

// ==========================================
// CONFETTI ANIMATION COMPONENT
// ==========================================
const Confetti = () => {
  const pieces = useMemo(() => {
    const colors = ['#fbbf24', '#00d4ff', '#ff007a', '#22c55e', '#f97316', '#a855f7', '#ffffff'];
    return Array.from({ length: 40 }).map((_, i) => ({
      id: i,
      left: `${Math.random() * 100}%`,
      delay: `${Math.random() * 1.6}s`,
      duration: `${2.2 + Math.random() * 2}s`,
      color: colors[i % colors.length],
      size: 6 + Math.random() * 7,
      rotation: Math.random() * 360
    }));
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden z-50">
      <style>{`
        @keyframes wcConfettiFall {
          0% { transform: translateY(-10vh) rotate(0deg); opacity: 1; }
          100% { transform: translateY(105vh) rotate(720deg); opacity: 0.15; }
        }
      `}</style>
      {pieces.map((p) => (
        <div
          key={p.id}
          style={{
            position: 'absolute',
            top: '-20px',
            left: p.left,
            width: `${p.size}px`,
            height: `${p.size * 0.55}px`,
            backgroundColor: p.color,
            borderRadius: '2px',
            transform: `rotate(${p.rotation}deg)`,
            animation: `wcConfettiFall ${p.duration} linear ${p.delay} infinite`
          }}
        />
      ))}
    </div>
  );
};

// ==========================================
// MAIN APP COMPONENT
// ==========================================
export default function App() {
  // Firebase Auth User
  const [user, setUser] = useState(null);

  // Navigation: 'home' | 'mode_select' | 'setup' | 'live' | 'summary'
  const [screen, setScreen] = useState('home');
  const [activeTab, setActiveTab] = useState('score'); // 'score' | 'scorecard' | 'mvp'

  // Setup State
  const [mode, setMode] = useState('single'); // 'single' | 'series' | 'tournament'
  const [seriesTotalMatches, setSeriesTotalMatches] = useState(3);
  const [tournamentTotalMatches, setTournamentTotalMatches] = useState(4);
  const [teamATheme, setTeamATheme] = useState(IPL_TEAMS[0]); // Default CSK
  const [teamBTheme, setTeamBTheme] = useState(IPL_TEAMS[4]); // Default MI
  const [teamAName, setTeamAName] = useState('Gully Kings');
  const [teamBName, setTeamBName] = useState('Street Strikers');
  const [oversPerInnings, setOversPerInnings] = useState(5);
  const [singleBatterMode, setSingleBatterMode] = useState(false);

  // Separate player input blocks (array of strings)
  const [teamAPlayers, setTeamAPlayers] = useState(['Rohit', 'Virat', 'Hardik', 'Jadeja', 'Bumrah']);
  const [teamBPlayers, setTeamBPlayers] = useState(['Surya', 'Gill', 'Rinku', 'Shami', 'Kuldeep']);
  // Saved player names pool for quick auto-fill across matches
  const [savedPlayers, setSavedPlayers] = useState([
    'Rohit', 'Virat', 'Hardik', 'Jadeja', 'Bumrah',
    'Surya', 'Gill', 'Rinku', 'Shami', 'Kuldeep', 'Dhoni', 'Pant'
  ]);
  const [activeAutofillTarget, setActiveAutofillTarget] = useState(null); // { team: 'A'|'B', idx: number }

  // Campaign (Series / Tournament) State
  const [campaign, setCampaign] = useState(null);

  // Active Match State
  const [match, setMatch] = useState(null);
  const [historyStack, setHistoryStack] = useState([]);

  // Real-Time Cloud Sync State
  const [roomCode, setRoomCode] = useState('');
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [isViewer, setIsViewer] = useState(false);
  const [showSyncModal, setShowSyncModal] = useState(false);
  const [syncMessage, setSyncMessage] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const isRemoteUpdateRef = useRef(false);

  // Wicket Modal State
  const [showWicketModal, setShowWicketModal] = useState(false);
  const [wicketType, setWicketType] = useState('Bowled');
  const [wicketFielder, setWicketFielder] = useState('');

  // ==========================================
  // FIREBASE AUTH (Auth before queries)
  // ==========================================
  useEffect(() => {
    if (!auth) return;
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (err) {
        // Silent fallback
      }
    };
    initAuth();
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
    });
    return () => unsubscribe();
  }, []);

  // ==========================================
  // REAL-TIME FIRESTORE SYNC LISTENER (Viewer Mode)
  // ==========================================
  useEffect(() => {
    if (!user || !db || !roomCode || !isViewer) return;
    const docRef = doc(db, 'artifacts', appId, 'public', 'data', 'matches', roomCode.toUpperCase());
    const unsubscribe = onSnapshot(
      docRef,
      (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.data();
          isRemoteUpdateRef.current = true;
          if (data.matchJson) {
            const parsedMatch = JSON.parse(data.matchJson);
            setMatch(parsedMatch);
            setScreen(parsedMatch.status === 'finished' ? 'summary' : 'live');
          }
          if (data.campaignJson) {
            setCampaign(JSON.parse(data.campaignJson));
          }
          setSyncMessage('Live synced!');
        } else {
          setSyncMessage('Room code not found yet.');
        }
      },
      () => {
        setSyncMessage('Unable to connect to room.');
      }
    );
    return () => unsubscribe();
  }, [user, roomCode, isViewer]);

  // Helper to push state to Firestore when hosting a room
  const pushMatchToCloud = async (codeToUse, matchObj, campaignObj) => {
    if (!user || !db || !codeToUse || isViewer) return;
    try {
      const docRef = doc(db, 'artifacts', appId, 'public', 'data', 'matches', codeToUse.toUpperCase());
      await setDoc(docRef, {
        roomCode: codeToUse.toUpperCase(),
        updatedAt: Date.now(),
        matchJson: JSON.stringify(matchObj || null),
        campaignJson: JSON.stringify(campaignObj || null)
      });
    } catch (err) {
      // Ignore write error if offline
    }
  };

  // Auto-sync on match/campaign changes when hosting
  useEffect(() => {
    if (isRemoteUpdateRef.current) {
      isRemoteUpdateRef.current = false;
      return;
    }
    if (roomCode && !isViewer && match) {
      pushMatchToCloud(roomCode, match, campaign);
    }
  }, [match, campaign, roomCode, isViewer]);

  // ==========================================
  // BLENDED GRADIENT THEME (Batting Top -> Bowling Bottom)
  // Automatically swaps when innings changes!
  // ==========================================
  const blendedBgStyle = useMemo(() => {
    if (mode === 'tournament' || (match && match.mode === 'tournament')) {
      const tA = (match?.teamAThemeId && IPL_TEAMS.find((t) => t.id === match.teamAThemeId)) || teamATheme;
      const tB = (match?.teamBThemeId && IPL_TEAMS.find((t) => t.id === match.teamBThemeId)) || teamBTheme;
      const battingTheme = match?.battingTeam === 'B' ? tB : tA;
      const bowlingTheme = match?.battingTeam === 'B' ? tA : tB;
      return {
        background: `linear-gradient(180deg, ${battingTheme.hexTop} 0%, ${battingTheme.hexMid} 42%, ${bowlingTheme.hexMid} 62%, ${bowlingTheme.hexBot} 100%)`
      };
    }
    return {
      background: `linear-gradient(180deg, ${DEFAULT_THEME.hexTop} 0%, ${DEFAULT_THEME.hexMid} 50%, ${DEFAULT_THEME.hexBot} 100%)`
    };
  }, [mode, match, teamATheme, teamBTheme]);

  // ==========================================
  // SAVE PLAYER NAMES TO POOL
  // ==========================================
  const saveNamesToPool = (names) => {
    setSavedPlayers((prev) => {
      const set = new Set(prev.map((n) => n.trim()).filter(Boolean));
      names.forEach((n) => {
        const clean = n.trim();
        if (clean) set.add(clean);
      });
      return Array.from(set);
    });
  };

  // ==========================================
  // MATCH CREATION & START
  // ==========================================
  const initializeNewMatch = ({
    tA,
    tB,
    pA,
    pB,
    overs,
    isSingleBatter,
    matchNum = 1,
    mMode = mode,
    tAId = teamATheme?.id,
    tBId = teamBTheme?.id
  }) => {
    saveNamesToPool([...pA, ...pB]);
    const playersMap = {};
    pA.forEach((name) => {
      playersMap[`A:${name}`] = createEmptyPlayerStats(name, 'A');
    });
    pB.forEach((name) => {
      playersMap[`B:${name}`] = createEmptyPlayerStats(name, 'B');
    });

    const newMatch = {
      matchNum,
      mode: mMode,
      teamAThemeId: tAId,
      teamBThemeId: tBId,
      teamAName: tA,
      teamBName: tB,
      teamAPlayers: [...pA],
      teamBPlayers: [...pB],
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
      strikerKey: `A:${pA[0]}`,
      nonStrikerKey: isSingleBatter || pA.length < 2 ? null : `A:${pA[1]}`,
      bowlerKey: `B:${pB[0]}`,
      thisOver: [],
      players: playersMap,
      status: 'live',
      winner: null,
      resultText: ''
    };
    setIsViewer(false);
    setMatch(newMatch);
    setHistoryStack([]);
    setActiveTab('score');
    setScreen('live');
  };

  const handleStartFromSetup = () => {
    const cleanA = teamAPlayers.map((x) => x.trim()).filter(Boolean);
    const cleanB = teamBPlayers.map((x) => x.trim()).filter(Boolean);
    if (cleanA.length < 1 || cleanB.length < 1) return;

    const tA = mode === 'tournament' ? teamATheme.name : teamAName.trim() || 'Team A';
    const tB = mode === 'tournament' ? teamBTheme.name : teamBName.trim() || 'Team B';
    const totalM = mode === 'series' ? seriesTotalMatches : mode === 'tournament' ? tournamentTotalMatches : 1;

    setCampaign({
      mode,
      totalMatches: totalM,
      currentMatchNumber: 1,
      teamA: tA,
      teamB: tB,
      teamAPlayers: cleanA,
      teamBPlayers: cleanB,
      oversPerInnings,
      singleBatterMode,
      winsA: 0,
      winsB: 0,
      ties: 0,
      cumulativeStats: {},
      matchHistory: [],
      teamAThemeId: teamATheme.id,
      teamBThemeId: teamBTheme.id
    });

    initializeNewMatch({
      tA,
      tB,
      pA: cleanA,
      pB: cleanB,
      overs: oversPerInnings,
      isSingleBatter: singleBatterMode,
      matchNum: 1,
      mMode: mode,
      tAId: teamATheme.id,
      tBId: teamBTheme.id
    });
  };

  const handleStartNextCampaignMatch = () => {
    if (!campaign) return;
    const nextNum = campaign.currentMatchNumber + 1;
    setCampaign((prev) => ({
      ...prev,
      currentMatchNumber: nextNum
    }));
    initializeNewMatch({
      tA: campaign.teamA,
      tB: campaign.teamB,
      pA: campaign.teamAPlayers,
      pB: campaign.teamBPlayers,
      overs: campaign.oversPerInnings,
      isSingleBatter: campaign.singleBatterMode,
      matchNum: nextNum,
      mMode: campaign.mode,
      tAId: campaign.teamAThemeId,
      tBId: campaign.teamBThemeId
    });
  };

  // ==========================================
  // CORE SCORING ENGINE
  // ==========================================
  const finishMatch = (m, winner, resultText) => {
    const finishedMatch = { ...m, status: 'finished', winner, resultText };
    setMatch(finishedMatch);

    if (campaign) {
      const mvp = getMVPList(finishedMatch.players)[0] || null;
      setCampaign((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          winsA: prev.winsA + (winner === 'A' ? 1 : 0),
          winsB: prev.winsB + (winner === 'B' ? 1 : 0),
          ties: prev.ties + (winner === 'tie' ? 1 : 0),
          cumulativeStats: mergeCumulativeStats(prev.cumulativeStats, finishedMatch.players),
          matchHistory: [
            ...prev.matchHistory,
            {
              matchNum: finishedMatch.matchNum,
              winner,
              winnerName: winner === 'A' ? finishedMatch.teamAName : winner === 'B' ? finishedMatch.teamBName : 'Tie',
              resultText,
              motmName: mvp?.name || '-',
              motmPoints: mvp?.points || 0
            }
          ]
        };
      });
    }
    setScreen('summary');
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
    const isLegal = !isWide && !isNoBall;
    const extraRun = isWide || isNoBall ? 1 : 0;
    const totalBallRuns = runs + extraRun;

    m.score += totalBallRuns;
    if (isLegal) m.legalBalls += 1;

    // Bowler stats
    const bowler = m.players[m.bowlerKey];
    if (bowler) {
      bowler.runsConceded += totalBallRuns;
      if (isLegal) bowler.oversBalls += 1;
      if (isWicket && wType !== 'Run Out') {
        bowler.wickets += 1;
      }
    }

    // Striker stats
    const striker = m.players[m.strikerKey];
    if (striker && !isWide) {
      striker.runs += runs;
      if (isLegal) striker.balls += 1;
      if (runs === 4) striker.fours += 1;
      if (runs === 6) striker.sixes += 1;
    }

    // Timeline badge
    let badge = `${runs}`;
    if (isWicket) badge = 'W';
    else if (isWide) badge = runs > 0 ? `${runs}WD` : 'WD';
    else if (isNoBall) badge = runs > 0 ? `${runs}NB` : 'NB';
    m.thisOver.push(badge);

    // Wicket handling
    if (isWicket) {
      m.wickets += 1;
      if (striker) {
        striker.out = true;
        if (wType === 'Caught' && fielderKey && m.players[fielderKey]) {
          m.players[fielderKey].catches += 1;
          striker.dismissalText = `c ${m.players[fielderKey].name} b ${bowler?.name || ''}`;
        } else if (wType === 'Run Out') {
          if (fielderKey && m.players[fielderKey]) {
            m.players[fielderKey].catches += 1;
          }
          striker.dismissalText = 'run out';
        } else if (wType === 'Stumped') {
          striker.dismissalText = `st b ${bowler?.name || ''}`;
        } else {
          striker.dismissalText = `b ${bowler?.name || ''}`;
        }
      }

      const battingList = m.battingTeam === 'A' ? m.teamAPlayers : m.teamBPlayers;
      const maxWickets = m.singleBatterMode ? battingList.length : Math.max(1, battingList.length - 1);

      if (m.wickets < maxWickets) {
        const nextBatterName = battingList.find((name) => {
          const k = `${m.battingTeam}:${name}`;
          return !m.players[k].out && k !== m.nonStrikerKey;
        });
        if (nextBatterName) {
          m.strikerKey = `${m.battingTeam}:${nextBatterName}`;
        }
      }
    }

    // Rotate strike ONLY if NOT in Single Batter Mode
    if (!m.singleBatterMode && !isWicket && m.nonStrikerKey && runs % 2 === 1) {
      const tmp = m.strikerKey;
      m.strikerKey = m.nonStrikerKey;
      m.nonStrikerKey = tmp;
    }

    // End of over
    const overCompleted = isLegal && m.legalBalls % 6 === 0 && m.legalBalls > 0;
    if (overCompleted) {
      m.thisOver = [];
      if (!m.singleBatterMode && m.nonStrikerKey) {
        const tmp = m.strikerKey;
        m.strikerKey = m.nonStrikerKey;
        m.nonStrikerKey = tmp;
      }
      const bowlingList = m.bowlingTeam === 'A' ? m.teamAPlayers : m.teamBPlayers;
      if (bowlingList.length > 1) {
        const currentIdx = bowlingList.findIndex((n) => `${m.bowlingTeam}:${n}` === m.bowlerKey);
        const nextIdx = (currentIdx + 1) % bowlingList.length;
        m.bowlerKey = `${m.bowlingTeam}:${bowlingList[nextIdx]}`;
      }
    }

    // Innings / Match completion
    const battingList = m.battingTeam === 'A' ? m.teamAPlayers : m.teamBPlayers;
    const maxWickets = m.singleBatterMode ? battingList.length : Math.max(1, battingList.length - 1);
    const allOut = m.wickets >= maxWickets;
    const oversDone = m.legalBalls >= m.oversPerInnings * 6;

    if (m.innings === 1) {
      if (allOut || oversDone) {
        m.status = 'innings_break';
        m.firstInningsScore = m.score;
        m.firstInningsWickets = m.wickets;
        m.firstInningsOvers = formatOvers(m.legalBalls);
        m.target = m.score + 1;
      }
      setMatch(m);
    } else {
      if (m.score >= m.target) {
        const wLeft = Math.max(0, maxWickets - m.wickets);
        const winnerName = m.battingTeam === 'A' ? m.teamAName : m.teamBName;
        finishMatch(m, m.battingTeam, `${winnerName} won by ${wLeft} wicket${wLeft === 1 ? '' : 's'}`);
      } else if (allOut || oversDone) {
        if (m.score === m.firstInningsScore) {
          finishMatch(m, 'tie', 'Match Tied!');
        } else {
          const runDiff = m.firstInningsScore - m.score;
          const winnerTeam = m.bowlingTeam;
          const winnerName = winnerTeam === 'A' ? m.teamAName : m.teamBName;
          finishMatch(m, winnerTeam, `${winnerName} won by ${runDiff} run${runDiff === 1 ? '' : 's'}`);
        }
      } else {
        setMatch(m);
      }
    }
  };

  const startSecondInnings = () => {
    if (!match || isViewer) return;
    const m = JSON.parse(JSON.stringify(match));
    m.innings = 2;
    m.battingTeam = 'B';
    m.bowlingTeam = 'A';
    m.score = 0;
    m.wickets = 0;
    m.legalBalls = 0;
    m.thisOver = [];
    m.strikerKey = `B:${m.teamBPlayers[0]}`;
    m.nonStrikerKey = m.singleBatterMode || m.teamBPlayers.length < 2 ? null : `B:${m.teamBPlayers[1]}`;
    m.bowlerKey = `A:${m.teamAPlayers[0]}`;
    m.status = 'live';
    setMatch(m);
    setHistoryStack([]);
  };

  const handleUndo = () => {
    if (historyStack.length === 0 || isViewer) return;
    const prev = historyStack[historyStack.length - 1];
    setMatch(prev);
    setHistoryStack((s) => s.slice(0, -1));
  };

  const handleConfirmWicket = () => {
    recordBall({
      runs: 0,
      isWicket: true,
      wType: wicketType,
      fielderKey: wicketFielder || null
    });
    setShowWicketModal(false);
    setWicketType('Bowled');
    setWicketFielder('');
  };

  const handleCreateRoom = () => {
    const newCode = roomCode || generateRoomCode();
    setRoomCode(newCode);
    setIsViewer(false);
    setSyncMessage('Sharing live! Share this code with other phones.');
    if (match) {
      pushMatchToCloud(newCode, match, campaign);
    }
  };

  const handleJoinRoom = () => {
    const cleaned = joinCodeInput.trim().toUpperCase();
    if (cleaned.length < 4) return;
    setRoomCode(cleaned);
    setIsViewer(true);
    setSyncMessage('Connecting to live match...');
    setShowSyncModal(false);
  };

  const handleCopyCode = () => {
    if (!roomCode) return;

    const showCopiedFeedback = () => {
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    };

    const fallbackCopy = () => {
      try {
        const textArea = document.createElement('textarea');
        textArea.value = roomCode;
        textArea.style.position = 'fixed';
        textArea.style.left = '-9999px';
        textArea.style.top = '-9999px';
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
        showCopiedFeedback();
      } catch (e) {
        setSyncMessage(`Code: ${roomCode} (long-press to copy)`);
      }
    };

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(roomCode)
        .then(showCopiedFeedback)
        .catch(fallbackCopy);
    } else {
      fallbackCopy();
    }
  };

  // Derived stats
  const runRate = match && match.legalBalls > 0 ? ((match.score / match.legalBalls) * 6).toFixed(2) : '0.00';
  const ballsRemaining = match ? Math.max(0, match.oversPerInnings * 6 - match.legalBalls) : 0;
  const runsNeeded = match && match.target ? Math.max(0, match.target - match.score) : 0;
  const mvpList = useMemo(() => (match ? getMVPList(match.players) : []), [match]);
  const cumulativeMvpList = useMemo(
    () => (campaign ? getMVPList(campaign.cumulativeStats) : []),
    [campaign]
  );

  // ==========================================
  // RENDER: SEPARATE PLAYER INPUT BLOCKS
  // ==========================================
  const renderPlayerBlocks = (teamCode, playersList, setPlayersList, label) => (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <p className="text-[11px] font-black uppercase tracking-wider text-white/85 flex items-center gap-1.5">
          <Users className="w-3.5 h-3.5 text-cyan-300" />
          {label} ({playersList.length})
        </p>
        <button
          type="button"
          onClick={() => setPlayersList((arr) => [...arr, ''])}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-[11px] font-bold text-white transition"
        >
          <Plus className="w-3.5 h-3.5" /> Add Player
        </button>
      </div>

      <div className="space-y-2">
        {playersList.map((playerName, idx) => (
          <div key={idx} className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-black/35 border border-white/15 flex items-center justify-center text-[10px] font-black text-white/75 shrink-0">
                {idx + 1}
              </span>
              <input
                type="text"
                value={playerName}
                onFocus={() => setActiveAutofillTarget({ team: teamCode, idx })}
                onChange={(e) => {
                  const val = e.target.value;
                  setPlayersList((arr) => arr.map((item, i) => (i === idx ? val : item)));
                }}
                placeholder={`Player ${idx + 1} name`}
                className="flex-1 rounded-xl bg-black/30 border border-white/20 px-3 py-2 text-sm text-white font-bold placeholder:text-white/35 focus:outline-none focus:border-cyan-400"
              />
              {playersList.length > 1 && (
                <button
                  type="button"
                  onClick={() => setPlayersList((arr) => arr.filter((_, i) => i !== idx))}
                  className="p-2 rounded-xl bg-red-500/20 hover:bg-red-500/35 text-red-200 transition shrink-0"
                  title="Remove player"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Quick Auto-fill chips from saved players */}
            {activeAutofillTarget?.team === teamCode && activeAutofillTarget?.idx === idx && (
              <div className="pl-8 flex flex-wrap gap-1 pt-0.5">
                {savedPlayers
                  .filter((sp) => !playersList.includes(sp) && sp.toLowerCase().includes(playerName.toLowerCase()))
                  .slice(0, 6)
                  .map((sp) => (
                    <button
                      key={sp}
                      type="button"
                      onClick={() => {
                        setPlayersList((arr) => arr.map((item, i) => (i === idx ? sp : item)));
                        setActiveAutofillTarget(null);
                      }}
                      className="px-2 py-0.5 rounded-full bg-cyan-400/20 border border-cyan-400/40 text-[10px] font-bold text-cyan-200 hover:bg-cyan-400/35"
                    >
                      + {sp}
                    </button>
                  ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );

  // ==========================================
  // SCREENS
  // ==========================================
  const renderHome = () => (
    <div className="flex flex-col min-h-[88vh] justify-between px-4 py-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#ff007a] to-[#00d4ff] flex items-center justify-center shadow-lg">
            <Trophy className="w-5 h-5 text-white" />
          </div>
          <div>
            <p className="text-[10px] tracking-[0.22em] uppercase text-white/70 font-bold">2023 WC Edition</p>
            <h1 className="text-lg font-black tracking-tight text-white">GULLY CRICKET</h1>
          </div>
        </div>
        <button
          onClick={() => setShowSyncModal(true)}
          className="inline-flex items-center gap-1.5 text-[10px] font-black px-3 py-1.5 rounded-full bg-white/15 hover:bg-white/25 border border-white/25 text-white transition"
        >
          <Wifi className="w-3.5 h-3.5 text-emerald-400" />
          {roomCode ? roomCode : 'SYNC'}
        </button>
      </div>

      <div className="my-auto py-6">
        <div className="relative overflow-hidden rounded-3xl border border-white/20 bg-black/30 p-6 shadow-2xl backdrop-blur-md">
          <div className="h-1.5 w-full bg-gradient-to-r from-[#00d4ff] via-[#ff007a] to-[#fbbf24] absolute top-0 left-0" />
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-[11px] font-bold text-amber-300 mb-4">
            <Sparkles className="w-3.5 h-3.5" />
            Blended Team Themes &amp; Live Sync
          </div>
          <h2 className="text-3xl font-black text-white leading-tight tracking-tight">
            Score Every Ball.<br />
            <span className="text-[#00d4ff]">Sync Every Phone.</span>
          </h2>
          <p className="text-sm text-white/75 mt-3 leading-relaxed">
            Pick two IPL teams for a neatly blended live scorecard, play true Single Batter mode, save players effortlessly, and share live scores with a room code.
          </p>

          <div className="grid grid-cols-2 gap-2.5 mt-5">
            <div className="rounded-xl bg-white/10 border border-white/15 p-2.5 flex items-center justify-between">
              <span className="text-xs text-white/80">Four (4)</span>
              <span className="text-xs font-black text-cyan-300">+2.5 pts</span>
            </div>
            <div className="rounded-xl bg-white/10 border border-white/15 p-2.5 flex items-center justify-between">
              <span className="text-xs text-white/80">Catch</span>
              <span className="text-xs font-black text-cyan-300">+2.5 pts</span>
            </div>
            <div className="rounded-xl bg-white/10 border border-white/15 p-2.5 flex items-center justify-between">
              <span className="text-xs text-white/80">Six (6)</span>
              <span className="text-xs font-black text-amber-300">+3.5 pts</span>
            </div>
            <div className="rounded-xl bg-white/10 border border-white/15 p-2.5 flex items-center justify-between">
              <span className="text-xs text-white/80">Wicket</span>
              <span className="text-xs font-black text-pink-300">+3.5 pts</span>
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-2.5">
        <button
          onClick={() => setScreen('mode_select')}
          className="w-full py-4 rounded-2xl bg-gradient-to-r from-[#ff007a] to-[#c90060] hover:from-[#ff268e] hover:to-[#e0006b] text-white font-black text-base shadow-xl flex items-center justify-center gap-2 transition active:scale-[0.98]"
        >
          <Play className="w-5 h-5 fill-current" />
          NEW MATCH
        </button>

        <button
          onClick={() => setShowSyncModal(true)}
          className="w-full py-3 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/20 text-white font-bold text-sm flex items-center justify-center gap-2 transition"
        >
          <Wifi className="w-4 h-4 text-emerald-400" />
          Sync / Join Match on Another Phone
        </button>

        {match && (
          <button
            onClick={() => setScreen(match.status === 'finished' ? 'summary' : 'live')}
            className="w-full py-3 rounded-2xl bg-black/30 border border-white/15 text-white font-bold text-xs flex items-center justify-between px-4"
          >
            <span className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              Resume: {match.teamAName} vs {match.teamBName} ({match.score}/{match.wickets})
            </span>
            <ChevronRight className="w-4 h-4 text-white/60" />
          </button>
        )}
      </div>
    </div>
  );

  const renderModeSelect = () => (
    <div className="px-4 py-5 space-y-4">
      <div className="flex items-center justify-between">
        <button onClick={() => setScreen('home')} className="p-2 rounded-xl bg-white/10 text-white">
          <Home className="w-4 h-4" />
        </button>
        <h2 className="text-lg font-black text-white tracking-wide">SELECT MATCH MODE</h2>
        <div className="w-8" />
      </div>

      <div className="space-y-3 pt-2">
        <button
          onClick={() => {
            setMode('single');
            setScreen('setup');
          }}
          className="w-full text-left rounded-2xl border border-white/20 bg-black/30 p-4 hover:border-cyan-400 transition active:scale-[0.98]"
        >
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-cyan-500/20 text-cyan-300 flex items-center justify-center">
                <Zap className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-black text-white">Single Match</h3>
                <p className="text-xs text-white/70 mt-0.5">Quick one-off match with Man of the Match</p>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-white/40 mt-2" />
          </div>
        </button>

        <button
          onClick={() => {
            setMode('series');
            setScreen('setup');
          }}
          className="w-full text-left rounded-2xl border border-white/20 bg-black/30 p-4 hover:border-amber-400 transition active:scale-[0.98]"
        >
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-amber-500/20 text-amber-300 flex items-center justify-center">
                <ListOrdered className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-black text-white">Series Match</h3>
                <p className="text-xs text-white/70 mt-0.5">
                  Choose match count, track wins &amp; Man of the Series
                </p>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-white/40 mt-2" />
          </div>
        </button>

        <button
          onClick={() => {
            setMode('tournament');
            setScreen('setup');
          }}
          className="w-full text-left rounded-2xl border border-white/20 bg-black/30 p-4 hover:border-pink-400 transition active:scale-[0.98]"
        >
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-pink-500/20 text-pink-300 flex items-center justify-center">
                <Trophy className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-black text-white">Tournament Mode</h3>
                <p className="text-xs text-white/70 mt-0.5">
                  Pick TWO IPL teams for a neatly blended live theme
                </p>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-white/40 mt-2" />
          </div>
        </button>
      </div>
    </div>
  );

  const renderSetup = () => (
    <div className="px-4 py-4 pb-24 space-y-4">
      <div className="flex items-center justify-between">
        <button onClick={() => setScreen('mode_select')} className="p-2 rounded-xl bg-white/10 text-white">
          <ChevronRight className="w-4 h-4 rotate-180" />
        </button>
        <h2 className="text-base font-black uppercase tracking-wider text-white">
          {mode === 'single' ? 'Single Match Setup' : mode === 'series' ? 'Series Setup' : 'Tournament Setup'}
        </h2>
        <div className="w-8" />
      </div>

      {/* Tournament Mode: TWO-TEAM SELECTION */}
      {mode === 'tournament' && (
        <div className="rounded-2xl border border-white/20 bg-black/35 backdrop-blur-md p-3.5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black uppercase tracking-wider text-white">
              Two-Team Blended Theme
            </span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/15 text-amber-300">
              {teamATheme.short} (Top) vs {teamBTheme.short} (Bot)
            </span>
          </div>

          {/* Batting Team (Top Color) */}
          <div>
            <p className="text-[10px] font-black uppercase text-white/75 mb-1.5">
              1. Batting 1st (Top Color) — <span className="text-amber-300">{teamATheme.name}</span>
            </p>
            <div className="grid grid-cols-5 gap-1.5">
              {IPL_TEAMS.map((t) => {
                const active = teamATheme.id === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTeamATheme(t)}
                    className={`p-1.5 rounded-xl border text-center transition ${
                      active ? 'border-white bg-white/20 scale-105 shadow-lg' : 'border-white/10 bg-black/30 opacity-80 hover:opacity-100'
                    }`}
                  >
                    <span
                      className="block w-full h-5 rounded-md border border-white/20 mb-1"
                      style={{ background: t.swatch }}
                    />
                    <span className="block text-[9px] font-black text-white">{t.short}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Bowling Team (Bottom Color) */}
          <div>
            <p className="text-[10px] font-black uppercase text-white/75 mb-1.5">
              2. Bowling 1st (Bottom Color) — <span className="text-cyan-300">{teamBTheme.name}</span>
            </p>
            <div className="grid grid-cols-5 gap-1.5">
              {IPL_TEAMS.map((t) => {
                const active = teamBTheme.id === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTeamBTheme(t)}
                    className={`p-1.5 rounded-xl border text-center transition ${
                      active ? 'border-white bg-white/20 scale-105 shadow-lg' : 'border-white/10 bg-black/30 opacity-80 hover:opacity-100'
                    }`}
                  >
                    <span
                      className="block w-full h-5 rounded-md border border-white/20 mb-1"
                      style={{ background: t.swatch }}
                    />
                    <span className="block text-[9px] font-black text-white">{t.short}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Match Count for Series / Tournament */}
      {mode === 'series' && (
        <div className="rounded-2xl border border-white/20 bg-black/35 p-3.5">
          <label className="block text-xs font-black uppercase tracking-wider text-white/85 mb-2">
            Total Matches in Series
          </label>
          <div className="flex gap-2">
            {[2, 3, 5, 7].map((cnt) => (
              <button
                key={cnt}
                onClick={() => setSeriesTotalMatches(cnt)}
                className={`flex-1 py-2.5 rounded-xl font-black text-sm border transition ${
                  seriesTotalMatches === cnt
                    ? 'bg-amber-400 text-slate-950 border-amber-300'
                    : 'bg-white/10 text-white border-white/15'
                }`}
              >
                {cnt}
              </button>
            ))}
          </div>
        </div>
      )}

      {mode === 'tournament' && (
        <div className="rounded-2xl border border-white/20 bg-black/35 p-3.5">
          <label className="block text-xs font-black uppercase tracking-wider text-white/85 mb-2">
            Tournament Matches
          </label>
          <div className="flex gap-2">
            {[3, 4, 5, 6].map((cnt) => (
              <button
                key={cnt}
                onClick={() => setTournamentTotalMatches(cnt)}
                className={`flex-1 py-2.5 rounded-xl font-black text-sm border transition ${
                  tournamentTotalMatches === cnt
                    ? 'bg-white text-slate-950 border-white'
                    : 'bg-white/10 text-white border-white/15'
                }`}
              >
                {cnt}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Team Names (for non-tournament), Overs & Single Batter Toggle */}
      <div className="rounded-2xl border border-white/20 bg-black/35 backdrop-blur-md p-3.5 space-y-3">
        {mode !== 'tournament' && (
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-[10px] font-bold uppercase text-white/70">Team A (Batting 1st)</label>
              <input
                value={teamAName}
                onChange={(e) => setTeamAName(e.target.value)}
                className="mt-1 w-full rounded-xl bg-black/30 border border-white/20 px-3 py-2 text-sm text-white font-bold focus:outline-none focus:border-cyan-400"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase text-white/70">Team B (Bowling 1st)</label>
              <input
                value={teamBName}
                onChange={(e) => setTeamBName(e.target.value)}
                className="mt-1 w-full rounded-xl bg-black/30 border border-white/20 px-3 py-2 text-sm text-white font-bold focus:outline-none focus:border-cyan-400"
              />
            </div>
          </div>
        )}

        <div>
          <label className="text-[10px] font-bold uppercase text-white/70">Overs Per Innings</label>
          <div className="flex gap-1.5 mt-1.5">
            {[2, 4, 5, 6, 8, 10].map((ov) => (
              <button
                key={ov}
                onClick={() => setOversPerInnings(ov)}
                className={`flex-1 py-2 rounded-xl text-xs font-black border ${
                  oversPerInnings === ov
                    ? 'bg-cyan-400 text-slate-950 border-cyan-300'
                    : 'bg-white/10 text-white border-white/15'
                }`}
              >
                {ov}
              </button>
            ))}
          </div>
        </div>

        {/* True Single Batter Mode Toggle */}
        <button
          type="button"
          onClick={() => setSingleBatterMode((v) => !v)}
          className="w-full flex items-center justify-between rounded-xl bg-black/30 border border-white/15 px-3 py-2.5"
        >
          <div className="text-left">
            <p className="text-xs font-black text-white flex items-center gap-1.5">
              <UserCheck className="w-4 h-4 text-amber-300" />
              Single Batter Mode
            </p>
            <p className="text-[10px] text-white/65">No non-striker end • Only striker bats • No rotation</p>
          </div>
          <div
            className={`w-11 h-6 rounded-full p-0.5 transition shrink-0 ${
              singleBatterMode ? 'bg-emerald-500' : 'bg-white/20'
            }`}
          >
            <div
              className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
                singleBatterMode ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </div>
        </button>
      </div>

      {/* Separate Player Input Blocks */}
      <div className="rounded-2xl border border-white/20 bg-black/35 backdrop-blur-md p-3.5 space-y-5">
        {renderPlayerBlocks(
          'A',
          teamAPlayers,
          setTeamAPlayers,
          mode === 'tournament' ? teamATheme.name : teamAName || 'Team A'
        )}
        <div className="border-t border-white/15" />
        {renderPlayerBlocks(
          'B',
          teamBPlayers,
          setTeamBPlayers,
          mode === 'tournament' ? teamBTheme.name : teamBName || 'Team B'
        )}
      </div>

      <button
        onClick={handleStartFromSetup}
        className="w-full py-4 rounded-2xl bg-gradient-to-r from-[#ff007a] to-[#c90060] hover:from-[#ff268e] hover:to-[#e0006b] text-white font-black text-base shadow-xl flex items-center justify-center gap-2"
      >
        <Play className="w-5 h-5 fill-current" />
        START MATCH
      </button>
    </div>
  );

  const renderLive = () => {
    if (!match) return null;
    const battingTeamName = match.battingTeam === 'A' ? match.teamAName : match.teamBName;
    const bowlingTeamName = match.bowlingTeam === 'A' ? match.teamAName : match.teamBName;
    const striker = match.players[match.strikerKey];
    const nonStriker = match.nonStrikerKey ? match.players[match.nonStrikerKey] : null;
    const bowler = match.players[match.bowlerKey];
    const bowlingPlayers = match.bowlingTeam === 'A' ? match.teamAPlayers : match.teamBPlayers;

    return (
      <div className="flex flex-col min-h-screen pb-28">
        {/* Top Broadcast Header */}
        <div className="sticky top-0 z-30 bg-black/35 backdrop-blur-md border-b border-white/15 px-3 py-2.5 flex items-center justify-between">
          <button onClick={() => setScreen('home')} className="p-2 rounded-xl bg-white/10 text-white">
            <Home className="w-4 h-4" />
          </button>
          <div className="text-center">
            <div className="flex items-center justify-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
              <span className="text-[11px] font-black uppercase tracking-widest text-white">
                {isViewer ? 'LIVE VIEWER' : `INN ${match.innings} • ${battingTeamName}`}
              </span>
            </div>
            <p className="text-[10px] text-white/75 font-semibold">
              {match.teamAName} vs {match.teamBName}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setShowSyncModal(true)}
              className="p-2 rounded-xl bg-white/10 text-emerald-300"
              title="Sync Match"
            >
              <Wifi className="w-4 h-4" />
            </button>
            {!isViewer && (
              <button
                onClick={handleUndo}
                disabled={historyStack.length === 0}
                className="p-2 rounded-xl bg-white/10 text-white disabled:opacity-30"
                title="Undo"
              >
                <Undo2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="px-3 pt-3">
          <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-black/35 border border-white/15">
            {[
              { id: 'score', label: 'SCORE', icon: Flame },
              { id: 'scorecard', label: 'CARD', icon: BarChart3 },
              { id: 'mvp', label: 'MVP PTS', icon: Award }
            ].map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  onClick={() => setActiveTab(t.id)}
                  className={`py-2 rounded-xl text-[11px] font-black flex items-center justify-center gap-1.5 transition ${
                    activeTab === t.id ? 'bg-white text-slate-950 shadow' : 'text-white/75 hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Innings Break Banner */}
        {match.status === 'innings_break' && (
          <div className="mx-3 mt-4 rounded-3xl border border-amber-400/50 bg-black/55 backdrop-blur-md p-5 text-center shadow-xl">
            <p className="text-xs font-black uppercase tracking-widest text-amber-300">1st Innings Complete</p>
            <p className="text-4xl font-black text-white mt-1 tabular-nums">
              {match.firstInningsScore}/{match.firstInningsWickets}
            </p>
            <p className="text-xs text-white/75 mt-1">
              {match.teamAName} • {match.firstInningsOvers} overs
            </p>
            <div className="mt-3 inline-block px-4 py-1.5 rounded-full bg-amber-400/20 border border-amber-400/40 text-amber-200 text-xs font-black">
              Target for {match.teamBName}: {match.target}
            </div>
            {!isViewer && (
              <button
                onClick={startSecondInnings}
                className="mt-4 w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#ff007a] to-[#c90060] text-white font-black text-sm"
              >
                START 2ND INNINGS (SWAP COLORS)
              </button>
            )}
          </div>
        )}

        {/* TAB 1: LIVE SCORING */}
        {activeTab === 'score' && match.status === 'live' && (
          <div className="px-3 pt-3 space-y-3">
            {/* TRUE SINGLE BATTER MODE vs STANDARD 2-BATTER */}
            {match.singleBatterMode ? (
              <div className="rounded-2xl border border-white/25 bg-black/40 backdrop-blur-md p-4 flex items-center justify-between shadow-lg">
                <div>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-400/20 border border-amber-400/40 text-[9px] font-black uppercase text-amber-300">
                    Single Batter • On Strike *
                  </span>
                  <p className="text-lg font-black text-white mt-1">{striker?.name || '-'}</p>
                  <p className="text-[11px] text-cyan-300 font-bold mt-0.5">
                    4s: {striker?.fours || 0} • 6s: {striker?.sixes || 0}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-4xl font-black tabular-nums text-white leading-none">
                    {striker?.runs || 0}
                  </p>
                  <p className="text-xs text-white/70 font-bold mt-1">({striker?.balls || 0} balls)</p>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-2xl border border-white/20 bg-black/40 backdrop-blur-md p-3">
                  <p className="text-[9px] font-black uppercase tracking-wider text-amber-300">On Strike *</p>
                  <p className="text-sm font-black text-white truncate mt-0.5">{striker?.name || '-'}</p>
                  <p className="text-xl font-black tabular-nums text-white mt-0.5">
                    {striker?.runs || 0}
                    <span className="text-xs font-semibold text-white/60 ml-1">({striker?.balls || 0})</span>
                  </p>
                  <p className="text-[10px] text-cyan-300 font-bold mt-0.5">
                    4s: {striker?.fours || 0} • 6s: {striker?.sixes || 0}
                  </p>
                </div>
                <div className="rounded-2xl border border-white/20 bg-black/35 backdrop-blur-md p-3">
                  <p className="text-[9px] font-black uppercase tracking-wider text-white/60">Non-Striker</p>
                  <p className="text-sm font-black text-white truncate mt-0.5">{nonStriker?.name || '-'}</p>
                  <p className="text-xl font-black tabular-nums text-white mt-0.5">
                    {nonStriker?.runs || 0}
                    <span className="text-xs font-semibold text-white/60 ml-1">({nonStriker?.balls || 0})</span>
                  </p>
                  <p className="text-[10px] text-white/65 font-bold mt-0.5">
                    4s: {nonStriker?.fours || 0} • 6s: {nonStriker?.sixes || 0}
                  </p>
                </div>
              </div>
            )}

            {/* Bowler Strip */}
            <div className="rounded-2xl border border-white/20 bg-black/35 backdrop-blur-md px-3.5 py-2.5 flex items-center justify-between">
              <div>
                <p className="text-[9px] font-black uppercase tracking-wider text-white/60">Bowling ({bowlingTeamName})</p>
                <p className="text-sm font-black text-white">{bowler?.name || '-'}</p>
              </div>
              <p className="text-base font-black tabular-nums text-white">
                {bowler?.wickets || 0}-{bowler?.runsConceded || 0}
                <span className="text-xs text-white/70 ml-1.5">({formatOvers(bowler?.oversBalls || 0)})</span>
              </p>
            </div>

            {/* This Over Timeline */}
            <div className="rounded-2xl bg-black/35 border border-white/15 px-3 py-2.5">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[10px] font-black uppercase tracking-wider text-white/70">This Over</span>
                <span className="text-[10px] font-bold text-white/70">CRR: {runRate}</span>
              </div>
              <div className="flex items-center gap-1.5 flex-wrap min-h-[28px]">
                {match.thisOver.length === 0 ? (
                  <span className="text-[11px] text-white/45 italic">Waiting for next ball...</span>
                ) : (
                  match.thisOver.map((b, i) => {
                    let cls = 'bg-white/20 text-white';
                    if (b === '4') cls = 'bg-cyan-400 text-slate-950 font-black';
                    if (b === '6') cls = 'bg-amber-400 text-slate-950 font-black';
                    if (b === 'W') cls = 'bg-red-500 text-white font-black';
                    if (b.includes('WD') || b.includes('NB')) cls = 'bg-purple-500 text-white';
                    return (
                      <span
                        key={i}
                        className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] tabular-nums shadow ${cls}`}
                      >
                        {b}
                      </span>
                    );
                  })
                )}
              </div>
            </div>

            {/* Scoring Keypad (Hidden for Live Viewers) */}
            {!isViewer ? (
              <div className="grid grid-cols-3 gap-2 pt-1">
                {[0, 1, 2, 3].map((r) => (
                  <button
                    key={r}
                    onClick={() => recordBall({ runs: r })}
                    className="py-4 rounded-2xl bg-black/40 hover:bg-black/55 border border-white/20 text-white font-black text-2xl tabular-nums active:scale-95 transition shadow"
                  >
                    {r}
                  </button>
                ))}
                <button
                  onClick={() => recordBall({ runs: 4 })}
                  className="py-4 rounded-2xl bg-gradient-to-br from-cyan-400 to-blue-600 text-slate-950 font-black text-2xl active:scale-95 transition shadow-lg"
                >
                  4
                  <span className="block text-[9px] font-black">+2.5 PTS</span>
                </button>
                <button
                  onClick={() => recordBall({ runs: 6 })}
                  className="py-4 rounded-2xl bg-gradient-to-br from-amber-300 to-orange-500 text-slate-950 font-black text-2xl active:scale-95 transition shadow-lg"
                >
                  6
                  <span className="block text-[9px] font-black">+3.5 PTS</span>
                </button>
                <button
                  onClick={() => recordBall({ runs: 0, isWide: true })}
                  className="py-3.5 rounded-2xl bg-purple-600/90 hover:bg-purple-500 text-white font-black text-sm active:scale-95 transition shadow"
                >
                  WD
                </button>
                <button
                  onClick={() => recordBall({ runs: 0, isNoBall: true })}
                  className="py-3.5 rounded-2xl bg-indigo-600/90 hover:bg-indigo-500 text-white font-black text-sm active:scale-95 transition shadow"
                >
                  NB
                </button>
                <button
                  onClick={() => {
                    setWicketFielder('');
                    setShowWicketModal(true);
                  }}
                  className="py-3.5 rounded-2xl bg-gradient-to-br from-red-500 to-rose-700 text-white font-black text-sm active:scale-95 transition shadow-lg"
                >
                  WICKET
                  <span className="block text-[9px] opacity-90">+3.5 PTS</span>
                </button>
              </div>
            ) : (
              <div className="rounded-2xl bg-black/40 border border-emerald-400/40 p-4 text-center">
                <p className="text-xs font-black text-emerald-300 uppercase tracking-wider">
                  Live Viewer Mode Active
                </p>
                <p className="text-[11px] text-white/70 mt-1">
                  Scores update automatically in real time from room <strong>{roomCode}</strong>.
                </p>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: SCORECARD */}
        {activeTab === 'scorecard' && (
          <div className="px-3 pt-3 space-y-3">
            {['A', 'B'].map((teamCode) => {
              const tName = teamCode === 'A' ? match.teamAName : match.teamBName;
              const list = Object.values(match.players).filter((p) => p.team === teamCode);
              return (
                <div key={teamCode} className="rounded-2xl border border-white/20 bg-black/40 backdrop-blur-md overflow-hidden">
                  <div className="px-3 py-2 bg-white/10 text-xs font-black uppercase text-white flex justify-between">
                    <span>{tName}</span>
                    <span className="text-white/65">R (B) • 4/6 • W • C</span>
                  </div>
                  <div className="divide-y divide-white/10">
                    {list.map((p) => (
                      <div key={p.name} className="px-3 py-2 flex items-center justify-between text-xs">
                        <div className="min-w-0 pr-2">
                          <p className="font-bold text-white truncate">{p.name}</p>
                          <p className="text-[10px] text-white/55 truncate">{p.out ? p.dismissalText : 'not out'}</p>
                        </div>
                        <div className="flex items-center gap-3 tabular-nums shrink-0">
                          <span className="font-black text-white">
                            {p.runs}<span className="text-white/50 font-normal">({p.balls})</span>
                          </span>
                          <span className="text-[11px] text-cyan-300 font-bold">{p.fours}/{p.sixes}</span>
                          <span className="text-[11px] text-pink-300 font-bold">{p.wickets}W</span>
                          <span className="text-[11px] text-amber-300 font-bold">{p.catches}C</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* TAB 3: MVP POINTS */}
        {activeTab === 'mvp' && (
          <div className="px-3 pt-3 space-y-2.5">
            <div className="rounded-2xl border border-white/20 bg-black/40 p-3">
              <p className="text-xs font-black uppercase tracking-wider text-amber-300 mb-0.5">Live MVP Leaderboard</p>
              <p className="text-[10px] text-white/70">4s × 2.5 • 6s × 3.5 • Wickets × 3.5 • Catches × 2.5</p>
            </div>
            {mvpList.map((p, i) => (
              <div
                key={`${p.team}:${p.name}`}
                className={`rounded-2xl border ${i === 0 ? 'border-amber-400/70 bg-amber-500/20' : 'border-white/15 bg-black/35'} px-3.5 py-2.5 flex items-center justify-between`}
              >
                <div className="flex items-center gap-2.5">
                  <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-black ${i === 0 ? 'bg-amber-400 text-slate-950' : 'bg-white/15 text-white'}`}>
                    {i + 1}
                  </span>
                  <div>
                    <p className="text-sm font-black text-white">{p.name}</p>
                    <p className="text-[10px] text-white/70">
                      4s:{p.fours} • 6s:{p.sixes} • W:{p.wickets} • C:{p.catches}
                    </p>
                  </div>
                </div>
                <span className="text-base font-black tabular-nums text-amber-300">{p.points} pts</span>
              </div>
            ))}
          </div>
        )}

        {/* 2023 WC Broadcast Ticker */}
        <div className="fixed bottom-0 left-0 right-0 z-40 max-w-md mx-auto">
          <div className="h-1 w-full bg-gradient-to-r from-[#00d4ff] via-[#ff007a] to-[#fbbf24]" />
          <div className="bg-black/80 backdrop-blur-md px-3.5 py-2.5 shadow-2xl border-t border-white/15">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="px-2 py-0.5 rounded bg-white text-slate-950 font-black text-[10px] uppercase">
                  {battingTeamName.slice(0, 4)}
                </div>
                <div className="text-2xl font-black tabular-nums leading-none text-white">
                  {match.score}-{match.wickets}
                </div>
                <div className="text-xs font-bold tabular-nums text-white/80">
                  {formatOvers(match.legalBalls)} / {match.oversPerInnings}
                </div>
              </div>
              <div className="text-right text-[10px] font-black uppercase text-white">
                {match.innings === 2 && match.target ? (
                  <span>Need {runsNeeded} in {ballsRemaining}b</span>
                ) : (
                  <span>RR {runRate}</span>
                )}
                <div className="text-[9px] font-bold opacity-75">vs {bowlingTeamName}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Wicket Modal */}
        {showWicketModal && (
          <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end justify-center p-3">
            <div className="w-full max-w-md rounded-3xl bg-[#0f172a] border border-white/20 p-4 space-y-3 shadow-2xl">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-black text-white">WICKET! Select Dismissal</h3>
                <button onClick={() => setShowWicketModal(false)} className="p-1.5 rounded-xl bg-white/10 text-white">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {['Bowled', 'Caught', 'Run Out', 'Stumped'].map((wt) => (
                  <button
                    key={wt}
                    onClick={() => setWicketType(wt)}
                    className={`py-2.5 rounded-xl text-xs font-black border ${
                      wicketType === wt ? 'bg-red-500 text-white border-red-400' : 'bg-white/5 text-white border-white/10'
                    }`}
                  >
                    {wt}
                  </button>
                ))}
              </div>
              {(wicketType === 'Caught' || wicketType === 'Run Out') && (
                <div>
                  <label className="text-[11px] font-bold text-amber-300 uppercase">
                    Select Fielder (+2.5 Catch Points)
                  </label>
                  <select
                    value={wicketFielder}
                    onChange={(e) => setWicketFielder(e.target.value)}
                    className="mt-1.5 w-full rounded-xl bg-black/40 border border-white/20 px-3 py-2.5 text-sm text-white font-bold"
                  >
                    <option value="">-- Choose Fielder --</option>
                    {bowlingPlayers.map((fp) => (
                      <option key={fp} value={`${match.bowlingTeam}:${fp}`}>
                        {fp}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <button
                onClick={handleConfirmWicket}
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-red-500 to-rose-600 text-white font-black text-sm"
              >
                CONFIRM WICKET
              </button>
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderSummary = () => {
    if (!match) return null;
    const motm = mvpList[0];
    const isCampaignComplete = campaign && campaign.currentMatchNumber >= campaign.totalMatches;
    const mots = cumulativeMvpList[0];

    return (
      <div className="px-4 py-6 pb-16 space-y-4">
        <Confetti />
        <div className="text-center space-y-2">
          <div className="w-16 h-16 mx-auto rounded-full bg-gradient-to-br from-amber-300 to-yellow-600 flex items-center justify-center shadow-2xl animate-bounce">
            <Trophy className="w-8 h-8 text-slate-950" />
          </div>
          <p className="text-[11px] font-black uppercase tracking-[0.25em] text-amber-300">
            {isCampaignComplete && campaign?.mode === 'series'
              ? 'Series Complete!'
              : isCampaignComplete && campaign?.mode === 'tournament'
              ? 'Tournament Complete!'
              : 'Match Complete!'}
          </p>
          <h2 className="text-2xl font-black text-white">{match.resultText}</h2>
        </div>

        {motm && (
          <div className="rounded-3xl border border-amber-400/50 bg-black/50 backdrop-blur-md p-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Crown className="w-5 h-5 text-amber-300" />
                <span className="text-xs font-black uppercase tracking-wider text-amber-300">Man of the Match</span>
              </div>
              <span className="px-3 py-1 rounded-full bg-amber-400 text-slate-950 text-xs font-black">
                {motm.points} PTS
              </span>
            </div>
            <p className="text-2xl font-black text-white mt-2">{motm.name}</p>
            <div className="grid grid-cols-2 gap-2 mt-3 text-[11px]">
              <div className="rounded-xl bg-white/10 px-2.5 py-1.5 text-white/85">
                4s: {motm.fours} × 2.5 = <strong className="text-cyan-300">{(motm.fours * 2.5).toFixed(1)}</strong>
              </div>
              <div className="rounded-xl bg-white/10 px-2.5 py-1.5 text-white/85">
                6s: {motm.sixes} × 3.5 = <strong className="text-amber-300">{(motm.sixes * 3.5).toFixed(1)}</strong>
              </div>
              <div className="rounded-xl bg-white/10 px-2.5 py-1.5 text-white/85">
                W: {motm.wickets} × 3.5 = <strong className="text-pink-300">{(motm.wickets * 3.5).toFixed(1)}</strong>
              </div>
              <div className="rounded-xl bg-white/10 px-2.5 py-1.5 text-white/85">
                C: {motm.catches} × 2.5 = <strong className="text-emerald-300">{(motm.catches * 2.5).toFixed(1)}</strong>
              </div>
            </div>
          </div>
        )}

        {campaign && (campaign.mode === 'series' || campaign.mode === 'tournament') && (
          <div className="rounded-3xl border border-white/20 bg-black/45 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black uppercase text-white/85">
                {campaign.mode === 'series' ? 'Series Scoreline' : 'Tournament Standings'}
              </span>
              <span className="text-[11px] font-bold text-white/65">
                Match {campaign.currentMatchNumber} of {campaign.totalMatches}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2.5 text-center">
              <div className="rounded-2xl bg-black/30 p-3 border border-white/10">
                <p className="text-xs font-bold text-white/75 truncate">{campaign.teamA}</p>
                <p className="text-3xl font-black text-cyan-300 mt-1 tabular-nums">{campaign.winsA}</p>
                <p className="text-[10px] uppercase text-white/50">Wins</p>
              </div>
              <div className="rounded-2xl bg-black/30 p-3 border border-white/10">
                <p className="text-xs font-bold text-white/75 truncate">{campaign.teamB}</p>
                <p className="text-3xl font-black text-pink-300 mt-1 tabular-nums">{campaign.winsB}</p>
                <p className="text-[10px] uppercase text-white/50">Wins</p>
              </div>
            </div>
            {isCampaignComplete && mots && (
              <div className="rounded-2xl bg-gradient-to-r from-cyan-500/20 to-purple-500/20 border border-cyan-400/40 p-3.5 text-center">
                <p className="text-[10px] font-black uppercase tracking-widest text-cyan-300">
                  {campaign.mode === 'series' ? 'Man of the Series' : 'Man of the Tournament'}
                </p>
                <p className="text-xl font-black text-white mt-0.5">{mots.name}</p>
                <p className="text-xs font-black text-amber-300 mt-0.5">{mots.points} Total Points</p>
              </div>
            )}
          </div>
        )}

        <div className="space-y-2.5 pt-2">
          {campaign && !isCampaignComplete && !isViewer && (
            <button
              onClick={handleStartNextCampaignMatch}
              className="w-full py-4 rounded-2xl bg-gradient-to-r from-[#ff007a] to-[#c90060] text-white font-black text-sm shadow-xl flex items-center justify-center gap-2"
            >
              <Play className="w-4 h-4 fill-current" />
              START MATCH {campaign.currentMatchNumber + 1} OF {campaign.totalMatches}
            </button>
          )}
          <button
            onClick={() => setScreen('mode_select')}
            className="w-full py-3.5 rounded-2xl bg-white/15 border border-white/20 text-white font-bold text-sm"
          >
            New Match / Mode
          </button>
        </div>
      </div>
    );
  };

  return (
    <div style={blendedBgStyle} className="min-h-screen w-full text-white font-sans transition-all duration-700">
      <div className="max-w-md mx-auto min-h-screen relative">
        {screen === 'home' && renderHome()}
        {screen === 'mode_select' && renderModeSelect()}
        {screen === 'setup' && renderSetup()}
        {screen === 'live' && renderLive()}
        {screen === 'summary' && renderSummary()}
      </div>

      {/* Sync / Join Match Modal */}
      {showSyncModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl bg-[#0f172a] border border-white/20 p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-white flex items-center gap-2">
                <Wifi className="w-4 h-4 text-emerald-400" />
                Live Multi-Phone Sync
              </h3>
              <button onClick={() => setShowSyncModal(false)} className="p-1.5 rounded-xl bg-white/10 text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Host a Room */}
            <div className="rounded-2xl bg-white/5 border border-white/10 p-3.5 space-y-2.5">
              <p className="text-[11px] font-black uppercase text-amber-300">Share This Match</p>
              {roomCode && !isViewer ? (
                <div className="flex items-center justify-between rounded-xl bg-black/40 px-3 py-2.5 border border-emerald-400/40">
                  <span className="text-xl font-black tracking-[0.2em] text-emerald-300">{roomCode}</span>
                  <button
                    onClick={handleCopyCode}
                    className="p-2 rounded-lg bg-white/10 text-white"
                  >
                    {copiedCode ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
              ) : (
                <button
                  onClick={handleCreateRoom}
                  className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs"
                >
                  Generate 6-Char Room Code
                </button>
              )}
            </div>

            {/* Join a Room */}
            <div className="rounded-2xl bg-white/5 border border-white/10 p-3.5 space-y-2.5">
              <p className="text-[11px] font-black uppercase text-cyan-300">Join From Another Phone</p>
              <div className="flex gap-2">
                <input
                  value={joinCodeInput}
                  onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                  placeholder="Enter code (e.g. A7K2P9)"
                  maxLength={6}
                  className="flex-1 rounded-xl bg-black/40 border border-white/20 px-3 py-2 text-sm text-white font-black uppercase tracking-widest focus:outline-none focus:border-cyan-400"
                />
                <button
                  onClick={handleJoinRoom}
                  className="px-4 rounded-xl bg-cyan-400 text-slate-950 font-black text-xs"
                >
                  JOIN
                </button>
              </div>
            </div>

            {syncMessage && (
              <p className="text-[11px] text-center font-bold text-white/75">{syncMessage}</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
