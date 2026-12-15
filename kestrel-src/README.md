# Kestrel · The Tidewater Line

[Open the ride](https://kaipeterhoffman-droid.github.io/VR-fun/kestrel/) in Meta Quest Browser or a desktop browser with WebGL 2. Run No. 27 from Pine Reach to Gull Point in roughly two minutes at the default throttle setting. The controls and pressure curve are simplified for a short ride. A simulated fireman tends the boiler and the station pilot assists with the final stop.

### Quest 3

Sit facing forward before choosing **Enter VR**. Use Touch controllers. Click either stick to recenter the cab.

| Action | Control |
| --- | --- |
| Depart, release brakes or start another trip after arrival | A |
| Add or reduce steam | Left stick up or down |
| Apply or release brake | Right stick up or down |
| Whistle | Hold B or grab the brass pull ring |
| Pause or resume | X |
| Toggle automatic driving | Y |

Reach for a lever or aim at it. The small indicator turns green when in range. Hold the trigger or side grip, then pull back to increase the setting or push forward to reduce it. Brass controls the regulator and red controls the brake. Release to leave the setting in place. Moving a lever or using a stick takes over from automatic driving.

### Desktop

Choose **Drive the train** to depart. Drag to look around and double-click to recenter. W and S change the regulator. Up and down change the brake. Hold Space for the whistle. A toggles automatic driving and P pauses. Press C for the cab, side window, driving wheels, exterior and front views. H hides the controls and M mutes sound. Press Enter to set off again.

### Landscape

The trees nearest the track use tapered trunks, roots and individually placed boughs. `grove.js` builds these trees and the trackside plants in strips. Detailed crowns and distant silhouettes overlap from 31 to 47 metres along the line. The two eyes share that transition in VR. The `boughs` texture contains four rows of four tiles. Conifers, deciduous trees, undergrowth and meadow plants each have a row. The `timberline` texture holds eight distant silhouettes.

`route.js` places the vegetation and rocks. The six boulder shapes in `outcrops.js` are stored at three resolutions in groups of six. The first group covers the hillsides, the second covers nearby rocks, and the third covers distant sections. Surface lighting, moss, leaf litter and shoreline wetness are in `light.js`.

### Build

The existing Pages workflow copies `public/kestrel/` directly. The editable source is here. The Three.js version is pinned independently of the other games. To rebuild, run these commands inside this directory.

```sh
npm install
npm run build
```

Serve the parent repository's public directory for testing. WebXR requires a secure origin. All art and audio are generated or stored locally. The resource list and Three.js license are in [Credits](../public/kestrel/CREDITS.txt).
