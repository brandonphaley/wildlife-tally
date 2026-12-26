# Wildlife Tally Illustrated

A second, more graphical version of Wildlife Tally. The original app is untouched and this one runs beside it.

- **Parks:** all 65 U.S. national parks on 62 WPA-style posters (a few neighbors share one), including Chiricahua and Ocmulgee Mounds.
- **Record:** photos of tracks and scat, GPS spots, an offline map and GIS files.
- **Find:** a track finder and a scat finder, each limited to the park you are in.
- **Play:** Team, Every Animal (head to head, all animals count for everyone), Fantasy Team and Pick an Animal, with optional Scat and Tracks modes. Scoring matches the original.
- **Field Guide:** 168 animals with tracks shown to scale in mud, sand or snow, scat and sign, habitat, active hours, look-alikes and viewing distance.
- **Track finder:** pick a print shape and length to see what could have made it.
- **Offline:** open it once online and it keeps working without a signal.

It is plain HTML, CSS and JavaScript with no build step. To try it locally, run `python3 -m http.server` in this folder and open http://localhost:8000.

Journals are saved on the device. If the original app's journals are found in the same browser and at the same web address, the home screen offers to copy them in. The original copy is only ever read.
