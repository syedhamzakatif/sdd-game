/* Chess vs AI - sdd game
 * Spec: specs.md | Plan: plan.md
 */
(() => {
  "use strict";

  // ---------- Constants ----------
  const FILES = "abcdefgh";
  const PIECE_UNICODE = {
    w: { K: "\u2654", Q: "\u2655", R: "\u2656", B: "\u2657", N: "\u2658", P: "\u2659" },
    b: { K: "\u265A", Q: "\u265B", R: "\u265C", B: "\u265D", N: "\u265E", P: "\u265F" }
  };
  const PIECE_VALUES = { P: 100, N: 320, B: 330, R: 500, Q: 900, K: 20000 };
  // Piece-square tables (from white perspective, rank 0 = rank 8 top)
  const PST = {
    P: [
      [0,0,0,0,0,0,0,0],
      [50,50,50,50,50,50,50,50],
      [10,10,20,30,30,20,10,10],
      [5,5,10,25,25,10,5,5],
      [0,0,0,20,20,0,0,0],
      [5,-5,-10,0,0,-10,-5,5],
      [5,10,10,-20,-20,10,10,5],
      [0,0,0,0,0,0,0,0]
    ],
    N: [
      [-50,-40,-30,-30,-30,-30,-40,-50],
      [-40,-20,0,0,0,0,-20,-40],
      [-30,0,10,15,15,10,0,-30],
      [-30,5,15,20,20,15,5,-30],
      [-30,0,15,20,20,15,0,-30],
      [-30,5,10,15,15,10,5,-30],
      [-40,-20,0,5,5,0,-20,-40],
      [-50,-40,-30,-30,-30,-30,-40,-50]
    ],
    B: [
      [-20,-10,-10,-10,-10,-10,-10,-20],
      [-10,0,0,0,0,0,0,-10],
      [-10,0,5,10,10,5,0,-10],
      [-10,5,5,10,10,5,5,-10],
      [-10,0,10,10,10,10,0,-10],
      [-10,10,10,10,10,10,10,-10],
      [-10,5,0,0,0,0,5,-10],
      [-20,-10,-10,-10,-10,-10,-10,-20]
    ],
    R: [
      [0,0,0,0,0,0,0,0],
      [5,10,10,10,10,10,10,5],
      [-5,0,0,0,0,0,0,-5],
      [-5,0,0,0,0,0,0,-5],
      [-5,0,0,0,0,0,0,-5],
      [-5,0,0,0,0,0,0,-5],
      [-5,0,0,0,0,0,0,-5],
      [0,0,0,5,5,0,0,0]
    ],
    Q: [
      [-20,-10,-10,-5,-5,-10,-10,-20],
      [-10,0,0,0,0,0,0,-10],
      [-10,0,5,5,5,5,0,-10],
      [-5,0,5,5,5,5,0,-5],
      [0,0,5,5,5,5,0,-5],
      [-10,5,5,5,5,5,0,-10],
      [-10,0,5,0,0,0,0,-10],
      [-20,-10,-10,-5,-5,-10,-10,-20]
    ],
    K: [
      [-30,-40,-40,-50,-50,-40,-40,-30],
      [-30,-40,-40,-50,-50,-40,-40,-30],
      [-30,-40,-40,-50,-50,-40,-40,-30],
      [-30,-40,-40,-50,-50,-40,-40,-30],
      [-20,-30,-30,-40,-40,-30,-30,-20],
      [-10,-20,-20,-20,-20,-20,-20,-10],
      [20,20,0,0,0,0,20,20],
      [20,30,10,0,0,10,30,20]
    ]
  };

  // ---------- State ----------
  let state = null;
  let pendingPromotion = null; // { move, resolveColor }
  let aiTimer = null;
  let audioCtx = null;

  // ---------- DOM ----------
  const boardEl = document.getElementById("board");
  const statusText = document.getElementById("status-text");
  const statusDot = document.getElementById("status-dot");
  const hintEl = document.getElementById("hint");
  const modeSelect = document.getElementById("mode-select");
  const sideSelect = document.getElementById("side-select");
  const difficultySelect = document.getElementById("difficulty-select");
  const newGameBtn = document.getElementById("new-game-btn");
  const undoBtn = document.getElementById("undo-btn");
  const capturedByWhiteEl = document.getElementById("captured-by-white");
  const capturedByBlackEl = document.getElementById("captured-by-black");
  const historyListEl = document.getElementById("history-list");
  const historyEmptyEl = document.getElementById("history-empty");
  const moveCountEl = document.getElementById("move-count");
  const promotionModal = document.getElementById("promotion-modal");
  const promoChoices = document.getElementById("promo-choices");
  const gameOverModal = document.getElementById("game-over-modal");
  const gameOverResult = document.getElementById("game-over-result");
  const playAgainBtn = document.getElementById("play-again-btn");
  const changeSettingsBtn = document.getElementById("change-settings-btn");

  // ---------- Helpers ----------
  function cloneBoard(board) {
    return board.map(row => row.map(p => p ? { ...p } : null));
  }
  function inBounds(f, r) { return f >= 0 && f < 8 && r >= 0 && r < 8; }
  function sqName(f, r) { return FILES[f] + (8 - r); }
  function other(color) { return color === "w" ? "b" : "w"; }
  function pieceAt(board, f, r) { return inBounds(f, r) ? board[r][f] : null; }
  function makePiece(type, color) { return { type, color }; }

  function getAudioCtx() {
    try {
      if (audioCtx) return audioCtx;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      audioCtx = new AC();
      return audioCtx;
    } catch (_) {
      return null;
    }
  }

  function resumeAudio(ctx) {
    try {
      const resumed = ctx.resume();
      if (resumed && typeof resumed.catch === "function") resumed.catch(() => {});
    } catch (_) {}
  }

  function unlockAudio() {
    const ctx = getAudioCtx();
    if (ctx && ctx.state === "suspended") resumeAudio(ctx);
  }

  function playMoveSound() {
    const ctx = getAudioCtx();
    if (!ctx) return;
    if (ctx.state === "suspended") resumeAudio(ctx);
    try {
      const t = ctx.currentTime;
      const duration = 0.08;
      const frames = Math.max(1, Math.floor(ctx.sampleRate * duration));
      const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < frames; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / frames, 3);
      }
      const source = ctx.createBufferSource();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      source.buffer = buffer;
      filter.type = "bandpass";
      filter.frequency.value = 1200;
      filter.Q.value = 1.2;
      gain.gain.setValueAtTime(0.32, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
      source.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      source.onended = () => {
        try { source.disconnect(); filter.disconnect(); gain.disconnect(); } catch (_) {}
      };
      source.start(t);
      source.stop(t + duration);
    } catch (_) {}
  }

  function initialBoard() {
    const b = Array.from({ length: 8 }, () => Array(8).fill(null));
    const back = ["R","N","B","Q","K","B","N","R"];
    for (let f = 0; f < 8; f++) {
      b[0][f] = makePiece(back[f], "b");
      b[1][f] = makePiece("P", "b");
      b[6][f] = makePiece("P", "w");
      b[7][f] = makePiece(back[f], "w");
    }
    return b;
  }

  function newState() {
    return {
      board: initialBoard(),
      turn: "w",
      castling: { wK: true, wQ: true, bK: true, bQ: true },
      enPassant: null,
      halfmove: 0,
      fullmove: 1,
      history: [],
      selected: null,
      legalMoves: [],
      gameOver: null,
      endingScreenDismissed: false,
      config: {
        mode: modeSelect && modeSelect.value === "two-player" ? "two-player" : "ai",
        playerColor: sideSelect.value,
        difficulty: difficultySelect.value
      },
      aiThinking: false,
      lastMove: null
    };
  }
  // ---------- Move Generation ----------
  function findKing(board, color) {
    for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) {
      const p = board[r][f];
      if (p && p.type === "K" && p.color === color) return { f, r };
    }
    return null;
  }

  function isSquareAttacked(board, f, r, byColor) {
    // Pawns
    const pawnDir = byColor === "w" ? 1 : -1; // white pawns attack "up" (toward decreasing r)
    for (const df of [-1, 1]) {
      const pf = f + df, pr = r + pawnDir;
      if (inBounds(pf, pr)) {
        const p = board[pr][pf];
        if (p && p.color === byColor && p.type === "P") return true;
      }
    }
    // Knights
    const knightD = [[1,2],[2,1],[2,-1],[1,-2],[-1,-2],[-2,-1],[-2,1],[-1,2]];
    for (const [df, dr] of knightD) {
      const nf = f+df, nr = r+dr;
      if (!inBounds(nf,nr)) continue;
      const p = board[nr][nf];
      if (p && p.color === byColor && p.type === "N") return true;
    }
    // Sliding: bishops/queens (diagonals), rooks/queens (orthogonals)
    const diag = [[1,1],[1,-1],[-1,1],[-1,-1]];
    for (const [df, dr] of diag) {
      let nf=f+df, nr=r+dr;
      while (inBounds(nf,nr)) {
        const p = board[nr][nf];
        if (p) { if (p.color === byColor && (p.type === "B" || p.type === "Q")) return true; break; }
        nf+=df; nr+=dr;
      }
    }
    const orth = [[1,0],[-1,0],[0,1],[0,-1]];
    for (const [df, dr] of orth) {
      let nf=f+df, nr=r+dr;
      while (inBounds(nf,nr)) {
        const p = board[nr][nf];
        if (p) { if (p.color === byColor && (p.type === "R" || p.type === "Q")) return true; break; }
        nf+=df; nr+=dr;
      }
    }
    // King
    for (let df=-1; df<=1; df++) for (let dr=-1; dr<=1; dr++) {
      if (df===0 && dr===0) continue;
      const nf=f+df, nr=r+dr;
      if (!inBounds(nf,nr)) continue;
      const p = board[nr][nf];
      if (p && p.color === byColor && p.type === "K") return true;
    }
    return false;
  }

  function isInCheck(board, color) {
    const k = findKing(board, color);
    if (!k) return false;
    return isSquareAttacked(board, k.f, k.r, other(color));
  }

  function getPseudoMoves(s, f, r) {
    const p = s.board[r][f];
    if (!p) return [];
    const moves = [];
    const add = (tf, tr, extra={}) => { if (inBounds(tf,tr)) moves.push({ from:{f,r}, to:{f:tf,r:tr}, piece:p, ...extra }); };
    const color = p.color;
    const enemy = other(color);

    if (p.type === "P") {
      const dir = color === "w" ? -1 : 1;
      const startRank = color === "w" ? 6 : 1;
      const promoRank = color === "w" ? 0 : 7;
      // forward 1
      const f1r = r + dir;
      if (inBounds(f, f1r) && !s.board[f1r][f]) {
        if (f1r === promoRank) {
          for (const pr of ["Q","R","B","N"]) add(f, f1r, { promotion: pr });
        } else {
          add(f, f1r);
          // forward 2
          const f2r = r + dir*2;
          if (r === startRank && !s.board[f2r][f]) add(f, f2r, { doublePawn: true });
        }
      }
      // captures
      for (const df of [-1,1]) {
        const tf = f + df, tr = r + dir;
        if (!inBounds(tf,tr)) continue;
        const target = s.board[tr][tf];
        if (target && target.color === enemy) {
          if (tr === promoRank) {
            for (const pr of ["Q","R","B","N"]) add(tf, tr, { promotion: pr, capture: target });
          } else {
            add(tf, tr, { capture: target });
          }
        }
        // en passant
        if (s.enPassant && s.enPassant.f === tf && s.enPassant.r === tr) {
          const capPawn = s.board[r][tf];
          if (capPawn && capPawn.color === enemy && capPawn.type === "P") {
            add(tf, tr, { enPassant: true, capture: capPawn });
          }
        }
      }
      return moves;
    }

    if (p.type === "N") {
      const ds = [[1,2],[2,1],[2,-1],[1,-2],[-1,-2],[-2,-1],[-2,1],[-1,2]];
      for (const [df,dr] of ds) {
        const tf=f+df, tr=r+dr;
        if (!inBounds(tf,tr)) continue;
        const t = s.board[tr][tf];
        if (!t || t.color !== color) add(tf,tr, t ? {capture:t} : {});
      }
      return moves;
    }

    if (p.type === "K") {
      for (let df=-1; df<=1; df++) for (let dr=-1; dr<=1; dr++) {
        if (df===0 && dr===0) continue;
        const tf=f+df, tr=r+dr;
        if (!inBounds(tf,tr)) continue;
        const t = s.board[tr][tf];
        if (!t || t.color !== color) add(tf,tr, t ? {capture:t} : {});
      }
      // castling
      if (color === "w" && f===4 && r===7) {
        if (s.castling.wK && !s.board[7][5] && !s.board[7][6]) add(6,7,{castle:"K"});
        if (s.castling.wQ && !s.board[7][3] && !s.board[7][2] && !s.board[7][1]) add(2,7,{castle:"Q"});
      }
      if (color === "b" && f===4 && r===0) {
        if (s.castling.bK && !s.board[0][5] && !s.board[0][6]) add(6,0,{castle:"K"});
        if (s.castling.bQ && !s.board[0][3] && !s.board[0][2] && !s.board[0][1]) add(2,0,{castle:"Q"});
      }
      return moves;
    }

    // Sliding pieces (B, R, Q)
    const dirs = [];
    if (p.type === "B" || p.type === "Q") dirs.push([1,1],[1,-1],[-1,1],[-1,-1]);
    if (p.type === "R" || p.type === "Q") dirs.push([1,0],[-1,0],[0,1],[0,-1]);
    for (const [df,dr] of dirs) {
      let tf=f+df, tr=r+dr;
      while (inBounds(tf,tr)) {
        const t = s.board[tr][tf];
        if (!t) { add(tf,tr); }
        else { if (t.color !== color) add(tf,tr,{capture:t}); break; }
        tf+=df; tr+=dr;
      }
    }
    return moves;
  }

  function makeMoveRecord(s, move) {
    const piece = s.board[move.from.r][move.from.f];
    const target = s.board[move.to.r][move.to.f];
    return {
      from: { ...move.from }, to: { ...move.to },
      piece: { ...piece },
      captured: move.enPassant ? { ...s.board[move.from.r][move.to.f] } : (target ? { ...target } : null),
      prevCastling: { ...s.castling },
      prevEnPassant: s.enPassant ? { ...s.enPassant } : null,
      prevHalfmove: s.halfmove,
      prevFullmove: s.fullmove,
      promotion: move.promotion || null,
      wasEnPassant: !!move.enPassant,
      wasCastle: move.castle || null,
      wasDoublePawn: !!move.doublePawn,
      notation: ""
    };
  }

  function applyMove(s, move, recordNotation) {
    const rec = makeMoveRecord(s, move);
    const piece = s.board[move.from.r][move.from.f];
    const color = piece.color;

    // halfmove clock
    if (piece.type === "P" || rec.captured) s.halfmove = 0; else s.halfmove++;

    // move piece
    s.board[move.to.r][move.to.f] = piece;
    s.board[move.from.r][move.from.f] = null;

    // en passant capture
    if (move.enPassant) {
      s.board[move.from.r][move.to.f] = null;
    }

    // castling rook move
    if (move.castle) {
      if (move.castle === "K" && color === "w") { s.board[7][5] = s.board[7][7]; s.board[7][7] = null; }
      if (move.castle === "Q" && color === "w") { s.board[7][3] = s.board[7][0]; s.board[7][0] = null; }
      if (move.castle === "K" && color === "b") { s.board[0][5] = s.board[0][7]; s.board[0][7] = null; }
      if (move.castle === "Q" && color === "b") { s.board[0][3] = s.board[0][0]; s.board[0][0] = null; }
    }

    // promotion
    if (move.promotion) {
      s.board[move.to.r][move.to.f] = makePiece(move.promotion, color);
    }

    // update castling rights
    if (piece.type === "K") { if (color==="w") { s.castling.wK=false; s.castling.wQ=false; } else { s.castling.bK=false; s.castling.bQ=false; } }
    if (piece.type === "R") {
      if (move.from.f===0 && move.from.r===7) s.castling.wQ=false;
      if (move.from.f===7 && move.from.r===7) s.castling.wK=false;
      if (move.from.f===0 && move.from.r===0) s.castling.bQ=false;
      if (move.from.f===7 && move.from.r===0) s.castling.bK=false;
    }
    // captured rook on its home square
    if (rec.captured && rec.captured.type === "R") {
      if (move.to.f===0 && move.to.r===7) s.castling.wQ=false;
      if (move.to.f===7 && move.to.r===7) s.castling.wK=false;
      if (move.to.f===0 && move.to.r===0) s.castling.bQ=false;
      if (move.to.f===7 && move.to.r===0) s.castling.bK=false;
    }

    // en passant target
    if (move.doublePawn) {
      s.enPassant = { f: move.from.f, r: (move.from.r + move.to.r) / 2 };
    } else {
      s.enPassant = null;
    }

    if (color === "b") s.fullmove++;
    s.turn = other(color);
    s.lastMove = { from: { ...move.from }, to: { ...move.to } };

    // notation (after move, check/mate depends on resulting position)
    rec.notation = buildNotation(s, move, rec);
    s.history.push(rec);
    return rec;
  }

  function undoMove(s) {
    const rec = s.history.pop();
    if (!rec) return null;
    // restore turn and counters
    s.turn = rec.piece.color;
    s.castling = { ...rec.prevCastling };
    s.enPassant = rec.prevEnPassant ? { ...rec.prevEnPassant } : null;
    s.halfmove = rec.prevHalfmove;
    s.fullmove = rec.prevFullmove;
    s.gameOver = null;

    // undo castling rook
    if (rec.wasCastle) {
      const color = rec.piece.color;
      if (rec.wasCastle === "K" && color === "w") { s.board[7][7] = s.board[7][5]; s.board[7][5] = null; }
      if (rec.wasCastle === "Q" && color === "w") { s.board[7][0] = s.board[7][3]; s.board[7][3] = null; }
      if (rec.wasCastle === "K" && color === "b") { s.board[0][7] = s.board[0][5]; s.board[0][5] = null; }
      if (rec.wasCastle === "Q" && color === "b") { s.board[0][0] = s.board[0][3]; s.board[0][3] = null; }
    }

    // move piece back
    s.board[rec.from.r][rec.from.f] = makePiece(rec.piece.type, rec.piece.color);
    // restore destination / captured
    if (rec.wasEnPassant) {
      s.board[rec.to.r][rec.to.f] = null;
      s.board[rec.from.r][rec.to.f] = rec.captured ? makePiece(rec.captured.type, rec.captured.color) : null;
    } else {
      s.board[rec.to.r][rec.to.f] = rec.captured ? makePiece(rec.captured.type, rec.captured.color) : null;
    }

    s.lastMove = s.history.length ? { from:{...s.history[s.history.length-1].from}, to:{...s.history[s.history.length-1].to} } : null;
    s.selected = null;
    s.legalMoves = [];
    return rec;
  }

  function buildNotation(sAfter, move, rec) {
    if (move.castle === "K") return "O-O" + suffix(sAfter);
    if (move.castle === "Q") return "O-O-O" + suffix(sAfter);
    const piece = rec.piece;
    let n = "";
    if (piece.type !== "P") n += piece.type;
    // disambiguation minimal: file if pawn capture or ambiguous (simple version uses file for pawn captures)
    if (piece.type === "P" && (rec.captured || rec.wasEnPassant)) n += FILES[move.from.f];
    // basic disambiguation for non-pawns when needed
    if (piece.type !== "P" && piece.type !== "K") {
      n += disambiguate(rec, move, piece);
    }
    if (rec.captured || rec.wasEnPassant) n += "x";
    n += sqName(move.to.f, move.to.r);
    if (move.promotion) n += "=" + move.promotion;
    n += suffix(sAfter);
    return n;
  }
  function suffix(sAfter) {
    const inCheck = isInCheck(sAfter.board, sAfter.turn);
    if (!inCheck) return "";
    const hasMoves = getAllLegalMoves(sAfter, sAfter.turn).length > 0;
    return hasMoves ? "+" : "#";
  }
  function disambiguate(rec, move, piece) {
    // Check if another same-type piece of same color could have moved to same square
    // We use a simple approach: rebuild a temp state from before move is hard here,
    // so we do light disambiguation based on file only when common. For v1 keep simple.
    // Add file of origin when piece is not pawn/king to reduce ambiguity in common cases.
    // Better: full disambiguation. We'll do full disambiguation by checking the pre-move board.
    return ""; // keep notation compact/simple; full SAN disambiguation is non-trivial post-hoc
  }

  function getLegalMoves(s, f, r) {
    const p = s.board[r][f];
    if (!p || p.color !== s.turn) return [];
    const pseudo = getPseudoMoves(s, f, r);
    const legal = [];
    for (const m of pseudo) {
      if (m.castle) {
        // cannot castle out of, through, or into check
        const color = p.color;
        if (isInCheck(s.board, color)) continue;
        const step = m.castle === "K" ? 1 : -1;
        const midF = f + step;
        // check through
        const b1 = cloneBoard(s.board);
        b1[r][midF] = b1[r][f]; b1[r][f] = null;
        if (isSquareAttacked(b1, midF, r, other(color))) continue;
        // check destination (end)
        const b2 = cloneBoard(s.board);
        b2[r][m.to.f] = b2[r][f]; b2[r][f] = null;
        if (isSquareAttacked(b2, m.to.f, r, other(color))) continue;
        legal.push(m);
      } else {
        const b = cloneBoard(s.board);
        // simulate
        b[m.to.r][m.to.f] = b[r][f];
        b[r][f] = null;
        if (m.enPassant) b[r][m.to.f] = null;
        if (m.promotion) b[m.to.r][m.to.f] = makePiece(m.promotion, p.color);
        if (!isInCheck(b, p.color)) legal.push(m);
      }
    }
    return legal;
  }

  function getAllLegalMoves(s, color) {
    const savedTurn = s.turn;
    s.turn = color;
    const all = [];
    for (let r=0;r<8;r++) for (let f=0;f<8;f++) {
      const p = s.board[r][f];
      if (p && p.color === color) {
        const ms = getLegalMoves(s, f, r);
        for (const m of ms) all.push(m);
      }
    }
    s.turn = savedTurn;
    return all;
  }

  function evaluateGameEnd(s) {
    const moves = getAllLegalMoves(s, s.turn);
    if (moves.length > 0) return null;
    if (isInCheck(s.board, s.turn)) return { type: "checkmate", winner: other(s.turn) };
    return { type: "stalemate", winner: null };
  }
  // ---------- AI ----------
  function evaluateBoard(board) {
    let score = 0;
    for (let r=0;r<8;r++) for (let f=0;f<8;f++) {
      const p = board[r][f];
      if (!p) continue;
      const val = PIECE_VALUES[p.type];
      const pst = PST[p.type];
      const pstVal = p.color === "w" ? pst[r][f] : pst[7-r][f];
      const total = val + pstVal;
      score += p.color === "w" ? total : -total;
    }
    return score;
  }

  function minimax(s, depth, alpha, beta, maximizing) {
    const color = maximizing ? "w" : "b";
    const moves = getAllLegalMoves(s, color);
    if (depth === 0 || moves.length === 0) {
      if (moves.length === 0) {
        if (isInCheck(s.board, color)) return maximizing ? -100000 + (10-depth) : 100000 - (10-depth);
        return 0; // stalemate
      }
      return evaluateBoard(s.board);
    }
    // move ordering: captures/promotions first
    moves.sort((a,b) => ((b.capture?PIECE_VALUES[b.capture.type]:0) + (b.promotion?800:0)) - ((a.capture?PIECE_VALUES[a.capture.type]:0) + (a.promotion?800:0)));

    if (maximizing) {
      let best = -Infinity;
      for (const m of moves) {
        applyMove(s, m);
        const sc = minimax(s, depth-1, alpha, beta, false);
        undoMove(s);
        if (sc > best) best = sc;
        if (best > alpha) alpha = best;
        if (beta <= alpha) break;
      }
      return best;
    } else {
      let best = Infinity;
      for (const m of moves) {
        applyMove(s, m);
        const sc = minimax(s, depth-1, alpha, beta, true);
        undoMove(s);
        if (sc < best) best = sc;
        if (best < beta) beta = best;
        if (beta <= alpha) break;
      }
      return best;
    }
  }

  function pickAiMove(s, difficulty) {
    const moves = getAllLegalMoves(s, s.turn);
    if (moves.length === 0) return null;
    if (difficulty === "easy") {
      return moves[Math.floor(Math.random() * moves.length)];
    }
    const depth = difficulty === "medium" ? 2 : 4;
    const maximizing = s.turn === "w";
    let bestMove = null;
    let bestScore = maximizing ? -Infinity : Infinity;
    // order
    moves.sort((a,b) => ((b.capture?PIECE_VALUES[b.capture.type]:0) + (b.promotion?800:0)) - ((a.capture?PIECE_VALUES[a.capture.type]:0) + (a.promotion?800:0)));
    for (const m of moves) {
      applyMove(s, m);
      const sc = minimax(s, depth-1, -Infinity, Infinity, !maximizing);
      undoMove(s);
      // small randomness to avoid identical games on medium
      const jitter = difficulty === "medium" ? (Math.random() * 6 - 3) : 0;
      const val = sc + jitter;
      if (maximizing) {
        if (val > bestScore) { bestScore = val; bestMove = m; }
      } else {
        if (val < bestScore) { bestScore = val; bestMove = m; }
      }
    }
    return bestMove || moves[0];
  }

  function maybeTriggerAi() {
    if (!state || state.gameOver || state.aiThinking) return;
    if (state.config.mode !== "ai") return;
    if (state.turn === state.config.playerColor) return;
    state.aiThinking = true;
    render();
    clearTimeout(aiTimer);
    aiTimer = setTimeout(() => {
      if (!state || state.gameOver) { if (state) state.aiThinking = false; render(); return; }
      const move = pickAiMove(state, state.config.difficulty);
      if (move) {
        // AI auto-promotes to queen (ensure promotion set)
        if (needsPromotion(move, state)) {
          move.promotion = move.promotion || "Q";
          // for pawn reaching last rank, pickAiMove may return specific promo; default Q
        }
        // normalize: if it's a promotion move list produced multiple promos, pickAiMove picked one already
        applyMove(state, move);
        finalizeAfterMove();
      }
      state.aiThinking = false;
      render();
      // if somehow still AI turn (shouldn't happen), no loop
    }, 250);
  }

  function needsPromotion(move, s) {
    const p = s.board[move.from.r][move.from.f];
    if (!p || p.type !== "P") return false;
    const promoRank = p.color === "w" ? 0 : 7;
    return move.to.r === promoRank;
  }
  // ---------- Game Flow ----------
  function finalizeAfterMove() {
    playMoveSound();
    const end = evaluateGameEnd(state);
    state.gameOver = end;
    state.endingScreenDismissed = false;
  }

  function handleSquareClick(f, r) {
    if (!state || state.gameOver || state.aiThinking || pendingPromotion) return;
    if (state.config.mode === "ai" && state.turn !== state.config.playerColor) return;

    const clicked = state.board[r][f];
    const selected = state.selected;

    // if clicking a legal destination
    if (selected) {
      const move = state.legalMoves.find(m => m.to.f === f && m.to.r === r);
      if (move) {
        // handle promotion choice for human
        const movingPiece = state.board[selected.r][selected.f];
        const promoRank = movingPiece && movingPiece.color === "w" ? 0 : 7;
        if (movingPiece && movingPiece.type === "P" && r === promoRank) {
          // find all promotion moves to this square
          const promoMoves = state.legalMoves.filter(m => m.to.f===f && m.to.r===r && m.promotion);
          if (promoMoves.length > 0) {
            showPromotion(movingPiece.color, (choice) => {
              const chosen = promoMoves.find(m => m.promotion === choice) || { ...promoMoves[0], promotion: choice };
              applyMove(state, chosen);
              finalizeAfterMove();
              state.selected = null;
              state.legalMoves = [];
              render();
              maybeTriggerAi();
            });
            return;
          }
        }
        applyMove(state, move);
        finalizeAfterMove();
        state.selected = null;
        state.legalMoves = [];
        render();
        maybeTriggerAi();
        return;
      }
    }

    // select own piece
    if (clicked && clicked.color === state.turn) {
      if (selected && selected.f === f && selected.r === r) {
        state.selected = null; state.legalMoves = [];
      } else {
        state.selected = { f, r };
        state.legalMoves = getLegalMoves(state, f, r);
      }
      render();
      return;
    }

    // deselect
    state.selected = null;
    state.legalMoves = [];
    render();
  }

  function showPromotion(color, onChoose) {
    pendingPromotion = { color, onChoose };
    // set icons
    document.getElementById("promo-q").textContent = PIECE_UNICODE[color].Q;
    document.getElementById("promo-r").textContent = PIECE_UNICODE[color].R;
    document.getElementById("promo-b").textContent = PIECE_UNICODE[color].B;
    document.getElementById("promo-n").textContent = PIECE_UNICODE[color].N;
    promotionModal.classList.remove("hidden");
    // focus first
    const first = promoChoices.querySelector("[data-piece='Q']");
    if (first) first.focus();
  }
  function hidePromotion() {
    promotionModal.classList.add("hidden");
    pendingPromotion = null;
  }

  function newGame() {
    clearTimeout(aiTimer);
    hidePromotion();
    document.body.classList.add("board-fullscreen");
    state = newState();
    render();
    maybeTriggerAi();
  }

  function undo() {
    if (!state || state.aiThinking || pendingPromotion) return;
    if (state.config.mode === "two-player") return;
    if (state.history.length === 0) return;
    clearTimeout(aiTimer);
    const player = state.config.playerColor;
    const last = state.history[state.history.length - 1];
    if (!last) return;

    // only AI opening move exists (player is Black) -> nothing to undo
    if (state.history.length === 1 && last.piece.color !== player) {
      return;
    }

    // Undo last move. If it was the AI's move, also undo the preceding player move.
    // If it was the player's move (e.g. player delivered mate), undo it then also undo
    // the preceding AI move so the player gets their turn back.
    undoMove(state);
    if (state.history.length > 0) {
      const lastNow = state.history[state.history.length - 1];
      // If it's now the AI's turn, undo one more to return to player's turn
      if (state.turn !== player) {
        // but don't undo the sole AI opening move
        if (!(state.history.length === 1 && lastNow.piece.color !== player)) {
          undoMove(state);
        }
      }
    }

    state.gameOver = null;
    state.endingScreenDismissed = false;
    state.selected = null;
    state.legalMoves = [];
    render();
  }
  // ---------- Rendering ----------
  function render() {
    renderBoard();
    renderStatus();
    renderCaptured();
    renderHistory();
    renderGameOver();
    const twoPlayer = !!state && state.config.mode === "two-player";
    undoBtn.hidden = twoPlayer;
    undoBtn.disabled = twoPlayer || !state || state.history.length === 0 || state.aiThinking || (state.history.length === 1 && state.history[0].piece.color !== state.config.playerColor);
    sideSelect.disabled = twoPlayer;
    difficultySelect.disabled = twoPlayer;
    document.querySelectorAll("[data-ai-only]").forEach(field => { field.hidden = twoPlayer; });
  }

  function renderGameOver() {
    if (!gameOverModal || !state) return;
    const over = !!state.gameOver && !state.endingScreenDismissed;
    const wasOpen = !gameOverModal.classList.contains("hidden");
    if (over) {
      let result = "";
      if (state.gameOver.type === "checkmate") {
        const winner = state.gameOver.winner === "w" ? "White" : "Black";
        result = `Checkmate — ${winner} wins`;
      } else {
        result = "Stalemate — Draw";
      }
      gameOverResult.textContent = result;
    }
    gameOverModal.classList.toggle("hidden", !over);
    if (over && !wasOpen && playAgainBtn) playAgainBtn.focus();
  }

  function changeSettings() {
    if (!state) return;
    state.endingScreenDismissed = true;
    render();
    if (modeSelect) modeSelect.focus();
  }

  function renderBoard() {
    boardEl.innerHTML = "";
    const twoPlayer = state.config.mode === "two-player";
    const playerColor = state.config.playerColor;
    const flipped = twoPlayer ? state.turn === "b" : playerColor === "b";

    // Determine coordinates display
    for (let viewRank = 0; viewRank < 8; viewRank++) {
      for (let viewFile = 0; viewFile < 8; viewFile++) {
        const f = flipped ? 7 - viewFile : viewFile;
        const r = flipped ? 7 - viewRank : viewRank;
        const sq = document.createElement("div");
        const isLight = (f + r) % 2 === 0;
        sq.className = "sq " + (isLight ? "light" : "dark");
        sq.dataset.f = String(f);
        sq.dataset.r = String(r);
        sq.setAttribute("role", "gridcell");
        sq.setAttribute("aria-label", sqName(f, r));
        sq.tabIndex = 0;

        // highlights
        if (state.selected && state.selected.f === f && state.selected.r === r) sq.classList.add("selected");
        if (state.lastMove && ((state.lastMove.from.f===f && state.lastMove.from.r===r) || (state.lastMove.to.f===f && state.lastMove.to.r===r))) {
          sq.classList.add("last-move");
        }
        // king in check
        const piece = state.board[r][f];
        if (piece && piece.type === "K" && !state.gameOver && isInCheck(state.board, piece.color)) {
          sq.classList.add("in-check");
        }
        if (state.gameOver && state.gameOver.type === "checkmate" && piece && piece.type === "K" && piece.color === state.turn) {
          sq.classList.add("in-check");
        }

        // legal move markers
        const legal = state.legalMoves.find(m => m.to.f === f && m.to.r === r);
        if (legal) {
          sq.classList.add("legal");
          if (piece || legal.enPassant) sq.classList.add("capture");
        }

        // coordinates
        const showFile = viewRank === 7;
        const showRank = viewFile === 0;
        if (showFile) {
          const c = document.createElement("span");
          c.className = "coord file";
          c.textContent = FILES[f];
          sq.appendChild(c);
        }
        if (showRank) {
          const c = document.createElement("span");
          c.className = "coord rank";
          c.textContent = String(8 - r);
          sq.appendChild(c);
        }

        // piece
        if (piece) {
          const span = document.createElement("span");
          span.className = "piece " + (piece.color === "w" ? "white-piece" : "black-piece");
          span.textContent = PIECE_UNICODE[piece.color][piece.type];
          sq.appendChild(span);
        }

        sq.addEventListener("click", () => handleSquareClick(f, r));
        sq.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") { e.preventDefault(); handleSquareClick(f, r); }
        });
        boardEl.appendChild(sq);
      }
    }
  }

  function renderStatus() {
    if (!state) return;
    let text = "";
    let dotClass = "";
    const turnName = state.turn === "w" ? "White" : "Black";
    const twoPlayer = state.config.mode === "two-player";
    if (state.gameOver) {
      if (state.gameOver.type === "checkmate") {
        const winner = state.gameOver.winner === "w" ? "White" : "Black";
        if (twoPlayer) {
          text = `Checkmate — ${winner} wins.`;
        } else {
          const youWin = state.gameOver.winner === state.config.playerColor;
          text = `Checkmate — ${winner} wins${youWin ? "! You got it." : "."}`;
        }
      } else {
        text = "Stalemate — Draw.";
      }
      dotClass = "over";
      hintEl.textContent = state.endingScreenDismissed ? "Game over. Change settings or start a new game." : "Game over. Choose Play Again or Change Settings.";
    } else if (state.aiThinking) {
      text = "AI is thinking…";
      dotClass = state.turn === "w" ? "" : "black";
      hintEl.textContent = "Hold on — the AI is choosing a move.";
    } else {
      const inCheck = isInCheck(state.board, state.turn);
      const isPlayerTurn = twoPlayer || state.turn === state.config.playerColor;
      text = `${turnName} to move${inCheck ? " — check!" : ""}`;
      dotClass = state.turn === "w" ? "" : "black";
      if (inCheck) dotClass = "check";
      hintEl.textContent = isPlayerTurn ? "Select a piece to see its legal moves." : "Waiting for AI…";
    }
    statusText.textContent = text;
    statusDot.className = "status-dot " + dotClass;
  }

  function renderCaptured() {
    const byWhite = [];
    const byBlack = [];
    // Count from history captures (reliable)
    for (const rec of state.history) {
      if (rec.captured) {
        const sym = PIECE_UNICODE[rec.captured.color][rec.captured.type];
        if (rec.piece.color === "w") byWhite.push({ sym, val: PIECE_VALUES[rec.captured.type] });
        else byBlack.push({ sym, val: PIECE_VALUES[rec.captured.type] });
      }
    }
    const sortFn = (a,b) => b.val - a.val;
    byWhite.sort(sortFn); byBlack.sort(sortFn);
    capturedByWhiteEl.textContent = byWhite.map(x=>x.sym).join(" ") || "—";
    capturedByBlackEl.textContent = byBlack.map(x=>x.sym).join(" ") || "—";
  }

  function renderHistory() {
    historyListEl.innerHTML = "";
    const moves = state.history;
    if (moves.length === 0) {
      historyEmptyEl.style.display = "block";
      moveCountEl.textContent = "0 moves";
      return;
    }
    historyEmptyEl.style.display = "none";
    moveCountEl.textContent = moves.length + (moves.length === 1 ? " move" : " moves");

    for (let i = 0; i < moves.length; i += 2) {
      const row = document.createElement("li");
      row.className = "history-row";
      const no = document.createElement("span");
      no.className = "move-no";
      no.textContent = (Math.floor(i/2) + 1) + ".";
      const w = document.createElement("span");
      w.className = "move-ply" + (i === moves.length - 1 ? " latest" : "");
      w.textContent = moves[i].notation;
      const b = document.createElement("span");
      b.className = "move-ply" + (i+1 === moves.length - 1 ? " latest" : "");
      b.textContent = moves[i+1] ? moves[i+1].notation : "";
      row.append(no, w, b);
      historyListEl.appendChild(row);
    }
    // scroll to bottom
    const container = document.getElementById("history");
    container.scrollTop = container.scrollHeight;
  }
  // ---------- Events ----------
  newGameBtn.addEventListener("click", newGame);
  undoBtn.addEventListener("click", undo);
  modeSelect.addEventListener("change", () => { newGame(); });
  playAgainBtn.addEventListener("click", newGame);
  changeSettingsBtn.addEventListener("click", changeSettings);
  document.addEventListener("pointerdown", unlockAudio, { once: true });
  document.addEventListener("keydown", unlockAudio, { once: true });
  sideSelect.addEventListener("change", () => {
    state.config.playerColor = sideSelect.value;
    newGame();
  });
  difficultySelect.addEventListener("change", () => {
    state.config.difficulty = difficultySelect.value;
    newGame();
  });

  promoChoices.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-piece]");
    if (!btn || !pendingPromotion) return;
    const choice = btn.dataset.piece;
    const cb = pendingPromotion.onChoose;
    hidePromotion();
    cb(choice);
  });

  // Close modal on Escape? (not needed - must choose). Prevent click outside closing.
  promotionModal.addEventListener("click", (e) => {
    if (e.target === promotionModal) {
      // don't close; promotion is required. Focus modal.
      const first = promoChoices.querySelector("[data-piece='Q']");
      if (first) first.focus();
    }
  });

  // ---------- Init ----------
  newGame();
})();
