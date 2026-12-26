// My repertoire. Each line: one move per row, "SAN reason", then "= plan" in two sentences.
// `after: [lineId, n]` reuses the first n half-moves of an earlier line.
const raw = [
{ id: 'london', name: 'London System', side: 'w', lines: [
{ id: 'london-main', name: 'Main line with ...c5', text: `
d4 Take the centre with a pawn the queen already protects.
d5 Black stops you from playing e4 for free.
Bf4 Bring the bishop out before e3 would shut it in.
Nf6 Black develops and watches e4.
e3 Support d4 and open the light-squared bishop.
c5 Black challenges d4 from the side.
c3 Reinforce d4 so it can be held with a pawn.
Nc6 Black piles up on d4.
Nd2 Develop here first to keep f3 free for the other knight.
e6 Black frees the dark-squared bishop.
Ngf3 Complete the triangle of support around d4 and e5.
Bd6 Black offers to trade your strongest bishop.
Bg3 Let Black take on g3 if they like, since hxg3 opens your rook's file.
O-O Black castles.
Bd3 Point the bishop at h7, where Black's king now lives.
b6 Black prepares to develop the last bishop to b7.
Ne5 Plant the knight on its best square and build an attack.
Bb7 Black finishes developing.
O-O Castle before pushing, because f4 at once loosens e3.
= Support the e5 knight with f4, then bring the queen to f3 or h5 to attack h7. If Black trades on e5, recapture with a pawn and drive the f6 knight away.` },
{ id: 'london-qb6', name: 'Early ...c5 and ...Qb6', after: ['london-main', 7], text: `
Qb6 Black goes after b2, which your bishop left behind.
Qb3 Meet the queen head on, as a trade would open the a-file for you.
c4 Black gains space and pushes your queen back.
Qc2 Step back and keep the pawn chain under your eye.
Nc6 Black continues developing.
b3 Break up the c4 pawn before it cramps you.
cxb3 Black trades it off.
axb3 Open the a-file for your rook.
g6 Black prepares ...Bf5 with a pawn behind it.
b4 Gain space and threaten to chase the knight.
Bf5 Black hits the queen.
Qa4 Move with purpose and pin down the queenside.
Bg7 Black gets ready to castle.
Nd2 Develop and cover b3 and c4.
O-O Black castles.
b5 Kick the knight away from the centre.
= Finish with Ngf3, Be2 and castling, keeping the a7 pawn under pressure. Trade queens happily, because your rook and pawns are better placed on the queenside.` },
{ id: 'london-exchange', name: '...c5 with an early trade', after: ['london-main', 7], text: `
cxd4 Black releases the tension.
exd4 Recapture toward the centre and open the e-file.
Nc6 Black develops and looks at d4.
Bd3 Take the diagonal before Black's bishop does.
Bg4 Black develops with a threat to pin.
Qb3 Attack b7 now that the bishop has left it.
Qd7 Black guards b7.
Nd2 Develop and prepare to bring the other knight to f3.
e6 Black opens the last bishop.
Ngf3 Finish the kingside pieces.
Bd6 Black offers a bishop trade.
Bxd6 Trade, since Black's dark squares lose their guard.
Qxd6 Black recaptures.
O-O Castle and take aim at e5.
= Put a rook on e1 and a knight on e5, where no pawn can chase it. Then use the queen and d3 bishop against Black's king.` },
{ id: 'london-first-c5', name: '1...c5 at once', after: ['london-main', 1], text: `
c5 Black attacks d4 on move one.
e3 Hold d4 and keep your usual setup.
cxd4 Black trades a side pawn for a centre pawn.
exd4 Recapture and free the bishop on c1.
d5 Black fixes the centre.
Bf4 Take the London diagonal.
Nc6 Black attacks d4.
c3 Make d4 solid.
Nf6 Black develops.
Bd3 Stop ...Bf5 and aim at h7.
g6 Black blunts that bishop and offers ...Bf5 again.
Nf3 Develop and control e5.
Bg7 Black fianchettoes.
h3 Take g4 away and keep a square on h2 for the bishop.
O-O Black castles.
O-O Castle with an easy position.
= Play Re1, Nbd2 and Ne5 to use the open e-file. Meet a queenside pawn advance by trading a pair of pieces and keeping the e5 square.` },
{ id: 'london-c5-qb6', name: '...Qb6 grabbing on b2', after: ['london-main', 1], text: `
Nf6 Black keeps the centre flexible.
Bf4 Stick to your setup.
c5 Black hits d4 straight away.
e3 Protect d4.
Qb6 Black eyes b2 before you have played c3.
Nf3 Ignore the threat, because taking on b2 costs Black time.
Qxb2 Black grabs the pawn.
Nbd2 Develop and shut the queen's way back to a5 and b4.
Qc3 Black looks for a way out.
Bd3 Bring another piece out while the queen wanders.
cxd4 Black trades.
exd4 Open the e-file for your rook.
e6 Black needs to develop.
O-O You have four pieces out and Black has a lonely queen.
= Open lines quickly with Rb1, Re1 and c4 while Black is undeveloped. Look every move for a chance to chase the queen with gain of time.` },
{ id: 'london-c5-qb6-calm', name: '...Qb6 without grabbing', after: ['london-c5-qb6', 7], text: `
d6 Black supports the centre and declines the pawn.
dxc5 Bring the queen to an exposed square.
Qxc5 Black recaptures.
Nc3 Develop and prepare e4.
g6 Black plans a fianchetto.
e4 Take the centre now that the queen cannot attack d4.
Bg7 Black takes the long diagonal.
h3 Keep Black's pieces off g4.
O-O Black castles.
Bd3 Develop and support e4.
= Castle, then play Qd2 and Bh6 to trade the bishop that guards Black's king. Use Be3 or Nd5 to gain time on the queen whenever it helps.` },
{ id: 'london-kings-indian', name: "King's Indian with ...c5", after: ['london-c5-qb6', 3], text: `
g6 Black plans to place a bishop on g7.
e3 Support d4 and let the other bishop out.
Bg7 Black aims down the long diagonal at your centre.
Nf3 Add another guard to d4 and e5.
O-O Black castles.
h3 Make a hiding place on h2 in case ...Nh5 chases your bishop.
d6 Black takes e5 away from your pieces.
Be2 Choose the modest square, since g6 blunts a bishop on d3.
c5 Black starts to pressure d4.
c3 Build a pawn wall that shuts Black's g7 bishop out.
Nc6 Black adds more pressure to d4.
O-O Your king is safe and d4 is rock solid.
b6 Black prepares ...Bb7.
Nbd2 Bring the last knight out and support e4.
Bb7 Black finishes developing.
a4 Gain queenside space and prepare a5.
= Push a5 to open the queenside, where your rook already stands. Keep d4 firmly held so Black's g7 bishop has nothing to bite on.` },
{ id: 'london-kid-e5', name: "King's Indian with ...e5", after: ['london-kings-indian', 11], text: `
Nbd7 Black prepares ...e5.
O-O Castle before the centre opens.
Qe8 Black puts the queen behind the e-pawn.
c4 Take space, since d4 is no longer under attack from c5.
e5 Black breaks with an attack on your bishop.
Bh2 Drop back to the square h3 prepared.
Qe7 Black connects the pieces.
Nc3 Develop and watch d5 and e4.
= Play for c5 to break open Black's d6 pawn and your h2 bishop's diagonal. Rooks belong on c1 and d1 behind that push.` },
{ id: 'london-g6-d5', name: '...g6 with ...d5', after: ['london-main', 5], text: `
g6 Black prepares a fianchetto with the centre already blocked.
Nf3 Develop and guard e5.
Bg7 Black takes the long diagonal.
h3 Save your bishop from ...Nh5.
O-O Black castles.
Be2 Develop quietly, as g6 closes the d3 diagonal.
c5 Black attacks d4.
c3 Support d4 with a pawn.
Nc6 Black adds pressure.
O-O Castle and keep everything protected.
Qb6 Black looks at b2.
Qb3 Offer a trade that would open your a-file.
= If queens come off, recapture with the a-pawn and use the a-file. Otherwise play Nbd2 and Ne5 to trade Black's active pieces.` },
{ id: 'london-bf5', name: 'Black copies with 2...Bf5', after: ['london-main', 3], text: `
Bf5 Black also brings the bishop out early.
e3 Open the f1 bishop and hold d4.
e6 Black builds the same structure.
c4 Switch plans, since Black's bishop no longer protects b7.
c6 Black supports d5.
Nc3 Put more pressure on d5.
Nf6 Black defends the centre with a developing move.
Qb3 Attack b7, the pawn the bishop abandoned.
Qb6 Black covers b7 by offering a queen trade.
c5 Gain space and make Black decide about the queens.
Qxb3 Black trades before the queen is pushed back.
axb3 Doubled pawns are fine here, because you get an open a-file.
Nbd7 Black develops.
b4 Prepare the break that makes your extra b-pawn useful.
a6 Black tries to hold you back.
b5 Break anyway, because the a6 pawn is pinned to the rook on a8.
= Keep pushing on b5 until Black's queenside pawns fall apart. Your a1 rook does the work, so leave it there and develop with Nf3 and Be2.` },
{ id: 'london-bf5-late', name: '3...Bf5', after: ['london-main', 5], text: `
Bf5 Black develops the bishop outside the pawns.
c4 Challenge d5 now that the bishop has left b7.
dxc4 Black takes.
Nc3 Develop first, because the c4 pawn will wait.
e6 Black opens the other bishop.
Bxc4 Win the pawn back with a good bishop.
Bd6 Black offers a trade.
Nge2 Support f4 and keep the f-pawn free.
O-O Black castles.
O-O Castle with more central pawns than Black.
= Prepare e4 with f3 or Ng3 to gain time on the f5 bishop. If Black trades on f4, take back with the knight and keep an eye on d5 and e6.` },
{ id: 'london-bd6', name: 'Solid ...e6 and ...Bd6', after: ['london-main', 5], text: `
e6 Black builds a compact centre.
Nf3 Take hold of e5 before Black can contest it.
Bd6 Black offers a bishop trade.
Bg3 Keep the tension and invite Black to open your h-file.
O-O Black castles.
Bd3 Aim at h7 now that Black's king has committed.
b6 Black looks for a diagonal for the light bishop.
Nbd2 Back up the f3 knight so it can jump to e5.
Bb7 Black completes the queenside setup.
Ne5 Use the outpost and clear the way for f4.
c5 Black hits back in the centre.
c3 Hold d4 firmly so the e5 knight keeps its support.
Nc6 Black attacks the outpost.
O-O Castle, reaching the same position as the main line.
= Support the e5 knight with f4, then bring the queen to f3 or h5. Do not rush, because Black has no easy way to remove that knight.` },
{ id: 'london-bd6-trade', name: '...Bd6 and ...Bxg3', after: ['london-bd6', 9], text: `
Bxg3 Black trades bishops.
hxg3 Take toward the centre and open the h-file for your rook.
Nbd7 Black develops and covers e5.
Nbd2 Develop and keep e4 in reserve.
c5 Black attacks d4.
c3 Support d4.
Qe7 Black prepares ...e5.
Ne5 Step in first and stop that break.
O-O Black castles into your open file.
Bd3 Line up on h7 together with the h1 rook.
= Leave your king in the middle for now and bring the queen to h5 or f3. The threat on h7 forces Black to weaken the king.` },
{ id: 'london-dutch', name: 'Dutch with ...e6', after: ['london-main', 1], text: `
f5 Black grabs e4 but loosens the king.
Bf4 Your normal bishop square works well here too.
Nf6 Black controls e4.
e3 Support d4 and open the f1 bishop.
e6 Black plans a solid kingside.
Nf3 Head for e5, the hole that ...f5 leaves behind.
Be7 Black prepares to castle.
h3 Keep a retreat square for the bishop.
O-O Black castles.
Be2 Develop without blocking the queen's view.
d6 Black covers e5.
O-O Castle.
Qe8 Black swings the queen toward the kingside.
c4 Take space where Black is not playing.
Ne4 Black occupies e4.
Nc3 Challenge that knight at once.
= Trade the e4 knight, then expand with c5 or d5 against e6. Keep your kingside pawns at home so Black's attack has no target.` },
{ id: 'london-dutch-g6', name: 'Dutch with ...g6', after: ['london-dutch', 5], text: `
g6 Black chooses the Leningrad setup.
Nf3 Develop and watch e5.
Bg7 Black takes the long diagonal.
c4 Claim space and make d5 available.
O-O Black castles.
Nc3 Develop and cover e4 and d5.
d6 Black prepares ...e5.
h3 Protect your bishop from ...Nh5.
Nc6 Black supports ...e5 again.
Be2 Get ready to castle.
Ne4 Black tries to trade pieces.
O-O Castle, since a trade on c3 only strengthens your centre.
Nxc3 Black trades.
bxc3 Recapture toward the centre and open the b-file.
= Put a rook on b1 and press b7, then push c5. The strong d4 pawn keeps Black's g7 bishop quiet.` },
{ id: 'london-queens-indian', name: '...e6 and ...b6', after: ['london-c5-qb6', 3], text: `
e6 Black stays flexible.
e3 Build the usual centre.
b6 Black prepares to control e4 from b7.
Nf3 Develop and guard e5.
Bb7 Black takes the diagonal.
h3 Keep the bishop safe from ...Nh5.
Be7 Black prepares to castle.
Bd3 Fight for e4 and point at h7.
O-O Black castles.
O-O Castle as well.
c5 Black hits d4.
c3 Support d4 with a pawn.
d6 Black covers e5.
Nbd2 Finish developing and prepare e4.
= Play Qe2 and Rfe1, then push e4 to open the d3 bishop. Your bishop belongs on h2, where nothing can chase it.` },
]},
{ id: 'caro-kann', name: 'Caro-Kann Defence', side: 'b', lines: [
{ id: 'caro-classical', name: '3.Nc3 with h4', text: `
e4 White takes the centre.
c6 Prepare ...d5 so that a pawn can recapture there.
d4 White builds the ideal pawn pair.
d5 Hit e4 straight away.
Nc3 White defends e4.
dxe4 Release the tension and give your bishop an open diagonal.
Nxe4 White recaptures with an active knight.
Bf5 Develop with an attack on the knight, before playing ...e6.
Ng3 White moves away and hits your bishop.
Bg6 Keep the bishop on its strong diagonal.
h4 White threatens to trap the bishop with h5.
h6 Make a retreat square on h7.
Nf3 White develops with ideas of Ne5.
Nd7 Take e5 away from White's knight.
h5 White gains space on the kingside.
Bh7 Drop back, as the bishop still controls d3.
Bd3 White offers to trade your active bishop.
Bxd3 Accept, since the trade eases your slightly cramped game.
Qxd3 White recaptures with development.
e6 Open the other bishop and close the position up.
Bd2 White prepares to castle long.
Ngf6 Bring out the last knight and watch e4 and d5.
O-O-O White castles queenside.
Be7 Prepare to castle with a position that has no weak points.
Kb1 White tucks the king away.
O-O Castle, because the h5 pawn blocks White's own attack.
= Break with ...c5 to open lines toward White's king. If White pushes g4, trade pieces on g4 or answer in the centre at once.` },
{ id: 'caro-classical-nd2', name: '3.Nd2 or quiet Nf3', after: ['caro-classical', 4], text: `
Nd2 White defends e4 while keeping c3 free.
dxe4 Take, exactly as against 3.Nc3.
Nxe4 White recaptures and reaches the same position.
Bf5 Attack the knight before playing ...e6.
Ng3 White hits the bishop.
Bg6 Hold the diagonal.
Nf3 White develops without h4.
Nd7 Cover e5.
Bd3 White offers a trade.
e6 Let White take on g6, since that opens your h-file.
O-O White castles.
Ngf6 Develop the last knight.
c4 White gains space.
Bd6 Put the bishop on an active square facing the king.
Bxg6 White trades.
hxg6 Recapture toward the centre and open the h-file.
b3 White prepares Bb2.
O-O Castle with a compact, healthy position.
= Prepare ...c5 or ...e5 with ...Qc7 and rooks on d8 and e8. Trading a pair of minor pieces helps you, as White has more space.` },
{ id: 'caro-classical-bc4', name: '3.Nc3 with Bc4', after: ['caro-classical', 10], text: `
Bc4 White aims at e6 and f7.
e6 Shut the bishop's diagonal.
N1e2 White plans to land a knight on f4.
Nf6 Develop toward the king.
Nf4 White threatens to take on g6 or e6.
Bd6 Challenge the f4 knight.
h4 White threatens h5.
Qc7 Attack f4 and clear the way to castle long.
Qf3 White defends.
Nbd7 Finish development and support f6.
Nxg6 White takes the bishop pair.
hxg6 Open the h-file against White's advanced pawn.
Ne4 White wants to trade on d6.
Nxe4 Trade first and pull the queen forward.
Qxe4 White recaptures.
Nf6 Develop with an attack on the queen.
Qf3 White retreats.
O-O-O Castle on the side where your rooks take over at once.
= Press the h4 pawn and the d4 pawn with your rooks. Push ...c5 or ...e5 once White's king chooses a side.` },
{ id: 'caro-advance', name: 'Advance, quiet Nf3', after: ['caro-classical', 4], text: `
e5 White gains space and closes the centre.
Bf5 Put the bishop outside the chain before playing ...e6.
Nf3 White develops calmly.
e6 Lock in a sturdy centre now that the bishop is out.
Be2 White prepares to castle.
c5 Attack d4, the base of White's pawn chain.
Be3 White props up d4.
cxd4 Trade to open the c-file and remove a defender of e5.
Nxd4 White recaptures and looks at your bishop.
Ne7 Protect the bishop so that a trade on f5 brings your knight to a great square.
O-O White castles.
Nbc6 Press on d4 and e5 with your last knight.
Bb5 White pins the knight.
a6 Ask the bishop to decide.
Bxc6+ White gives up the bishop pair.
bxc6 Take back and strengthen d5.
c4 White strikes before you are developed.
Qd7 Connect the pieces and keep everything guarded.
= Finish with ...Bg6 or ...Ng6, ...Be7 and castling, and target e5. Your bishops grow stronger as the position opens, so be patient.` },
{ id: 'caro-advance-nc3', name: 'Advance, 4.Nc3 and g4', after: ['caro-advance', 6], text: `
Nc3 White prepares a pawn charge.
e6 Keep the same sturdy setup.
g4 White chases the bishop.
Bg6 Step back, since those pawns leave holes behind.
Nge2 White heads for f4.
c5 Hit the centre while White's king is still there.
h4 White threatens to trap the bishop.
h5 Stop the pawns in their tracks.
Nf4 White attacks g6 and h5.
Bh7 Keep the bishop, even at the cost of a pawn.
Nxh5 White takes it.
Nc6 Develop with pressure on d4.
dxc5 White gives up the centre.
Bxc5 Recapture with a developing move and look at f2.
= Attack e5 with ...Nge7 and ...Qc7, and castle long. White's king has no safe home, so keep pieces on and open the centre.` },
{ id: 'caro-advance-h4', name: 'Advance, 4.h4 and c4', after: ['caro-advance', 6], text: `
h4 White threatens g4 and h5 to trap the bishop.
h5 Stop that idea for good.
c4 White opens the centre.
e6 Support d5.
Nc3 White adds pressure.
dxc4 Take, so d5 becomes a square for your pieces.
Bxc4 White recaptures.
Nd7 Watch e5 and head for b6.
Nge2 White aims for g3.
Be7 Develop and attack the h4 pawn.
Ng3 White hits the bishop.
Bg6 Retreat, and note that h4 has lost its guard.
Be3 White develops.
Bxh4 Win the pawn, because nothing punishes it.
= Bring the king's knight to e7 and f5, then settle a knight on d5. You are a pawn up, so trade pieces when you can.` },
{ id: 'caro-advance-h4-bd3', name: 'Advance, 4.h4 and Bd3', after: ['caro-advance-h4', 8], text: `
Bd3 White trades your good bishop.
Bxd3 Accept the trade.
Qxd3 White recaptures.
e6 Build the usual chain.
Nf3 White develops.
Ne7 Head for the strong f5 square.
O-O White castles.
Nf5 Take the outpost and look at h4.
Bg5 White develops with tempo on d8.
Be7 Block and offer a trade.
Nbd2 White finishes developing but forgets h4.
Nxh4 Win the pawn.
= Trade pieces and play ...Nd7 and ...c5 against d4. Your extra pawn counts most in an endgame.` },
{ id: 'caro-advance-bd3', name: 'Advance, 4.Bd3', after: ['caro-advance', 6], text: `
Bd3 White offers to trade bishops.
Bxd3 Take, because White's better bishop leaves the board.
Qxd3 White recaptures.
e6 Set up the chain.
Nf3 White develops.
c5 Attack the base at d4.
c3 White supports it.
Nd7 Watch c5 and e5.
O-O White castles.
Ne7 Bring the knight toward c6 or f5.
dxc5 White gives up the centre pawn.
Nxc5 Recapture with a hit on the queen.
Qe2 White steps away.
Rc8 Take the half-open file.
= Settle knights on c6 and e4 or f5, and press the e5 pawn. With the light bishops gone, your structure has no bad piece.` },
{ id: 'caro-exchange', name: 'Exchange with Bf4', after: ['caro-classical', 4], text: `
exd5 White simplifies the centre.
cxd5 Recapture with the c-pawn to keep a central pawn majority.
Bd3 White stops ...Bf5.
Nc6 Develop and attack d4.
c3 White protects d4.
Nf6 Develop and take control of e4.
Bf4 White takes the diagonal your bishop would like.
Bg4 Bring the bishop out before ...e6 closes it in.
Qb3 White hits b7 and d5.
Qd7 Protect b7 while staying connected to the kingside.
Nd2 White develops the knight.
e6 Support d5 and open your dark-squared bishop.
Ngf3 White completes development.
Bxf3 Give up the bishop for a knight that wanted e5.
Nxf3 White recaptures.
Bd6 Challenge White's best remaining piece.
Bxd6 White trades.
Qxd6 Recapture and control e5.
O-O White castles.
O-O Castle with equal chances.
= Play ...Rab8 and ...b5-b4 to weaken White's c3 and d4 pawns. A knight on e4 or a4 supports that plan.` },
{ id: 'caro-exchange-h3', name: 'Exchange with h3', after: ['caro-exchange', 10], text: `
h3 White stops ...Bg4.
e5 Use the free move to strike in the centre.
dxe5 White takes.
Nxe5 Recapture and attack the d3 bishop.
Nf3 White challenges the knight.
Nxd3+ Take the bishop pair with check.
Qxd3 White recaptures.
Be7 Develop and prepare to castle.
O-O White castles.
O-O Your isolated pawn is safe and your bishops are active.
= Develop with ...Re8 and ...Be6, and keep both bishops. Push ...d4 when it is supported, to open lines for them.` },
{ id: 'caro-panov', name: 'Panov Attack', after: ['caro-exchange', 6], text: `
c4 White attacks d5 and heads for open play.
Nf6 Defend d5 with a developing move.
Nc3 White adds pressure to d5.
e6 Hold d5 with a pawn and prepare to castle.
Nf3 White develops.
Be7 Choose a safe square and get ready to castle.
cxd5 White opens the position.
Nxd5 Use the knight, so White's d-pawn is left without a partner.
Bd3 White aims at your kingside.
Nc6 Develop and keep watch over d4.
O-O White castles.
O-O Your king is safe and d4 is a long-term target.
Re1 White takes the open file.
Nf6 Guard h7 and uncover the queen's view of d4.
a3 White prevents ...Nb4.
b6 Prepare ...Bb7 to control d5.
= Block d5 with your pieces and trade minor pieces one by one. The fewer pieces remain, the weaker White's lone d-pawn becomes.` },
{ id: 'caro-panov-bg5', name: 'Panov with Bg5', after: ['caro-panov', 10], text: `
Bg5 White pins the knight.
Be7 Break the pin.
Nf3 White develops.
O-O Castle quickly.
Bd3 White moves the bishop before you take on c4.
dxc4 Take now, so the bishop has to move twice.
Bxc4 White recaptures.
Nc6 Attack d4.
O-O White castles.
b6 Open the long diagonal for your bishop.
= Play ...Bb7 and ...Rc8, and aim a knight at d5. Trade pieces when you can, because White's d-pawn needs them.` },
{ id: 'caro-two-knights', name: 'Two Knights, d3', after: ['caro-classical', 2], text: `
Nc3 White develops before committing the d-pawn.
d5 Take your share of the centre as planned.
Nf3 White sets a trap for ...dxe4 and ...Bf5.
Bg4 Pin the knight and sidestep that trap.
h3 White asks the bishop to decide.
Bxf3 Trade, because your pawns will sit well on light squares.
Qxf3 White keeps the bishop pair.
e6 Build a firm wall that White's bishops cannot easily crack.
d3 White supports e4.
Nf6 Develop and put more pressure on e4.
Bd2 White prepares to castle long.
Nbd7 Complete a compact setup.
g4 White gains space on the kingside.
h6 Slow the pawns down.
O-O-O White castles.
Qb6 Look at b2 and clear d8 for your king.
Kb1 White steps aside.
O-O-O Castle away from the pawn storm.
= Keep the position closed with ...Bd6 or ...Bb4, since knights like it that way. Break with ...d4 or ...e5 when your pieces are ready.` },
{ id: 'caro-two-knights-d4', name: 'Two Knights, d4 gambit', after: ['caro-classical', 2], text: `
Nf3 White starts with the other knight.
d5 Take your share of the centre as planned.
Nc3 White reaches the Two Knights by another order.
Bg4 Pin the knight before White is ready.
h3 White asks the bishop to decide.
Bxf3 Trade, because your pawns will sit well on light squares.
Qxf3 White recaptures.
e6 Build the same firm wall.
d4 White offers a pawn for quick play.
dxe4 Open the d-file toward d4.
Nxe4 White recaptures.
Qxd4 Take the pawn, because your position is solid enough.
Bd3 White develops fast.
Nd7 Cover e5 and f6.
O-O White castles.
Ne5 Fork the queen and bishop.
Qe2 White saves the queen.
Nxd3 Remove White's best attacking piece.
cxd3 White recaptures.
Nf6 Develop and offer more trades.
= Finish with ...Be7 and castling, and trade pieces whenever possible. You are a pawn up with no weaknesses.` },
{ id: 'caro-fantasy', name: 'Fantasy Variation, 3.f3', after: ['caro-classical', 4], text: `
f3 White props up e4 but weakens the king.
e6 Hold the centre and let the bishop out toward b4.
Nc3 White defends e4 again.
Bb4 Pin the knight to renew the threat on e4.
Bf4 White develops the bishop.
Ne7 Develop without blocking anything and prepare to castle.
Qd3 White overprotects e4.
b6 Plan ...Ba6 to trade off your less active bishop.
Ne2 White breaks the pin's sting.
Ba6 Gain time on the queen.
Qe3 White steps off the diagonal.
O-O Castle first, then attack.
O-O-O White castles long.
c5 Open lines toward White's king.
= Trade on d4 and bring rooks to c8 and d8. White's king is less safe than yours, so keep queens on.` },
{ id: 'caro-kia', name: '2.d3 slow setup', after: ['caro-classical', 2], text: `
d3 White avoids a centre fight.
d5 Take the space on offer.
Nd2 White supports e4.
e5 Build a full pawn centre.
Ngf3 White attacks e5.
Bd6 Defend it with a developing move.
g3 White prepares a fianchetto.
Nf6 Develop and press e4.
Bg2 White lines up on the long diagonal.
O-O Castle.
O-O White castles.
Re8 Support e5 and look down the e-file.
Re1 White supports e4.
Nbd7 Develop and keep the centre firm.
= Hold e5 and d5, then gain queenside space with ...a5 and ...b5. If White takes on d5, recapture with the c-pawn and keep your centre.` },
]},
{ id: 'slav', name: 'Slav Defence', side: 'b', lines: [
{ id: 'slav-main', name: 'Main line, 5.a4 and e3', text: `
d4 White takes the centre.
d5 Claim an equal share and stop e4.
c4 White attacks d5 from the side.
c6 Support d5 and keep the c8 bishop free.
Nf3 White develops.
Nf6 Develop and watch e4.
Nc3 White adds pressure to d5.
dxc4 Take now, because White needs time to win the pawn back.
a4 White stops ...b5.
Bf5 Use that time to bring the bishop out and guard e4.
e3 White prepares to take on c4.
e6 Open the other bishop.
Bxc4 White recovers the pawn.
Bb4 Use the b4 square that a4 left weak.
O-O White castles.
Nbd7 Develop and support ...e5 or ...c5 later.
Qe2 White prepares e4.
Bg6 Step back before the pawn arrives.
e4 White takes the centre.
O-O Castle, since White's centre can now be attacked.
Bd3 White guards e4.
Bh5 Pin the f3 knight, which protects d4.
= Hit the centre with ...c5 or ...e5 after ...Re8. Take on c3 and f3 only when it wins something in the centre.` },
{ id: 'slav-ne5', name: 'Main line, 6.Ne5', after: ['slav-main', 10], text: `
Ne5 White goes straight for c4.
Nbd7 Challenge the knight at once.
Nxc4 White takes the pawn back.
Nb6 Trade or chase the c4 knight.
Ne5 White keeps the knight.
a5 Stop White from pushing a5, and secure b4 for your pieces.
f3 White prepares e4.
Nfd7 Ask the e5 knight again.
Nxd7 White trades.
Nxd7 Recapture and stay flexible.
e4 White gains time on the bishop.
Bg6 Retreat with a sound position.
= Attack d4 with ...e5 before White is developed. A knight or bishop on b4 cannot be chased by a pawn, so use that square.` },
{ id: 'slav-gambit', name: '5.e4 gambit', after: ['slav-main', 8], text: `
e4 White takes the whole centre and offers c4.
b5 Hold on to the pawn.
e5 White pushes the knight.
Nd5 Settle in the centre.
a4 White attacks b5.
e6 Support d5 and open the bishop.
axb5 White opens the a-file.
Nxc3 Trade first, so b5 can be recaptured.
bxc3 White recaptures.
cxb5 Keep two connected queenside pawns.
Ng5 White aims for a quick attack.
Bb7 Take the long diagonal and look at g2.
Qh5 White threatens f7.
g6 Block with gain of time.
Qg4 White keeps the queen near your king.
Be7 Develop and question the g5 knight.
= Defend calmly with ...Nd7 and ...Bd5, and trade queens if offered. Your extra passed pawns on b5 and c4 win most endgames.` },
{ id: 'slav-take-e3', name: 'Quiet 5.e3', after: ['slav-main', 8], text: `
e3 White will simply take on c4.
b5 Make White work for the pawn.
a4 White breaks the chain.
b4 Push past and chase the knight.
Nb1 White retreats.
Ba6 Protect c4 for one more move.
Be2 White develops.
e6 Open the other bishop.
O-O White castles.
Be7 Prepare to castle.
Qc2 White attacks c4 again.
O-O Give the pawn back and enjoy easy development.
= Break with ...c5 as soon as White takes on c4. Trade the light bishops on a6, because White's is the better one.` },
{ id: 'slav-exchange', name: 'Exchange with Bb5', after: ['slav-main', 4], text: `
cxd5 White takes the tension out.
cxd5 Recapture and keep the position balanced.
Nc3 White develops.
Nf6 Mirror White and guard d5.
Bf4 White brings the bishop out.
Nc6 Develop and press d4.
e3 White supports d4.
Bf5 Get your bishop outside the pawns too.
Nf3 White develops.
e6 Finish the pawn structure.
Bb5 White pins the c6 knight.
Nd7 Support c6 and keep e5 covered.
O-O White castles.
Be7 Prepare to castle.
Qa4 White presses the pinned knight.
Rc8 Defend it and take the open file.
= Castle, then break the pin with ...a6 or ...Nb6. Put rooks on the c-file, as it is the only open one.` },
{ id: 'slav-exchange-bd3', name: 'Exchange with Bd3', after: ['slav-main', 4], text: `
cxd5 White trades.
cxd5 Recapture.
Nf3 White develops.
Nf6 Do the same.
Nc3 White attacks d5.
Nc6 Attack d4.
Bf4 White develops the bishop.
Bf5 Match it.
e3 White closes the centre.
e6 Support d5.
Bd3 White offers a trade.
Bxd3 Take and simplify.
Qxd3 White recaptures.
Bd6 Offer the other bishops too.
Bxd6 White trades.
Qxd6 Recapture and control e5.
O-O White castles.
O-O Castle with full equality.
= Take the c-file with ...Rfc8 and post a knight on c4 by way of a5. Avoid pawn weaknesses and play for the endgame.` },
{ id: 'slav-quiet-nh4', name: '4.e3 with Nh4', after: ['slav-main', 6], text: `
e3 White chooses a calm setup.
Bf5 Take the chance to develop the bishop freely.
Nc3 White develops.
e6 Close the chain behind the bishop.
Nh4 White hunts the bishop.
Bg6 Let White take, since it opens your h-file.
Nxg6 White trades.
hxg6 Recapture toward the centre.
Bd3 White develops.
Nbd7 Bring out the last knight.
O-O White castles.
Bd6 Aim at h2 along with your h8 rook.
h3 White covers the kingside.
dxc4 Take once the bishop has moved, so White loses a move.
Bxc4 White recaptures.
Qc7 Line up on h2 and support ...e5.
= Break with ...e5 to open the d6 bishop. Your h-file rook gives you real chances against White's king, so delay castling.` },
{ id: 'slav-quiet-qb3', name: '4.e3 with cxd5 and Qb3', after: ['slav-quiet-nh4', 8], text: `
cxd5 White trades to expose b7.
cxd5 Recapture and keep the structure even.
Qb3 White attacks b7.
Qc7 Protect it and take the open file.
Bd2 White prepares Bb5.
Nc6 Develop and block the file only for now.
Bb5 White pins the knight.
e6 Open the last bishop.
O-O White castles.
Bd6 Develop and look at h2.
Nc3 White finishes developing.
O-O Castle with every piece working.
= Use the c-file with ...Rfc8 and chase the b5 bishop with ...a6. A knight on e4 is hard for White to remove.` },
{ id: 'slav-nc3-e3', name: '3.Nc3 and 4.e3', after: ['slav-main', 4], text: `
Nc3 White develops this knight first.
Nf6 Develop as usual.
e3 White closes the c1 bishop in.
a6 Prepare ...b5, because ...Bf5 would leave b7 weak here.
Nf3 White develops.
b5 Gain space and force a decision on c4.
b3 White supports c4.
Bg4 Pin the knight and get the bishop out.
Be2 White breaks the pin.
e6 Open the other bishop.
O-O White castles.
Nbd7 Develop.
h3 White asks the bishop.
Bh5 Keep the pin.
Bb2 White develops.
Bd6 Take an active diagonal.
= Castle and prepare ...Ne4 or ...e5. If White plays c5, step back with the bishop and strike with ...e5.` },
{ id: 'slav-london', name: 'London, 2.Bf4', after: ['slav-main', 2], text: `
Bf4 White plays the London, your own opening.
Nf6 Develop and watch e4.
e3 White supports d4.
c5 Attack d4 directly, since White has not played c4.
c3 White holds it with a pawn.
Nc6 Add pressure.
Nd2 White develops.
e6 Open the f8 bishop.
Ngf3 White completes the setup.
Bd6 Challenge the bishop that makes this opening work.
Bg3 White keeps it.
O-O Castle.
Bd3 White aims at h7.
b6 Prepare to cover e4 from b7.
Ne5 White takes the outpost.
Bb7 Develop and watch e4.
f4 White supports the knight.
Ne7 Reroute toward f5 or g6 and free the b7 bishop.
= Play ...Ne4 or ...Nf5 to trade White's attackers. Then take on e5 or push ...f6 to remove the outpost.` },
{ id: 'slav-london-trade', name: 'London with 2.Nf3 and Bxd6', after: ['slav-main', 2], text: `
Nf3 White delays the bishop move.
Nf6 Develop.
Bf4 White reaches a London.
c5 Hit d4 at once.
e3 White supports it.
Nc6 Add pressure.
c3 White holds the centre.
e6 Prepare to challenge the bishop.
Nbd2 White develops.
Bd6 Offer the trade.
Bxd6 White accepts.
Qxd6 Recapture and control e5.
Bb5 White tries to stop ...e5.
O-O Castle and leave the pin harmless.
Bxc6 White gives up the bishop.
bxc6 Take back and support the centre.
= Push ...e5 or ...a5 with ...Ba6 to activate your bishop. The open b-file gives your rook a clear target on b2.` },
{ id: 'slav-no-c4', name: 'Quiet e3 without c4', after: ['slav-london-trade', 4], text: `
e3 White shuts in the c1 bishop.
Bf5 Bring yours out while you can.
Bd3 White offers a trade.
e6 Let White decide.
O-O White castles.
Bxd3 Trade White's best attacker.
Qxd3 White recaptures.
c5 Strike at d4.
c3 White supports it.
Nc6 Develop with pressure.
Nbd2 White prepares e4.
Be7 Prepare to castle.
= Castle and answer e4 with a trade on e4. Then use the c-file and d5 square, where your pieces stand better.` },
{ id: 'slav-nf3-g3', name: '1.Nf3 with a fianchetto', text: `
Nf3 White waits.
d5 Take the centre as you would against 1.d4.
g3 White prepares a fianchetto.
Nf6 Develop.
Bg2 White looks at d5.
c6 Make d5 solid against that bishop.
O-O White castles.
Bg4 Develop outside the pawns.
d3 White prepares e4.
Nbd7 Support ...e5.
Nbd2 White supports e4.
e5 Build a full centre.
e4 White strikes back.
dxe4 Trade before White can close the position.
dxe4 White recaptures.
Be7 Prepare to castle.
Qe1 White unpins.
O-O Castle with an even game.
= Bring the knight to c5 and the queen to c7 to watch e4. Use the d-file with a rook, and gain space with ...a5.` },
{ id: 'slav-nf3-c4', name: '1.Nf3 with 2.c4', after: ['slav-nf3-g3', 2], text: `
c4 White attacks d5 from the side.
c6 Support it in Slav style.
b3 White protects c4.
Nf6 Develop.
g3 White prepares a second fianchetto.
Bf5 Bring the bishop out before ...e6.
Bg2 White takes the diagonal.
e6 Complete the wall.
Bb2 White develops.
Nbd7 Develop and watch e5.
O-O White castles.
Be7 Prepare to castle.
d3 White takes e4 away.
h6 Make a safe square for the bishop on h7.
Nbd2 White prepares e4.
O-O Castle and wait for White to show a plan.
= Gain queenside space with ...a5-a4 to loosen b3. If White plays e4, drop the bishop to h7 and press on e4.` },
{ id: 'slav-c4-e4', name: '1.c4 with e4', text: `
c4 White starts from the side.
c6 Prepare ...d5 as in all your lines.
e4 White heads for a Panov.
d5 Strike before White gets d4 in.
exd5 White trades.
cxd5 Recapture with the pawn.
cxd5 White wins a pawn for a moment.
Nf6 Develop, since d5 will be recovered.
Nc3 White defends d5.
Nxd5 Take it back.
Nf3 White develops.
Nc6 Control d4.
d4 White takes the centre and gets a lone d-pawn.
e6 Fix that pawn as a target.
Bd3 White aims at h7.
Be7 Prepare to castle.
O-O White castles.
O-O You have reached your Panov position.
= Block d5 with your pieces and play ...Nf6, ...b6 and ...Bb7. Trade minor pieces to make the d4 pawn weak.` },
{ id: 'slav-c4-g3', name: '1.c4 with g3', after: ['slav-c4-e4', 2], text: `
g3 White prepares a fianchetto.
d5 Take the centre at once.
Bg2 White presses d5.
Nf6 Defend it by developing.
cxd5 White trades.
cxd5 Recapture with the pawn.
d4 White stops ...e5.
Nc6 Attack d4.
Nf3 White defends it.
Bf5 Develop before ...e6.
O-O White castles.
e6 Support d5.
Nc3 White develops.
Be7 Prepare to castle.
= Castle and take the c-file with ...Rc8. White's g2 bishop is blocked by d5, so keep that pawn protected.` },
]},
];

const byId = {};
export const OPENINGS = raw.map(o => ({ ...o, lines: o.lines.map(({ text, after, ...line }) => {
  const rows = text.trim().split('\n').map(row => {
    const i = row.indexOf(' ');
    return { san: row.slice(0, i), why: row.slice(i + 1) };
  });
  const plan = rows.pop().why;
  const moves = after ? [...byId[after[0]].moves.slice(0, after[1]), ...rows] : rows;
  return byId[line.id] = { ...line, side: o.side, opening: o.name, moves, plan };
}) }));
