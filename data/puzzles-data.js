(function () {
  "use strict";

  window.LearnChess = window.LearnChess || {};

  var PUZZLES = [
    {
      id: "fools-mate",
      title: "Fool's Mate",
      difficulty: "Beginner",
      fen: "rnbqkbnr/pppp1ppp/8/8/6P1/5P2/PPPPP2P/RNBQKBNR b KQkq - 0 2",
      side: "Black",
      from: "d8",
      to: "h4",
      san: "Qh4#",
      expectedMove: {
        from: "d8",
        to: "h4",
        san: "Qh4#"
      },
      requireCheckmate: true,
      instruction: "Find checkmate in one move for Black. Select a piece, then choose its target square.",
      hint: "Look at the open diagonal leading straight to White's king. Which long-range piece can attack along e1\u2013h4?",
      success: "Correct! Qh4# is checkmate.",
      explanation: "Black's queen moves to h4 to deliver checkmate. White's weakened king position leaves no legal escape.",
      errorHint: "That move does not solve the puzzle. Look for a queen move delivering immediate checkmate. Click Retry to try again."
    },
    {
      id: "queen-and-king-checkmate",
      title: "Queen and King Checkmate",
      difficulty: "Beginner",
      fen: "7k/6pp/5K2/8/8/8/8/6Q1 w - - 0 1",
      side: "White",
      from: "g1",
      to: "g7",
      san: "Qxg7#",
      expectedMove: {
        from: "g1",
        to: "g7",
        san: "Qxg7#"
      },
      requireCheckmate: true,
      requireCapture: true,
      instruction: "Find checkmate in one move for White. Select a piece, then choose its target square.",
      hint: "Your king on f6 guards the square right in front of Black's king. Can your queen capture a defending pawn there with checkmate?",
      success: "Correct! Qxg7# is checkmate.",
      explanation: "The queen captures the pawn on g7 and delivers checkmate, supported by the white king.",
      errorHint: "That move does not solve the puzzle. Look for a capture with your queen that leaves Black's king no escape. Click Retry to try again."
    },
    {
      id: "queen-checkmate",
      title: "Queen Checkmate",
      difficulty: "Beginner",
      fen: "7k/8/5K2/8/8/8/6Q1/8 w - - 0 1",
      side: "White",
      from: "g2",
      to: "g7",
      san: "Qg7#",
      expectedMove: {
        from: "g2",
        to: "g7",
        san: "Qg7#"
      },
      requireCheckmate: true,
      instruction: "Find checkmate in one move for White. Select a piece, then choose its target square.",
      hint: "Your king on f6 already covers escape squares near Black's king. Bring your queen right up beside the black king so it cannot capture or escape.",
      success: "Correct! Qg7# is checkmate.",
      explanation: "The queen moves to g7 to checkmate the black king, supported by the white king.",
      errorHint: "That move does not solve the puzzle. Bring your queen beside the black king with your own king guarding it. Click Retry to try again."
    }
  ];

  window.LearnChess.PUZZLES = PUZZLES;
})();
