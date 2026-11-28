# Copies the app icon into the generated Android project and sets the icon background colour.
import os, shutil

RES = "android/app/src/main/res"
for d in sorted(os.listdir("icons")):
    dest = os.path.join(RES, d)
    os.makedirs(dest, exist_ok=True)
    for f in os.listdir(os.path.join("icons", d)):
        shutil.copy(os.path.join("icons", d, f), os.path.join(dest, f))

os.makedirs(os.path.join(RES, "values"), exist_ok=True)
with open(os.path.join(RES, "values", "ic_launcher_background.xml"), "w") as fh:
    fh.write('<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#0F0827</color>\n</resources>\n')
print("Icon applied")
