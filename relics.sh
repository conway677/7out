#!/bin/bash
# Value of each relic: win rate and profit per table with it from the start, in the style it is built for.
cd "$(dirname "$0")/.."; N=${1:-1000}
declare -A ST=([oddsman]=line [frontline]=line [streak]=line [sixeight]=line [press]=place [inside]=place [rabbit]=hard [charmer]=hard [pairup]=hard [contrarian]=dont [laylow]=dont [cold]=dont [grandpa]=field [propmaster]=field [yo]=field [watch]=line [tongue]=line [comp]=line [wallet]=line [coin]=line [ledger]=line [tally]=line [photo]=line)
for st in line place hard dont field; do JSON=1 node tools/sim.js $N - $st; done
for k in "${!ST[@]}"; do JSON=1 node tools/sim.js $N $k ${ST[$k]}; done
