import ctypes as c
from pathlib import Path
from PIL import ImageGrab, ImageChops, ImageStat
import json, subprocess, sys, time
title=json.loads(Path("app/package.json").read_text(encoding="utf-8"))["productName"]
x11=c.CDLL('libX11.so.6')
xtest=c.CDLL('libXtst.so.6')
x11.XOpenDisplay.restype=c.c_void_p
d=c.c_void_p(x11.XOpenDisplay(None))
def key(name, down):
    code=x11.XKeysymToKeycode(d,x11.XStringToKeysym(name.encode()))
    xtest.XTestFakeKeyEvent(d,code,int(down),0)
    x11.XFlush(d)
def press(name,duration=.1):
    key(name,True)
    time.sleep(duration)
    key(name,False)
def snap(name):
    file='vendor/wine-'+name+'.png'
    subprocess.run(['magick','import','-window','root',file],check=True)
    print(Path(file).absolute(),Path(file).stat().st_size,flush=True)
def status():
    tree=subprocess.check_output(['xwininfo','-root','-tree'],text=True)
    return [l for l in tree.splitlines() if '("ben10.exe" "ben10.exe")' in l and title in l]
def frame():
    return ImageGrab.grab(bbox=(100,170,1340,780),xdisplay=None).convert('RGB').resize((100,60))
def wait_change(previous, name):
    for _ in range(30):
        time.sleep(.15)
        diff=ImageStat.Stat(ImageChops.difference(previous,frame()))
        if sum(diff.mean)>80:
            return
    raise AssertionError(name+' did not change the game view')
with open('vendor/wine-test.log','wb') as logfile:
    begun=time.monotonic()
    proc=subprocess.Popen(['wine',sys.argv[1]],stdout=logfile,stderr=logfile)
    try:
        for _ in range(50):
            time.sleep(.5)
            if status(): break
            if proc.poll() is not None: break
        print('App process window after %.2f s' % (time.monotonic()-begun),flush=True)
        for _ in range(72):
            img=ImageGrab.grab(bbox=(200,445,480,690),xdisplay=None)
            colors=img.getcolors(maxcolors=99999) or []
            n=sum(count for count,(r,g,b) in colors if g>=234 and 158<=r<=220 and b<70)
            if n>5000:break
            time.sleep(.25)
        assert n>5000, 'Main menu button missing'
        print('Menu button visible after %.2f s (pixels %d)' % (time.monotonic()-begun,n),flush=True)
        time.sleep(.6)
        snap('menu')
        print(status(),flush=True)
        assert status(), 'No game window detected'
        press('F11')
        time.sleep(1.5)
        print('After F11',status(),flush=True)
        assert any('1440x900+0+0' in line for line in status()), 'F11 failed'
        snap('full')
        menu=frame()
        press('Return')
        wait_change(menu, 'Play')
        time.sleep(2.5)
        snap('enter')
        press('Right',.4)
        press('Up')
        time.sleep(.15)
        snap('jump')
        time.sleep(.9)
        stage=frame()
        press('z')
        time.sleep(.4)
        press('e')
        time.sleep(.5)
        snap('dial')
        press('Tab')
        wait_change(stage, 'Omnitrix')
        time.sleep(.5)
        snap('omnitrix')
        wheel=frame()
        press('1')
        wait_change(wheel, 'Selecting Heatblast')
        time.sleep(1.1)
        snap('heatblast')
        key('Alt_L',True)
        press('F4')
        key('Alt_L',False)
        result=proc.wait(timeout=12)
        print('Exit status',result)
        assert result==0, 'Abnormal exit'
    finally:
        if proc.poll() is None:
            subprocess.run(['wineserver','-k'],check=False)
