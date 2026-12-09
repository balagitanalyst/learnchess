(function () {
  "use strict";

  var LESSONS_DATA = [
    {
      id: "p",
      name: "Pawn",
      symbol: "♟\uFE0E",
      title: "Pawn Movement & Tactics",
      summary: "Moves forward one square (two from its start) and captures diagonally.",
      introduction: "Pawns are the foot soldiers of chess. They cannot move backwards, yet advancing them carefully controls space and can even create a new Queen.",
      movementExplanation: "A Pawn moves straight forward one empty square, or two empty squares on its very first move from its starting rank. Unlike other pieces, Pawns capture diagonally one square forward.",
      specialRules: "Special rules: En passant lets a Pawn capture an enemy Pawn that just jumped two squares past it. Promotion transforms a Pawn reaching the far rank into a Queen, Rook, Bishop or Knight.",
      freePracticeFen: "4k3/8/8/2p1p3/8/8/3P4/4K3 w - - 0 1",
      challenges: [
        {
          id: "pawn-1",
          difficulty: "Beginner",
          fen: "4k3/8/8/8/8/8/3P4/4K3 w - - 0 1",
          expectedMove: { from: "d2", to: "d4" },
          targetSquare: "d4",
          instruction: "From its starting square d2, advance your Pawn two squares forward to d4.",
          hint: "On its very first move, a Pawn can leap two squares straight ahead if both squares are empty.",
          explanation: "Correct! A Pawn on its starting rank (rank 2 for White) may move two squares forward to d4.",
          errorHint: "Try moving the Pawn two squares straight forward from d2 to d4."
        },
        {
          id: "pawn-2",
          difficulty: "Beginner",
          fen: "4k3/8/8/8/4P3/8/8/4K3 w - - 0 1",
          expectedMove: { from: "e4", to: "e5" },
          targetSquare: "e5",
          instruction: "This Pawn has already moved once. Advance it one square forward from e4 to e5.",
          hint: "After leaving the starting rank, a Pawn moves one square straight ahead at a time.",
          explanation: "Well done! Once a Pawn leaves its starting square, it moves one square forward per turn.",
          errorHint: "Move the Pawn one square straight forward from e4 to e5."
        },
        {
          id: "pawn-3",
          difficulty: "Beginner",
          fen: "4k3/8/8/4p3/3P4/8/8/4K3 w - - 0 1",
          expectedMove: { from: "d4", to: "e5" },
          requireCapture: true,
          targetSquare: "e5",
          instruction: "Capture the black Pawn on e5 using your Pawn on d4.",
          hint: "Pawns move forward, but they capture one square diagonally forward.",
          explanation: "Great! Pawns capture diagonally forward, removing the enemy Pawn from e5.",
          errorHint: "Capture the black Pawn diagonally on e5."
        },
        {
          id: "pawn-4",
          difficulty: "Intermediate",
          fen: "4k3/8/8/3n4/4P3/8/8/4K3 w - - 0 1",
          expectedMove: { from: "e4", to: "d5" },
          requireCapture: true,
          targetSquare: "d5",
          instruction: "Black's Knight landed in front of your Pawn. Capture the Knight on d5.",
          hint: "Even a humble Pawn can capture a much stronger piece if it stands one square diagonally ahead.",
          explanation: "Excellent! Your Pawn wins a Knight by capturing diagonally from e4 to d5.",
          errorHint: "Use your e4 Pawn to capture the Knight diagonally on d5."
        },
        {
          id: "pawn-5",
          difficulty: "Intermediate",
          fen: "4k3/8/8/2b5/4P3/8/3P4/4K3 w - - 0 1",
          expectedMove: { from: "d2", to: "d3" },
          targetSquare: "d3",
          instruction: "Black's Bishop attacks your Pawn on e4. Advance your d2 Pawn one square to defend e4.",
          hint: "Because Pawns attack diagonally, placing a Pawn on d3 will protect e4.",
          explanation: "Smart defence! Advancing d2 to d3 forms a Pawn chain so your e4 Pawn is protected.",
          errorHint: "Move the d2 Pawn to d3 so it diagonally defends the e4 Pawn."
        },
        {
          id: "pawn-6",
          difficulty: "Intermediate",
          fen: "4k3/8/8/2bn4/3P4/8/8/4K3 w - - 0 1",
          expectedMove: { from: "d4", to: "c5" },
          requireCapture: true,
          targetSquare: "c5",
          instruction: "Your d4 Pawn is blocked directly ahead by a Knight. Capture the Bishop on c5 instead.",
          hint: "A Pawn cannot capture straight ahead, so look diagonally to the left.",
          explanation: "Correct! Blocked Pawns cannot push forward, so capturing diagonally on c5 is the winning move.",
          errorHint: "Your d4 Pawn is blocked on d5—capture the Bishop diagonally on c5."
        },
        {
          id: "pawn-7",
          difficulty: "Advanced",
          fen: "3k4/P7/3K4/8/8/8/8/8 w - - 0 1",
          expectedMove: { from: "a7", to: "a8" },
          requireCheckmate: true,
          targetSquare: "a8",
          instruction: "Push your Pawn to the final rank to promote and deliver checkmate!",
          hint: "Advancing a Pawn to rank 8 turns it into a Queen. Check the 8th rank.",
          explanation: "Checkmate! Reaching a8 promotes your Pawn to a Queen, trapping the black King with support from your King on d6.",
          errorHint: "Advance your Pawn from a7 to a8 to promote with checkmate."
        },
        {
          id: "pawn-8",
          difficulty: "Advanced",
          fen: "4k3/8/8/3Pp3/8/8/8/4K3 w - e6 0 1",
          expectedMove: { from: "d5", to: "e6" },
          requireCapture: true,
          targetSquare: "e6",
          instruction: "Black just pushed their Pawn two squares from e7 to e5. Capture it en passant!",
          hint: "Capture diagonally onto the e6 square that Black's Pawn skipped over.",
          explanation: "Well done! En passant lets your d5 Pawn capture the e5 Pawn by moving to e6 immediately.",
          errorHint: "Move your d5 Pawn diagonally to e6 to complete the en passant capture."
        }
      ]
    },
    {
      id: "r",
      name: "Rook",
      symbol: "♜",
      title: "Rook Movement & Tactics",
      summary: "Slides any number of squares in straight lines: up, down, left or right.",
      introduction: "The Rook is a major piece worth five points. It shines on open files and ranks, especially when invading the 7th rank or attacking the back rank.",
      movementExplanation: "A Rook slides any number of empty squares vertically along a file or horizontally along a rank. It cannot jump over other pieces.",
      specialRules: "Special rule: Together with an unmoved King, a Rook takes part in castling, jumping over the King to guard the centre.",
      freePracticeFen: "4k3/8/8/8/3R4/8/8/R3K3 w - - 0 1",
      challenges: [
        {
          id: "rook-1",
          difficulty: "Beginner",
          fen: "4k3/8/8/8/8/8/8/R3K3 w - - 0 1",
          expectedMove: { from: "a1", to: "a8" },
          requireCheck: true,
          targetSquare: "a8",
          instruction: "Slide your Rook straight up the a-file to give check on a8.",
          hint: "Move vertically all the way to the top corner of the a-file.",
          explanation: "Correct! The Rook slides up the open a-file to a8 and attacks the black King along rank 8.",
          errorHint: "Slide your Rook straight up from a1 to a8 to deliver check."
        },
        {
          id: "rook-2",
          difficulty: "Beginner",
          fen: "4k3/8/8/8/R7/8/P7/4K3 w - - 0 1",
          expectedMove: { from: "a4", to: "h4" },
          targetSquare: "h4",
          instruction: "Slide your Rook horizontally across the 4th rank from a4 to h4.",
          hint: "Rooks can travel from one edge of the board to the other along an empty rank.",
          explanation: "Great! Your Rook glided across the 4th rank from a4 to h4.",
          errorHint: "Move the Rook horizontally all the way from a4 to h4."
        },
        {
          id: "rook-3",
          difficulty: "Beginner",
          fen: "4k3/8/8/3n4/8/8/8/3RK3 w - - 0 1",
          expectedMove: { from: "d1", to: "d5" },
          requireCapture: true,
          targetSquare: "d5",
          instruction: "Black left a Knight undefended on d5. Capture it with your Rook.",
          hint: "Look straight up the d-file from d1.",
          explanation: "Nice capture! Your Rook captures the Knight by landing directly on d5.",
          errorHint: "Slide your Rook straight up the d-file to capture the Knight on d5."
        },
        {
          id: "rook-4",
          difficulty: "Intermediate",
          fen: "4k3/ppp1pppp/8/8/8/8/PPP1PPPP/R3K3 w - - 0 1",
          expectedMove: { from: "a1", to: "d1" },
          targetSquare: "d1",
          instruction: "Place your Rook on the only open file where no Pawns stand in its way.",
          hint: "Check which file (a through h) has zero Pawns on it.",
          explanation: "Smart strategy! Moving to d1 places your Rook on the open d-file so it controls the board.",
          errorHint: "Slide your Rook along the 1st rank onto the open d-file (d1)."
        },
        {
          id: "rook-5",
          difficulty: "Intermediate",
          fen: "6k1/pp3ppp/8/8/8/8/PP3PPP/4R1K1 w - - 0 1",
          expectedMove: { from: "e1", to: "e7" },
          targetSquare: "e7",
          instruction: "Invade the 7th rank with your Rook to pressure Black's Pawns from the side.",
          hint: "Send your Rook down the open e-file onto rank 7.",
          explanation: "Strong move! Placing a Rook on the 7th rank attacks enemy Pawns horizontally and limits the opposing King.",
          errorHint: "Slide your Rook from e1 to e7 to reach the 7th rank."
        },
        {
          id: "rook-6",
          difficulty: "Intermediate",
          fen: "4k3/8/8/4n3/2P5/8/8/R3K3 w - - 0 1",
          expectedMove: { from: "a1", to: "a4" },
          targetSquare: "a4",
          instruction: "Black's Knight on e5 attacks your c4 Pawn. Move your Rook to a4 to protect it along the 4th rank.",
          hint: "If your Rook reaches the 4th rank, it defends c4 sideways.",
          explanation: "Well defended! From a4, your Rook guards the c4 Pawn horizontally.",
          errorHint: "Slide your Rook up to a4 so it protects your c4 Pawn along rank 4."
        },
        {
          id: "rook-7",
          difficulty: "Advanced",
          fen: "6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1",
          expectedMove: { from: "d1", to: "d8" },
          requireCheckmate: true,
          targetSquare: "d8",
          instruction: "Black's King is trapped behind its own Pawns. Deliver back-rank checkmate!",
          hint: "Send your Rook all the way to the 8th rank.",
          explanation: "Back-rank checkmate! Rd8# attacks the King while its own Pawns on f7, g7 and h7 block every escape square.",
          errorHint: "Move your Rook to d8 to deliver back-rank checkmate."
        },
        {
          id: "rook-8",
          difficulty: "Advanced",
          fen: "4k2r/8/8/8/8/8/7P/R3K3 w - - 0 1",
          expectedMove: { from: "a1", to: "a8" },
          requireCheck: true,
          targetSquare: "a8",
          instruction: "Use a skewer: check the black King on the 8th rank so you can win the Rook behind it.",
          hint: "Attack the King along rank 8 from the far left corner.",
          explanation: "Great skewer! Ra8+ forces the black King to move, leaving the h8 Rook undefended.",
          errorHint: "Slide your Rook from a1 to a8 to check the King and skewer the h8 Rook."
        }
      ]
    },
    {
      id: "n",
      name: "Knight",
      symbol: "♞",
      title: "Knight Movement & Tactics",
      summary: "Jumps in an L-shape and is the only piece that can jump over others.",
      introduction: "Knights move in a distinctive L-shape and are the only pieces that can leap straight over teammates or opponents. They thrive in the centre and love double attacks (forks).",
      movementExplanation: "A Knight jumps two squares in one straight direction (horizontal or vertical) and then one square at a right angle, forming an L-shape. Every Knight jump lands on the opposite square colour.",
      specialRules: "Special ability: Knights are never blocked by pieces sitting between their start and destination squares.",
      freePracticeFen: "4k3/8/8/8/3N4/8/8/R3K3 w - - 0 1",
      challenges: [
        {
          id: "knight-1",
          difficulty: "Beginner",
          fen: "4k3/8/8/8/3N4/8/P7/4K3 w - - 0 1",
          expectedMove: { from: "d4", to: "f5" },
          targetSquare: "f5",
          instruction: "Jump your Knight in an L-shape from d4 to f5 (two right, one up).",
          hint: "Count two squares to the right from d4 (to f4) and one square up (to f5).",
          explanation: "Correct! From d4, jumping two squares right and one square up lands cleanly on f5.",
          errorHint: "Jump two squares right and one square up, landing on f5."
        },
        {
          id: "knight-2",
          difficulty: "Beginner",
          fen: "4k3/8/8/8/8/8/PPPPPPPP/RN2K3 w - - 0 1",
          expectedMove: { from: "b1", to: "c3" },
          targetSquare: "c3",
          instruction: "Your Pawns stand along rank 2, blocking sliding pieces. Jump your Knight over them to c3.",
          hint: "Only the Knight can jump over Pawns—develop it towards the centre on c3.",
          explanation: "Well done! Knights can leap right over Pawns to reach active central squares like c3.",
          errorHint: "Jump your b1 Knight over the Pawns to c3."
        },
        {
          id: "knight-3",
          difficulty: "Beginner",
          fen: "4k3/8/8/8/4p3/2N5/P7/4K3 w - - 0 1",
          expectedMove: { from: "c3", to: "e4" },
          requireCapture: true,
          targetSquare: "e4",
          instruction: "Capture the black Pawn on e4 with your Knight on c3.",
          hint: "Jump two squares right and one square up from c3.",
          explanation: "Nice capture! A Knight captures only the piece on the square where its L-jump lands.",
          errorHint: "Jump from c3 to e4 to capture the black Pawn."
        },
        {
          id: "knight-4",
          difficulty: "Intermediate",
          fen: "4k3/8/8/8/4N3/8/P7/4K3 w - - 0 1",
          expectedMoves: [
            { from: "e4", to: "f6" },
            { from: "e4", to: "d6" }
          ],
          requireCheck: true,
          instruction: "Jump your Knight from e4 to deliver check to the black King on e8.",
          hint: "Which squares two ranks above e4 are an L-jump away from e8?",
          explanation: "Great check! Both Nf6+ and Nd6+ attack the King on e8 in an L-shape.",
          errorHint: "Jump two squares forward and one square left or right to check the King on e8."
        },
        {
          id: "knight-5",
          difficulty: "Intermediate",
          fen: "4k3/3p4/8/8/N7/8/P7/4K3 w - - 0 1",
          expectedMove: { from: "a4", to: "c5" },
          targetSquare: "c5",
          instruction: "A Knight on the rim is dim! Jump from a4 to c5 to centralize and attack the d7 Pawn.",
          hint: "Move two files towards the centre and one rank forward.",
          explanation: "Smart centralization! On c5, your Knight controls more squares and attacks the Pawn on d7.",
          errorHint: "Jump your Knight from the edge (a4) to c5."
        },
        {
          id: "knight-6",
          difficulty: "Intermediate",
          fen: "r3k3/8/8/1N6/8/8/P7/4K3 w - - 0 1",
          expectedMove: { from: "b5", to: "c7" },
          requireCheck: true,
          targetSquare: "c7",
          instruction: "Execute a Knight fork: attack both the black King on e8 and the Rook on a8 at once!",
          hint: "Look for a square that is an L-jump from both e8 and a8.",
          explanation: "Brilliant fork! Nc7+ checks the King on e8 and attacks the a8 Rook at the same time.",
          errorHint: "Jump from b5 to c7 to fork both the King on e8 and the Rook on a8."
        },
        {
          id: "knight-7",
          difficulty: "Advanced",
          fen: "4k1q1/8/8/3N4/8/8/P7/4K3 w - - 0 1",
          expectedMove: { from: "d5", to: "f6" },
          requireCheck: true,
          targetSquare: "f6",
          instruction: "Deliver a Royal Fork! Jump to attack both Black's King and Queen with one move.",
          hint: "Find the square between e8 and g8 that your Knight can reach in one jump.",
          explanation: "Royal Fork! Nf6+ checks the King on e8 and simultaneously wins the Queen on g8.",
          errorHint: "Jump from d5 to f6 to fork the black King and Queen."
        },
        {
          id: "knight-8",
          difficulty: "Advanced",
          fen: "6rk/6pp/8/6N1/8/8/P7/4K3 w - - 0 1",
          expectedMove: { from: "g5", to: "f7" },
          requireCheckmate: true,
          targetSquare: "f7",
          instruction: "Deliver a classic smothered checkmate! Black's King has nowhere to move.",
          hint: "Because the King is boxed in by its own pieces, a single Knight check on f7 ends the game.",
          explanation: "Smothered checkmate! Nf7# attacks h8 while the Rook and Pawns block every escape square around the King.",
          errorHint: "Jump your Knight from g5 to f7 for smothered checkmate."
        }
      ]
    },
    {
      id: "b",
      name: "Bishop",
      symbol: "♝",
      title: "Bishop Movement & Tactics",
      summary: "Slides diagonally any number of squares and stays on one square colour.",
      introduction: "Each Bishop controls every open diagonal of a single colour—light or dark. Bishops excel on long unobstructed diagonals and can pin or skewer valuable enemy pieces.",
      movementExplanation: "A Bishop slides any number of empty squares diagonally in all four diagonal directions. It can never jump over pieces and always stays on the same colour squares.",
      specialRules: "Remember: A light-squared Bishop can never reach dark squares, and a dark-squared Bishop can never reach light squares.",
      freePracticeFen: "4k3/8/8/8/3B4/8/8/R3K3 w - - 0 1",
      challenges: [
        {
          id: "bishop-1",
          difficulty: "Beginner",
          fen: "4k3/8/8/8/8/8/P7/2B1K3 w - - 0 1",
          expectedMove: { from: "c1", to: "g5" },
          targetSquare: "g5",
          instruction: "Slide your dark-squared Bishop diagonally up to the right from c1 to g5.",
          hint: "Follow the dark diagonal c1–d2–e3–f4–g5.",
          explanation: "Correct! Your Bishop slid along the c1–h6 diagonal to reach g5.",
          errorHint: "Move your Bishop diagonally from c1 to g5."
        },
        {
          id: "bishop-2",
          difficulty: "Beginner",
          fen: "4k3/8/8/8/8/8/P7/4KB2 w - - 0 1",
          expectedMove: { from: "f1", to: "c4" },
          targetSquare: "c4",
          instruction: "Develop your light-squared Bishop to c4, aiming towards the centre.",
          hint: "Follow the light diagonal f1–e2–d3–c4.",
          explanation: "Great! Developing a Bishop to c4 controls central squares and keeps it on light squares.",
          errorHint: "Slide your Bishop diagonally from f1 to c4."
        },
        {
          id: "bishop-3",
          difficulty: "Beginner",
          fen: "4k3/6p1/8/8/8/8/PB6/4K3 w - - 0 1",
          expectedMove: { from: "b2", to: "g7" },
          requireCapture: true,
          targetSquare: "g7",
          instruction: "Capture Black's Pawn on g7 across the long light diagonal.",
          hint: "Look all the way along the a1–h8 diagonal.",
          explanation: "Well spotted! Long-range Bishops can strike targets from across the entire board.",
          errorHint: "Slide your Bishop diagonally from b2 to g7 to capture the Pawn."
        },
        {
          id: "bishop-4",
          difficulty: "Intermediate",
          fen: "4k3/3r4/8/8/B7/8/P7/4K3 w - - 0 1",
          expectedMove: { from: "a4", to: "b5" },
          targetSquare: "b5",
          instruction: "Pin Black's Rook to its King! Move your Bishop so the Rook cannot safely move aside.",
          hint: "Find a square on the b5–e8 diagonal that attacks the Rook on d7 with the King behind it.",
          explanation: "Great pin! On b5, your Bishop pins the d7 Rook against the e8 King.",
          errorHint: "Move your Bishop from a4 to b5 to pin the d7 Rook to the King."
        },
        {
          id: "bishop-5",
          difficulty: "Intermediate",
          fen: "4k3/8/8/8/8/8/P7/4KB2 w - - 0 1",
          expectedMove: { from: "f1", to: "b5" },
          requireCheck: true,
          targetSquare: "b5",
          instruction: "Slide your Bishop to deliver check to the black King on e8.",
          hint: "Look along the a4–e8 diagonal leading to Black's King.",
          explanation: "Correct! Bb5+ puts the black King in check along the b5–e8 diagonal.",
          errorHint: "Move your Bishop from f1 to b5 to check the King on e8."
        },
        {
          id: "bishop-6",
          difficulty: "Intermediate",
          fen: "6k1/8/4n3/8/8/8/BP6/4K3 w - - 0 1",
          expectedMove: { from: "a2", to: "e6" },
          requireCapture: true,
          requireCheck: true,
          targetSquare: "e6",
          instruction: "Capture the undefended black Knight on e6 with check along the a2–g8 diagonal.",
          hint: "Sweep diagonally from a2 to e6 so you win the Knight and check Black's King on g8 at the same time.",
          explanation: "Sharp capture! Bxe6+ sweeps along the a2–g8 diagonal to win the undefended Knight cleanly while checking the g8 King, with no recapture possible.",
          errorHint: "Capture the Knight on e6 with your a2 Bishop to win it with check."
        },
        {
          id: "bishop-7",
          difficulty: "Advanced",
          fen: "7q/6k1/8/8/8/8/P4B2/4K3 w - - 0 1",
          expectedMove: { from: "f2", to: "d4" },
          requireCheck: true,
          targetSquare: "d4",
          instruction: "Skewer the black King and Queen! Check the King on g7 from a safe square so you win the Queen behind it.",
          hint: "Move your Bishop onto the long a1–h8 diagonal to give check from d4, out of the black King's reach.",
          explanation: "Winning skewer! Bd4+ checks the g7 King from safely out of reach and forces it to move, letting your Bishop capture the h8 Queen next turn (Bxh8).",
          errorHint: "Slide your Bishop from f2 to d4 to check the King and safely skewer the h8 Queen."
        },
        {
          id: "bishop-8",
          difficulty: "Advanced",
          fen: "6bk/6pn/6K1/8/3B4/8/8/8 w - - 0 1",
          expectedMove: { from: "d4", to: "g7" },
          requireCapture: true,
          requireCheckmate: true,
          targetSquare: "g7",
          instruction: "Deliver checkmate with your Bishop! Capture the g7 Pawn while your King guards the escape squares.",
          hint: "Your King on g6 protects g7 and blocks h7. Strike diagonally on g7.",
          explanation: "Checkmate! Bxg7# wins immediately because your King protects the Bishop and Black's pieces block its own King.",
          errorHint: "Capture the g7 Pawn with your d4 Bishop for checkmate."
        }
      ]
    },
    {
      id: "q",
      name: "Queen",
      symbol: "♛",
      title: "Queen Movement & Tactics",
      summary: "Combines rook and bishop: the most powerful piece on the board.",
      introduction: "The Queen is the strongest piece in chess, combining the straight-line reach of a Rook with the diagonal power of a Bishop. Protect her from lesser pieces while coordinating deadly attacks.",
      movementExplanation: "A Queen slides any number of empty squares horizontally, vertically or diagonally. She cannot jump over other pieces.",
      specialRules: "Tip: Because the Queen is worth nine points, avoid sending her out recklessly into guarded enemy territory.",
      freePracticeFen: "4k3/8/8/8/3Q4/8/8/R3K3 w - - 0 1",
      challenges: [
        {
          id: "queen-1",
          difficulty: "Beginner",
          fen: "6k1/8/8/8/8/8/P7/3QK3 w - - 0 1",
          expectedMove: { from: "d1", to: "d6" },
          targetSquare: "d6",
          instruction: "Move your Queen straight up the d-file (like a Rook) from d1 to d6.",
          hint: "Slide five squares vertically up the d-file without putting your Queen next to the enemy King.",
          explanation: "Correct! Like a Rook, the Queen slides straight along the d-file to control d6 safely.",
          errorHint: "Slide your Queen straight up from d1 to d6."
        },
        {
          id: "queen-2",
          difficulty: "Beginner",
          fen: "4k3/8/8/8/8/8/P7/3QK3 w - - 0 1",
          expectedMove: { from: "d1", to: "h5" },
          requireCheck: true,
          targetSquare: "h5",
          instruction: "Move your Queen diagonally (like a Bishop) from d1 to h5 to give check.",
          hint: "Follow the d1–h5 diagonal to attack the King on e8.",
          explanation: "Great! From h5, your Queen attacks the e8 King diagonally along h5–e8.",
          errorHint: "Slide your Queen diagonally from d1 to h5 to check the King."
        },
        {
          id: "queen-3",
          difficulty: "Beginner",
          fen: "4k3/6n1/8/8/3Q4/8/P7/4K3 w - - 0 1",
          expectedMove: { from: "d4", to: "g7" },
          requireCapture: true,
          targetSquare: "g7",
          instruction: "Capture the undefended black Knight on g7 along the diagonal.",
          hint: "Look diagonally up and right from d4.",
          explanation: "Nice capture! Your Queen glides diagonally from d4 to g7 and captures the Knight.",
          errorHint: "Move your Queen diagonally from d4 to g7 to capture the Knight."
        },
        {
          id: "queen-4",
          difficulty: "Intermediate",
          fen: "3k3r/8/8/8/6Q1/8/7P/4K3 w - - 0 1",
          expectedMove: { from: "g4", to: "d4" },
          requireCheck: true,
          targetSquare: "d4",
          instruction: "Use a safe Queen fork: check the King on d8 and attack the Rook on h8 at the same time!",
          hint: "Slide across rank 4 to align vertically with d8 and diagonally with h8—without landing on the 8th rank or h-file.",
          explanation: "Strong fork! Qd4+ checks Black's King straight along the d-file while safely attacking the h8 Rook diagonally, winning the Rook next move.",
          errorHint: "Move your Queen from g4 to d4 to safely fork the d8 King and h8 Rook."
        },
        {
          id: "queen-5",
          difficulty: "Intermediate",
          fen: "4k3/8/8/8/3r4/8/P7/3QK3 w - - 0 1",
          expectedMove: { from: "d1", to: "d4" },
          requireCapture: true,
          targetSquare: "d4",
          instruction: "Black's Rook on d4 is undefended. Capture it with your Queen.",
          hint: "Look straight up the d-file.",
          explanation: "Clean capture! Removing undefended Rooks gives you a decisive advantage.",
          errorHint: "Capture the Rook on d4 with your Queen."
        },
        {
          id: "queen-6",
          difficulty: "Intermediate",
          fen: "7k/7p/5K2/8/8/8/4Q3/8 w - - 0 1",
          expectedMove: { from: "e2", to: "e8" },
          requireCheckmate: true,
          targetSquare: "e8",
          instruction: "Deliver checkmate in one move! Your King on f6 already guards g7.",
          hint: "Send your Queen up to the 8th rank so the black King cannot move left.",
          explanation: "Checkmate! Qe8# controls the 8th rank while your King on f6 takes away g7 and Black's h7 Pawn blocks h7.",
          errorHint: "Move your Queen from e2 to e8 for checkmate."
        },
        {
          id: "queen-7",
          difficulty: "Advanced",
          fen: "r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4",
          expectedMove: { from: "h5", to: "f7" },
          requireCapture: true,
          requireCheckmate: true,
          targetSquare: "f7",
          instruction: "Complete the famous Scholar's Mate! Your Bishop on c4 supports your Queen.",
          hint: "Look at the weak f7 Pawn guarded only by Black's King.",
          explanation: "Scholar's Mate (Qxf7#)! The Queen is protected by the Bishop on c4, leaving the King no escape.",
          errorHint: "Capture the f7 Pawn with your Queen for checkmate."
        },
        {
          id: "queen-8",
          difficulty: "Advanced",
          fen: "6rk/6pp/8/6N1/8/3Q4/8/6K1 w - - 0 1",
          expectedMove: { from: "d3", to: "h7" },
          requireCapture: true,
          requireCheckmate: true,
          targetSquare: "h7",
          instruction: "Coordinate Queen and Knight to deliver checkmate on h7!",
          hint: "Your Knight on g5 protects h7—strike directly next to Black's King.",
          explanation: "Checkmate! Qxh7# succeeds because the g5 Knight guards the Queen and Black's own pieces block every exit.",
          errorHint: "Capture on h7 with your Queen while your g5 Knight protects her."
        }
      ]
    },
    {
      id: "k",
      name: "King",
      symbol: "♚",
      title: "King Movement & Tactics",
      summary: "Moves one square in any direction. Protect it: checkmate ends the game.",
      introduction: "The King is the most important piece on the board. Although it moves only one square at a time, keeping it safe—and using it actively in endgames—is essential.",
      movementExplanation: "The King moves exactly one square in any direction: horizontally, vertically or diagonally. A King may never move onto a square attacked by an opponent's piece.",
      specialRules: "Special rule: Castling lets an unmoved King move two squares towards an unmoved Rook while the Rook jumps over—provided no pieces sit between them and the King is not in, passing through, or landing in check.",
      freePracticeFen: "4k3/8/8/8/3K4/8/8/R7 w - - 0 1",
      challenges: [
        {
          id: "king-1",
          difficulty: "Beginner",
          fen: "4k3/8/8/8/3K4/8/P7/8 w - - 0 1",
          from: "d4",
          to: "e5",
          expectedMove: { from: "d4", to: "e5" },
          forbidCheck: true,
          targetSquare: "e5",
          instruction: "Move your King one square diagonally from d4 to e5.",
          hint: "Step one square up and one square to the right.",
          success: "Correct! The King can move one square diagonally.",
          explanation: "Correct! The King can move one square diagonally.",
          errorHint: "Not quite. Move your King one square diagonally from d4 to e5."
        },
        {
          id: "king-2",
          difficulty: "Beginner",
          fen: "4k3/8/8/8/3K4/8/P7/8 w - - 0 1",
          from: "d4",
          to: "c4",
          expectedMove: { from: "d4", to: "c4" },
          forbidCheck: true,
          targetSquare: "c4",
          instruction: "Move your King one square to the left, from d4 to c4.",
          hint: "Step one square left along the 4th rank.",
          success: "Well done! The King can move one square horizontally.",
          explanation: "Well done! The King can move one square horizontally.",
          errorHint: "Not quite. Move your King one square to the left from d4 to c4."
        },
        {
          id: "king-3",
          difficulty: "Beginner",
          fen: "k3r3/8/8/8/3K4/8/P7/8 w - - 0 1",
          from: "d4",
          to: "c4",
          expectedMove: { from: "d4", to: "c4" },
          forbidCheck: true,
          targetSquare: "c4",
          instruction: "The black Rook controls the e-file. Move your King safely from d4 to c4.",
          hint: "Notice that e5, e4 and e3 are all attacked by the Rook on e8.",
          success: "Correct! You avoided the Rook's attack. A King must never move onto an attacked square.",
          explanation: "Correct! You avoided the Rook's attack. A King must never move onto an attacked square.",
          errorHint: "Not quite. Avoid the e-file and move your King safely to c4."
        },
        {
          id: "king-4",
          difficulty: "Intermediate",
          fen: "8/8/4k3/8/3K4/8/P7/8 w - - 0 1",
          from: "d4",
          to: "c4",
          expectedMove: { from: "d4", to: "c4" },
          forbidCheck: true,
          targetSquare: "c4",
          instruction: "The black King is on e6. Move your King from d4 to c4, staying away from the enemy King.",
          hint: "Kings can never stand on adjacent squares—choose c4 on the left.",
          success: "Excellent! Kings cannot move onto adjacent squares because each King attacks the squares around it.",
          explanation: "Excellent! Kings cannot move onto adjacent squares because each King attacks the squares around it.",
          errorHint: "Not quite. Move your King from d4 to c4, away from the black King."
        },
        {
          id: "king-5",
          difficulty: "Intermediate",
          fen: "4k3/8/8/8/3Kr3/8/P7/8 w - - 0 1",
          expectedMove: { from: "d4", to: "e4" },
          requireCapture: true,
          forbidCheck: true,
          targetSquare: "e4",
          instruction: "Black's Rook is giving check on e4, and nothing defends it! Capture the Rook with your King.",
          hint: "A King can escape check by capturing an undefended attacker right next to it.",
          explanation: "Great defence! Capturing an undefended checking piece on e4 immediately resolves check.",
          errorHint: "Capture the undefended black Rook on e4 with your King."
        },
        {
          id: "king-6",
          difficulty: "Intermediate",
          fen: "r3k2r/8/8/8/8/8/PPPPPPPP/R3K2R w KQkq - 0 1",
          expectedMove: { from: "e1", to: "g1" },
          forbidCheck: true,
          targetSquare: "g1",
          instruction: "Castle kingside to tuck your King away safely and activate your h1 Rook.",
          hint: "Select your King on e1 and move it two squares towards the h1 Rook (g1).",
          explanation: "Well castled! Moving e1 to g1 brings the King to safety and activates the Rook on f1.",
          errorHint: "Castle kingside by moving your King two squares from e1 to g1."
        },
        {
          id: "king-7",
          difficulty: "Advanced",
          fen: "8/4k3/8/8/4K3/4P3/8/8 w - - 0 1",
          expectedMove: { from: "e4", to: "e5" },
          forbidCheck: true,
          targetSquare: "e5",
          instruction: "Take direct opposition! Advance your King in front of your Pawn to face the black King.",
          hint: "Step directly ahead to e5, leaving one square between the two Kings.",
          explanation: "Masterful endgame play! Moving to e5 claims the opposition, helping your e-Pawn advance towards promotion.",
          errorHint: "Step straight forward to e5 to take the opposition."
        },
        {
          id: "king-8",
          difficulty: "Advanced",
          fen: "1k6/8/8/8/8/3P4/4K2r/8 w - - 0 1",
          expectedMove: { from: "e2", to: "e3" },
          forbidCheck: true,
          targetSquare: "e3",
          instruction: "Black's Rook checks your King on the 2nd rank while threatening your Pawn. Step out of check while keeping d3 defended.",
          hint: "Moving down to rank 1 abandons your d3 Pawn—step forward instead.",
          explanation: "Smart choice! Moving to e3 escapes check and keeps your passed Pawn on d3 protected.",
          errorHint: "Step forward to e3 so you escape check and keep protecting your d3 Pawn."
        }
      ]
    }
  ];

  var PIECES = LESSONS_DATA.map(function (piece) {
    return [piece.id, piece.symbol, piece.name, piece.summary];
  });

  var KING_CHALLENGES = LESSONS_DATA.filter(function (piece) {
    return piece.id === "k";
  })[0].challenges.slice(0, 4);

  window.LearnChess = window.LearnChess || {};
  window.LearnChess.LESSONS_DATA = LESSONS_DATA;
  window.LearnChess.PIECES = PIECES;
  window.LearnChess.KING_CHALLENGES = KING_CHALLENGES;
})();
