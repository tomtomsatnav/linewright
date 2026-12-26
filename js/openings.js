// Each line: one move per row, "SAN reason". `after: [lineId, n]` reuses the first n half-moves of an earlier line.
const raw = [
{ id: 'italian', name: 'Italian Game', side: 'w', blurb: 'Quick development and early pressure on f7.', lines: [
{ id: 'italian-quiet', name: 'Quiet main line', text: `
e4 Take space in the centre and open paths for the queen and bishop.
e5 Black claims an equal share of the centre.
Nf3 Develop a knight and attack the e5 pawn at the same time.
Nc6 Black defends e5 with a developing move.
Bc4 Aim the bishop at f7, the square only the king protects.
Bc5 Black copies the idea and eyes f2.
c3 Prepare d4 and give the bishop a retreat square on c2.
Nf6 Black develops and hits the e4 pawn.
d3 Guard e4 and keep the position solid before expanding.
d6 Black supports e5 and frees the other bishop.
O-O Tuck the king away before anything opens up.
O-O Black does the same.
Re1 Back up e4 so the b1 knight is free to travel.
a6 Black makes a safe square on a7 for the bishop.
Bb3 Step back early so ...Na5 or ...d5 never gains time on the bishop.
Ba7 Black tucks the bishop away while keeping it on the long diagonal.
h3 Stop ...Bg4, which would pin the knight that supports d4.
h6 Black rules out Bg5 for the same reason.
Nbd2 Head for f1 and g3, where the knight joins the kingside.` },
{ id: 'italian-two-knights', name: 'Two Knights, calm setup', after: ['italian-quiet', 5], text: `
Nf6 Black attacks e4 instead of mirroring your bishop.
d3 Protect e4 and avoid the sharp lines Black is hoping for.
Be7 Black chooses a modest square and prepares to castle.
O-O Get the king safe while the centre is still closed.
O-O Black castles too.
Re1 Overprotect e4 and clear f1 for a knight.
d6 Black shores up e5 and opens the c8 bishop.
a4 Gain queenside space and give the bishop a home on a2.
Na5 Black tries to trade off your best bishop.
Ba2 Keep the bishop, because the knight on a5 is now out of play.
c5 Black grabs space and tightens control of d4.
c3 Take d4 away from Black's pieces and prepare your own d4.` },
{ id: 'italian-hungarian', name: 'Hungarian Defence', after: ['italian-quiet', 5], text: `
Be7 Black avoids all early tactics at the cost of being passive.
d4 Strike at once, since nothing is stopping you from taking the centre.
d6 Black holds e5 and accepts a cramped position.
Nc3 Develop and add a guard to e4.
Nf6 Black brings the last kingside piece out.
h3 Keep Black's bishop off g4 so your centre stays supported.
O-O Black finishes castling.
O-O You have more space and an easy game, so finish development calmly.` },
{ id: 'italian-nd4-trap', name: 'The 3...Nd4 trap', after: ['italian-quiet', 5], text: `
Nd4 Black offers e5 as bait, because Nxe5 runs into ...Qg5.
Nxd4 Decline the bait and trade off Black's only developed piece.
exd4 Black recaptures and is left with an exposed pawn on d4.
O-O Castle first, since the d4 pawn is not going anywhere.
d6 Black opens a path for the bishop.
c3 Challenge the d4 pawn before Black can support it.
Nf6 Black develops with an attack on e4.
Re1 Defend e4 and keep the threat to take on d4.
Be7 Black hurries to castle.
cxd4 Collect the pawn and enjoy a full, extra centre.` },
{ id: 'italian-f5', name: 'Rousseau Gambit, 3...f5', after: ['italian-quiet', 5], text: `
f5 Black lunges at e4 but loosens the king's diagonal.
d3 Support e4 and leave Black with the weaknesses.
Nf6 Black adds another attacker to e4.
O-O Castle quickly, because open lines favour the safer king.
fxe4 Black opens the f-file.
dxe4 Recapture and open the d-file for your queen.
d6 Black protects e5.
Ng5 Jump at f7, which ...f5 left badly weakened.` },
]},
{ id: 'london', name: 'London System', side: 'w', blurb: 'One sturdy setup that works against almost anything.', lines: [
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
Ne5 Plant the knight on its best square and build an attack.` },
{ id: 'london-qb6', name: 'Early ...Qb6', after: ['london-main', 7], text: `
Qb6 Black goes after b2, which your bishop left behind.
Qb3 Meet the queen head on, as a trade would open the a-file for you.
c4 Black gains space and pushes your queen back.
Qc2 Step back and keep watching the e4 square.
Nc6 Black continues developing.
Nf3 Develop and take control of e5.
g6 Black prepares ...Bf5 with a pawn behind it.
Nbd2 Get ready to break with e4 or challenge c4 with b3.
Bf5 Black hits the queen.
Qc1 Keep b2 protected and move out of the bishop's sight.` },
{ id: 'london-kings-indian', name: 'Against a ...g6 setup', after: ['london-main', 1], text: `
Nf6 Black keeps the centre flexible.
Bf4 Stick to your setup, as the bishop belongs outside the pawn chain.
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
O-O Your king is safe and d4 is rock solid.` },
{ id: 'london-bf5', name: 'Black copies with ...Bf5', after: ['london-main', 3], text: `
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
axb3 Doubled pawns are fine here, because b4 and b5 come next with an open a-file.` },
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
c3 Hold d4 firmly so the e5 knight keeps its support.` },
]},
{ id: 'queens-gambit', name: "Queen's Gambit", side: 'w', blurb: 'Offer a side pawn to win the centre.', lines: [
{ id: 'qg-exchange', name: 'Declined, Exchange plan', text: `
d4 Claim central space with a protected pawn.
d5 Black prevents e4.
c4 Attack d5 from the side to pull Black's pawn off the centre.
e6 Black supports d5 but blocks the c8 bishop.
Nc3 Add another attacker to d5.
Nf6 Black defends d5 again.
cxd5 Fix the structure so you know where the play will be.
exd5 Black keeps a pawn in the centre and frees the bishop.
Bg5 Pin the knight that protects d5.
Be7 Black breaks the pin.
e3 Open the light-squared bishop, now that the other one is already out.
O-O Black castles.
Bd3 Take the best diagonal and stop ...Bf5.
Nbd7 Black supports the f6 knight.
Qc2 Double up on h7 and keep an eye on e4.
Re8 Black takes the half-open file.
Nge2 Leave the f-pawn free, because it will help push e4.
Nf8 Black covers h7.
O-O Get the king safe before opening the centre.
c6 Black bolsters d5.
f3 Prepare e4, the break that gives your pieces their full range.` },
{ id: 'qg-accepted', name: 'Accepted', after: ['qg-exchange', 3], text: `
dxc4 Black takes the pawn and gives up the centre for now.
Nf3 Stop ...e5 first, since the c4 pawn can be won back later.
Nf6 Black develops and controls e4.
e3 Open the bishop's path to c4.
e6 Black prepares to castle.
Bxc4 Regain the pawn with a well-placed bishop.
c5 Black strikes at d4.
O-O Castle before the centre opens.
a6 Black plans ...b5 to gain time on the bishop.
Bb3 Retreat ahead of time so ...b5 attacks nothing.
Nc6 Black adds pressure to d4.
Nc3 Finish development and get ready for the d5 push.` },
{ id: 'qg-slav', name: 'Slav Defence', after: ['qg-exchange', 3], text: `
c6 Black supports d5 and keeps the c8 bishop free.
Nf3 Develop while guarding e5.
Nf6 Black develops the same way.
Nc3 Increase the pressure on d5.
dxc4 Black takes, planning to keep the pawn with ...b5.
a4 Rule out ...b5 so the c4 pawn will fall.
Bf5 Black gets the bishop outside the pawn chain.
e3 Open the f1 bishop and attack c4.
e6 Black opens the other bishop.
Bxc4 Win the pawn back with a good bishop.
Bb4 Black uses the square a4 left behind.
O-O Break any pin on the knight by castling.
Nbd7 Black develops the last minor piece.
Qe2 Support e4, your main plan in this structure.` },
{ id: 'qg-semi-slav', name: 'Semi-Slav, Meran', after: ['qg-slav', 7], text: `
e6 Black builds a very solid triangle.
e3 Protect c4 and develop the bishop next.
Nbd7 Black prepares ...dxc4 followed by ...b5.
Bd3 Support e4 and accept that the bishop may move again.
dxc4 Black waits for your bishop to move before taking.
Bxc4 Recapture and keep your central majority.
b5 Black gains time on the bishop.
Bd3 Return to the diagonal that backs the e4 push.` },
{ id: 'qg-tarrasch', name: 'Tarrasch Defence', after: ['qg-exchange', 5], text: `
c5 Black fights for activity right away.
cxd5 Exchange to saddle Black with a pawn that needs guarding.
exd5 Black accepts a loose d-pawn for free piece play.
Nf3 Develop and firm up d4.
Nc6 Black presses d4.
g3 Send the bishop to g2, where it stares at d5.
Nf6 Black protects d5.
Bg2 Take the long diagonal and line up on d5.
Be7 Black prepares to castle.
O-O Finish the kingside before starting operations.
O-O Black castles as well.
Bg5 Pressure the f6 knight, which is d5's main defender.` },
{ id: 'qg-albin', name: 'Albin Countergambit', after: ['qg-exchange', 3], text: `
e5 Black offers a pawn for quick activity.
dxe5 Take it, because Black has to prove something now.
d4 Black drives a wedge into your position.
Nf3 Attack d4 and avoid the trap that starts with e3.
Nc6 Black defends d4 and eyes e5.
g3 Place the bishop on g2 to rake the long diagonal.
Be6 Black attacks the c4 pawn.
Nbd2 Protect c4 and keep an eye on the e4 square.
Qd7 Black prepares to castle long.
Bg2 Aim straight at the side where Black's king is heading.
O-O-O Black castles queenside.
O-O With the king safe, your queenside pawns can start rolling.` },
]},
{ id: 'caro-kann', name: 'Caro-Kann Defence', side: 'b', blurb: 'Solid structure without a buried bishop.', lines: [
{ id: 'caro-classical', name: 'Classical, 4...Bf5', text: `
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
Be7 Get ready to castle with a position that has no weak points.` },
{ id: 'caro-advance', name: 'Advance Variation', after: ['caro-classical', 4], text: `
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
Nbc6 Press on d4 and e5 with your last knight.` },
{ id: 'caro-exchange', name: 'Exchange Variation', after: ['caro-classical', 4], text: `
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
Bd6 Challenge White's best remaining piece.` },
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
O-O Your king is safe and d4 is a long-term target.` },
{ id: 'caro-two-knights', name: 'Two Knights Attack', after: ['caro-classical', 2], text: `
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
Nbd7 Complete a compact setup and stay ready for ...Bb4 or ...Bd6.` },
{ id: 'caro-fantasy', name: 'Fantasy Variation, 3.f3', after: ['caro-classical', 4], text: `
f3 White props up e4 but weakens the king.
e6 Hold the centre and let the bishop out toward b4.
Nc3 White defends e4 again.
Bb4 Pin the knight to renew the threat on e4.
Bf4 White develops the bishop.
Ne7 Develop without blocking anything and prepare to castle.
Qd3 White overprotects e4.
b6 Plan ...Ba6 to trade off your less active bishop.` },
]},
{ id: 'sicilian', name: 'Sicilian Defence', side: 'b', blurb: 'Najdorf set-ups that play for a win as Black.', lines: [
{ id: 'sicilian-english', name: 'Najdorf, English Attack', text: `
e4 White takes the centre.
c5 Fight for d4 with a side pawn and create an unbalanced game.
Nf3 White prepares d4.
d6 Take e5 from White and support ...Nf6.
d4 White opens the centre.
cxd4 Trade a side pawn for a central one.
Nxd4 White recaptures with a strong knight.
Nf6 Attack e4 before White can play c4.
Nc3 White defends e4.
a6 Keep pieces off b5 and prepare ...b5.
Be3 White plans f3, Qd2 and a kingside pawn storm.
e5 Push the knight away and claim the centre.
Nb3 White steps back.
Be6 Watch d5, the square your last pawn move weakened.
f3 White cements e4 and prepares g4.
Be7 Develop and prepare to castle.
Qd2 White clears the way to castle long.
O-O Castle now, because your queenside attack will be fast.
O-O-O White's king goes to the side you want to attack.
Nbd7 Support ...b5 and ...Nb6 with your last knight.` },
{ id: 'sicilian-bg5', name: 'Najdorf, 6.Bg5', after: ['sicilian-english', 10], text: `
Bg5 White presses the f6 knight.
e6 Prepare ...Be7 and keep d5 covered.
f4 White threatens to push e5.
Be7 Break the pin so e5 loses its sting.
Qf3 White prepares to castle long.
Qc7 Guard e5 and take the half-open c-file.
O-O-O White castles and lines up on d6.
Nbd7 Support f6 and add another guard to e5.
g4 White starts the pawn storm.
b5 Answer at once with your own attack on White's king.` },
{ id: 'sicilian-be2', name: 'Najdorf, quiet 6.Be2', after: ['sicilian-english', 10], text: `
Be2 White chooses quick castling over an early attack.
e5 Kick the knight and take central space.
Nb3 White retreats.
Be7 Develop and get ready to castle.
O-O White castles.
O-O Match White's pace with a safe king.
Be3 White looks at the b6 square.
Be6 Cover d5 and prepare to break there yourself one day.` },
{ id: 'sicilian-bc4', name: 'Najdorf, 6.Bc4', after: ['sicilian-english', 10], text: `
Bc4 White aims at f7 and e6.
e6 Close the bishop's diagonal with a well-supported pawn.
Bb3 White retreats before ...b5 or ...d5.
b5 Gain space and prepare ...Bb7 to hit e4.
O-O White castles.
Be7 Develop first, since grabbing on e4 now is risky.
Qf3 White eyes the long diagonal and your rook.
Qc7 Defend against e5 and develop the queen with purpose.
Qg3 White looks at g7.
O-O Castle calmly, because White's attack has nothing concrete yet.` },
{ id: 'sicilian-moscow', name: 'Moscow check, 3.Bb5+', after: ['sicilian-english', 4], text: `
Bb5+ White avoids the main lines with a check.
Bd7 Block with the bishop and offer a simple trade.
Bxd7+ White trades.
Qxd7 Recapture with the queen so the knight can still reach c6.
O-O White castles.
Nc6 Develop and control d4.
c3 White prepares d4.
Nf6 Attack e4 before the centre rolls forward.
Re1 White protects e4.
e6 Get ready to meet d4 with ...d5.
d4 White finally expands.
cxd4 Open the c-file.
cxd4 White has the full centre.
d5 Challenge it immediately so it never becomes a strength.` },
{ id: 'sicilian-alapin', name: 'Alapin, 2.c3', after: ['sicilian-english', 2], text: `
c3 White wants to build a big centre with d4.
Nf6 Hit e4 now, while c3 blocks White's natural knight move.
e5 White gains space on the knight.
Nd5 Settle in the centre where c3 keeps White from chasing you easily.
d4 White builds the centre.
cxd4 Trade before White is fully supported.
Nf3 White delays recapturing.
Nc6 Develop and attack e5 and d4.
cxd4 White restores the pawn pair.
d6 Chip away at e5.
Bc4 White attacks your knight.
Nb6 Move away and hit the bishop in return.
Bb5 White pins the other knight.
dxe5 Clear away the advanced pawn.
Nxe5 White recaptures and pressures c6.
Bd7 Break the pin and leave White with a lone d-pawn.` },
{ id: 'sicilian-closed', name: 'Closed Sicilian', after: ['sicilian-english', 2], text: `
Nc3 White keeps the centre closed.
Nc6 Tighten your grip on d4.
g3 White plans a slow kingside build-up.
g6 Set your own bishop on the long diagonal.
Bg2 White completes the fianchetto.
Bg7 Take charge of d4 and the queenside.
d3 White supports e4.
d6 Keep the structure flexible and open the c8 bishop.
f4 White prepares to expand on the kingside.
e6 Leave e7 for the knight so ...f5 stays possible.
Nf3 White develops.
Nge7 Support d5 and f5 without blocking the g7 bishop.
O-O White castles.
O-O Your king is ready and queenside expansion with ...Rb8 and ...b5 is next.` },
]},
{ id: 'kings-indian', name: "King's Indian Defence", side: 'b', blurb: 'Let White build a centre, then attack it.', lines: [
{ id: 'kid-classical', name: 'Classical, closed centre', text: `
d4 White takes the centre.
Nf6 Control e4 without committing a pawn.
c4 White gains more space.
g6 Prepare a bishop for the long diagonal.
Nc3 White gets ready for e4.
Bg7 Point the bishop at d4 and b2.
e4 White takes the full centre.
d6 Stop e5 and prepare your own central break.
Nf3 White develops naturally.
O-O Get safe before the fight starts.
Be2 White prepares to castle.
e5 Strike the centre, as taking on e5 gives White nothing special.
O-O White castles.
Nc6 Force a decision by attacking d4 again.
d5 White closes the centre and hits the knight.
Ne7 Head for the kingside, where your play will be.
Ne1 White clears the way for f3 and Nd3.
Nd7 Free the f-pawn to advance.
Nd3 White supports c5.
f5 Start the attack that this whole opening is built around.
Bd2 White develops and prepares c5.
Nf6 Bring the knight back to press e4.
f3 White holds e4.
f4 Lock the centre and make room for a ...g5 pawn storm.` },
{ id: 'kid-saemisch', name: 'Sämisch, 5.f3', after: ['kid-classical', 8], text: `
f3 White supports e4 and prepares a kingside push.
O-O Castle and wait to see where White commits.
Be3 White backs up d4.
e5 Challenge the centre before White is fully developed.
d5 White gains space.
Nh5 Clear the f-pawn and look at the f4 square.
Qd2 White prepares to castle long.
f5 Attack e4 right away.
O-O-O White's king heads to the queenside.
Nd7 Develop toward c5 and f6.
Bd3 White protects e4.
Nc5 Bother the bishop and add pressure to e4.` },
{ id: 'kid-fianchetto', name: 'Fianchetto, g3', after: ['kid-classical', 4], text: `
Nf3 White develops without rushing e4.
Bg7 Take the long diagonal as usual.
g3 White will oppose your bishop from g2.
O-O Castle early and keep your options open.
Bg2 White fianchettoes.
d6 Control e5 and prepare to push there.
O-O White castles.
Nbd7 Support ...e5 with a knight that keeps the c-pawn free.
Nc3 White develops the queenside knight.
e5 Stake your claim in the centre.
e4 White does the same.
c6 Restrain d5 and open a route for your queen.
h3 White guards g4 so Be3 is possible.
Qb6 Pressure d4 and b2 from an active square.` },
{ id: 'kid-four-pawns', name: 'Four Pawns Attack', after: ['kid-classical', 8], text: `
f4 White grabs as much space as possible.
O-O Castle first, because a centre this wide needs time to defend.
Nf3 White supports e5.
c5 Hit d4 before e5 becomes a threat.
d5 White pushes past.
e6 Keep chipping at the centre from another side.
Be2 White develops.
exd5 Open the e-file while White's king is still in the middle.
cxd5 White keeps a strong d-pawn.
Bg4 Pin the knight that supports e5.
O-O White castles.
Nbd7 Cover e5 with your last minor piece.` },
{ id: 'kid-averbakh', name: 'Averbakh, 6.Bg5', after: ['kid-classical', 8], text: `
Be2 White keeps the knight's options open.
O-O Castle as normal.
Bg5 White makes ...e5 awkward because of the pin.
c5 Switch to this break, since ...e5 would now lose material.
d5 White gains space.
h6 Ask the bishop where it is going.
Bf4 White eyes d6.
e6 Open the centre while White's king is uncastled.
dxe6 White takes.
Bxe6 Develop quickly, because activity matters more than the d6 pawn.` },
{ id: 'kid-london', name: 'Against the London', after: ['kid-classical', 2], text: `
Nf3 White avoids the main lines.
g6 Keep to your setup.
Bf4 White brings the bishop out.
Bg7 Take the long diagonal.
e3 White supports d4.
d6 Take e5 from the knight and bishop.
h3 White makes a retreat square on h2.
O-O Castle and prepare the central break.
Be2 White develops modestly.
Nbd7 Support ...e5.
O-O White castles.
Qe8 Put the queen behind the e-pawn so ...e5 works.
c3 White strengthens d4.
e5 Break through with gain of time on the bishop.` },
]},
];

const byId = {};
export const OPENINGS = raw.map(o => ({ ...o, lines: o.lines.map(({ text, after, ...line }) => {
  const own = text.trim().split('\n').map(row => {
    const i = row.indexOf(' ');
    return { san: row.slice(0, i), why: row.slice(i + 1) };
  });
  const moves = after ? [...byId[after[0]].moves.slice(0, after[1]), ...own] : own;
  return byId[line.id] = { ...line, side: o.side, opening: o.name, moves };
}) }));
