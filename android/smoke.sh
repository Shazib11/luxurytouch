#!/bin/bash
mkdir -p shots; adb install -r android/out/../LuxuryTouch.apk || exit 1
adb logcat -c; adb shell am start -W -n bd.luxurytouch.app/.MainActivity; sleep 1
s(){ adb exec-out screencap -p > shots/$1.png; }
s 0; sleep 8; s 1-home
read W H < <(adb shell wm size | tail -1 | grep -oE '[0-9]+x[0-9]+' | tr x ' ')
t(){ adb shell input tap $((W*$1/100)) $((H*$2/100)); sleep 2; }
adb shell input swipe $((W/5)) $((H*3/10)) $((W*9/10)) $((H*3/10)) 350; sleep 2; s 2-door
t 50 30; s 3-product; t 75 95; s 4-bag
adb shell input swipe $((W/2)) $((H*7/10)) $((W/2)) $((H/4)) 500; sleep 1; s 5-form
t 37 95; s 6-shop; t 50 40; adb shell input keyevent 4; sleep 2; s 7-back
adb shell pidof bd.luxurytouch.app > shots/pid.txt; adb logcat -d -s AndroidRuntime:E > shots/log.txt; cat shots/log.txt; grep -q FATAL shots/log.txt && exit 1; test -s shots/pid.txt
