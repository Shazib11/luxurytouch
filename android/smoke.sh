#!/bin/bash
# smoke.sh app.apk [order]   "order" also sends one test order to the live shop
mkdir -p shots; adb install -r "$1" || exit 1; P=bd.luxurytouch.app
adb logcat -c; adb shell am start -W -n $P/.MainActivity; sleep 1
s(){ adb exec-out screencap -p > shots/$1.png; }
s 0; sleep 9; s 1-home
read W H < <(adb shell wm size | tail -1 | grep -oE '[0-9]+x[0-9]+' | tr x ' ')
t(){ adb shell input tap $((W*$1/100)) $((H*$2/100)); sleep ${3:-2}; }
up(){ adb shell input swipe $((W/2)) $((H*75/100)) $((W/2)) $((H*${1:-20}/100)) 450; sleep 1.5; }
NB=94; [ "$(adb shell getprop ro.build.version.sdk | tr -d '\r')" -lt 29 ] && NB=90
adb shell input swipe $((W*9/10)) $((H*3/10)) $((W/6)) $((H*3/10)) 350; sleep 2; s 2-look
up; s 3-today; up; up 45; s 4-ring; adb shell input swipe $((W*8/10)) $((H*45/100)) $((W*3/10)) $((H*45/100)) 200; sleep 1; s 5-turn; t 37 $NB; s 6-collection; for i in 1 2 3 4 5 6; do adb shell input swipe 500 1500 500 500 300; sleep 1; done; s 6b-end; for i in 1 2 3 4 5 6 7 8; do adb shell input swipe 500 700 500 1700 200; sleep 1; done;  t 25 40 3; s 7-product
tapText(){ adb shell uiautomator dump /sdcard/u.xml >/dev/null; adb pull -q /sdcard/u.xml u.xml 2>/dev/null; read X Y < <(python3 - "$1" <<'P'
import re,sys
n=[x for x in re.findall(r'<node[^>]*>',open('u.xml').read()) if f'text="{sys.argv[1]}"' in x]
a=list(map(int,re.findall(r'\d+',re.search(r'bounds="([^"]*)"',n[0]).group(1)))) if n else [0]*4
print((a[0]+a[2])//2,(a[1]+a[3])//2)
P
); [ "$X" = 0 ] || adb shell input tap $X $Y; sleep ${2:-3}; }
tapText "Zoom"; adb shell input tap $((W/2)) $((H/2)); adb shell input tap $((W/2)) $((H/2)); sleep 2; s 8-zoom; adb shell input keyevent 4; sleep 1
tapText "See the fabric in 3D" 5; s 9-cloth; sleep 1; s 10-later; adb shell input swipe $((W*3/10)) $((H*45/100)) $((W*7/10)) $((H*50/100)) 900 & sleep .8; s 11-turn; wait; adb shell input keyevent 3; sleep 1; adb shell am start -n $P/.MainActivity; sleep 3; s 12-back; adb shell input keyevent 4; sleep 1
adb shell am start -a android.intent.action.VIEW -d https://luxurytouchdress.pages.dev/bn/design/lt-13-pink-garden $P; sleep 3; s 13-link
t 75 $NB; s 14-bag
if [ "$2" = order ]; then
  edit(){ adb shell uiautomator dump /sdcard/u.xml >/dev/null; adb pull -q /sdcard/u.xml u.xml 2>/dev/null; read X Y < <(python3 - "$1" "$2" <<'P'
import re,sys
n=[x for x in re.findall(r'<node[^>]*>',open('u.xml').read()) if (sys.argv[1]=='box' and 'EditText' in x) or (sys.argv[1]!='box' and f'text="{sys.argv[1]}"' in x)]
i=int(sys.argv[2]); a=list(map(int,re.findall(r'\d+',re.search(r'bounds="([^"]*)"',n[i]).group(1)))) if len(n)>i else [0,0,0,0]
print((a[0]+a[2])//2,(a[1]+a[3])//2)
P
); [ "$X" = 0 ] || adb shell input tap $X $Y; sleep 1.5; }
  edit box 0; adb shell input text TEST; adb shell input keyevent 4; sleep 1; edit box 1; adb shell input text 01712345678; adb shell input keyevent 4; sleep 1; up 45; edit box 2; adb shell input text Test%sorder%sdelete; adb shell input keyevent 4; sleep 1; up; edit "Order now" 0; sleep 6; s 15-sent
fi
adb shell pidof $P > shots/pid.txt; adb logcat -d -s AndroidRuntime:E LuxuryTouch:E > shots/log.txt; cat shots/log.txt; grep -qE 'FATAL|3D' shots/log.txt && exit 1; test -s shots/pid.txt
