#!/bin/bash
# Run from the repository root after build.py game and package.py.
set -eu
page='成品/桃花源记·武陵春.html'
entry='成品/寻访桃源人.html'
unpacked='test/release/桃花源记·武陵春/桃花源记·武陵春.html'
mkdir -p test
run_test() {
    local label="$1"
    shift
    echo "Starting $label"
    if env DIR="$label" "$@" >"test/$label.log" 2>&1
    then
        tail -n 2 "test/$label.log"
    else
        tail -n 10 "test/$label.log"
        return 1
    fi
}
export FILE="$page"
export STRICT=1
if [ "$#" = 0 ]
then
    run_test bookmarksNow FILE="$unpacked" node recording/shortcuts.cjs
    run_test sequence PREFIX=sequence node recording/journey.cjs
fi
run_test allWide W=1176 H=776 SAY=1 LATE=1 node recording/company-check.cjs
run_test allTall MOBILE=1 W=390 H=844 SAY=1 LATE=1 node recording/company-check.cjs
run_test allStreet FILE="$entry" node recording/company-live.cjs
run_test allTouch MOBILE=1 FILE="$entry" node recording/company-live.cjs
run_test allClose W=1152 H=740 node recording/company-motion.cjs
run_test allTravel SAY=1 node recording/company-watch.cjs
run_test allHands VISITS=1 ALL=1 STEPS=236 TEST=allHands node recording/hands-check.cjs
run_test allPoses W=1248 H=780 HUD=1 node recording/company-gesture.cjs
run_test allNarrow W=390 H=844 MOBILE=1 HUD=1 node recording/company-gesture.cjs
run_test allLanes PREFIX=allLanes node recording/traffic.cjs
run_test allHem IDS=17,14,16,13,15,11,12,18,1,2,8,9,10 STEPS=272 node recording/cloth-check.cjs allHem
run_test allStory PREFIX=allStory node recording/life-check.cjs
run_test allProfiles node recording/company-profiles.cjs
run_test allPhoneStory PREFIX=allPhoneStory MOBILE=1 node recording/life-check.cjs
