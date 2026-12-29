#!/usr/bin/env python3
# Job 494xa, Order 296: short table of the places of one run. Usage: q296.py <result.json>
import json, sys
d = json.load(open(sys.argv[1]))
tj = next((json.loads(v) for k, v in (d.get('tool_json') or {}).items() if k.endswith('.json')), {})
n = tj.get('order296') or {}
def sp(seen):
    if not seen: return 'none'
    return ' ; '.join(f"sprite at {x['at']} {x['fromWalkerM']} m, size {x['size']}, whole L/R {x['wholeInViewLeftRight']}, {x['heightPx']} px" for x in seen.get('sprites', [])) + ' | msgs ' + str([m['text'] for m in seen.get('messages', [])])
P = n.get('pillars', {})
for k in ('near', 'far'):
    X = P.get(k, {})
    if 'pos' in X: print(f"PILLARS {k}: pos {X['pos']} torch {X.get('torch')} torchToTrough {X.get('torchToTroughM')} litOnArrival {X.get('litOnArrival')} look {X.get('look')}\n   seen: {sp(X.get('seenBefore'))}\n   pressedHere {X.get('pressedHere')} tries {X.get('tries')} by {X.get('by')} worked {X.get('worked')} farEnd {X.get('fromTroughFarEndM')}")
S = n.get('scorpion', {})
for k in ('mid', 'near', 'close1', 'close2', 'close3', 'close4'):
    X = S.get(k) or {}
    if 'pos' in X: print(f"SCORPION {k}: pos {X['pos']} scorpion {X.get('scorpionAt')} dist {X.get('toScorpionM')} -> at still {X.get('toScorpionAtStillM')} prybar {X.get('prybar')} torch {X.get('torch')} look {X.get('look')}\n   seen: {sp(X.get('seen'))}")
print('SCORPION acts:', S.get('acts'), '| beforeTrigger', S.get('beforeTrigger'))
B = n.get('bar', {})
if B.get('leftAt'): print('BAR:', {k: v for k, v in B.items() if k != 'close'}, '\n   close:', B['close'].get('pos'), B['close'].get('toScorpionAtStillM'), sp(B['close'].get('seen')))
U = n.get('burial', {}).get('unlock', {})
if 'pos' in U: print(f"BURIAL: pos {U['pos']} key {U.get('keyAt')} oil {U.get('oilLit')} look {U.get('look')}\n   seen: {sp(U.get('seenBefore'))}\n   tries {U.get('tries')} worked {U.get('worked')} usualPress {U.get('usualPress')}\n   seenAtUsualStand: {sp(U.get('seenAtUsualStand'))} | afterFail: {sp(U.get('seenAfterFail'))}")
print('stills:', n.get('stills'))
