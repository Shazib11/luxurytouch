#!/bin/bash
mkdir -p shots; adb install -r "$1" || exit 1
adb logcat -c; adb shell am start -W -n bd.luxurytouch.app/.MainActivity; sleep 1
s(){ adb exec-out screencap -p > shots/$1.png; }
s 0; sleep 9; s 1-home
read W H < <(adb shell wm size | tail -1 | grep -oE '[0-9]+x[0-9]+' | tr x ' ')
t(){ adb shell input tap $((W*$1/100)) $((H*$2/100)); sleep 2; }
up(){ adb shell input swipe $((W/2)) $((H*75/100)) $((W/2)) $((H*20/100)) 450; sleep 1; }
adb shell input swipe $((W*9/10)) $((H*3/10)) $((W/6)) $((H*3/10)) 350; sleep 2; s 2-look
up; s 3-worn; up; up; s 4-more; t 37 95; s 5-collection; t 25 40; s 6-product; adb shell input keyevent 4; sleep 2; up; up; up; s 7-new
t 25 45; s 8-newproduct; t 75 95; s 9-bag
adb shell pidof bd.luxurytouch.app > shots/pid.txt; adb logcat -d -s AndroidRuntime:E > shots/log.txt; cat shots/log.txt; grep -q FATAL shots/log.txt && exit 1; test -s shots/pid.txt
