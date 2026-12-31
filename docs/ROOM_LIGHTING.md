# Software rendering and room lighting

Leather CAD uses Atelier’s room environment for the 3D bench. With a GPU,
Three.js computes the reflection map locally. On a software WebGL renderer
this can occupy the browser for seconds. For these renderers the 3D panel
can fetch a 205,483-byte copy of the same filtered room. It is a separate
asset, loaded only once the person opens the 3D view. It contains no
document data.

Atelier accepts an optional loader for the stock room, handles late results
and owns the texture. The normal room generator remains available when the
browser is offline, on 2G, using Data Saver, running another Three.js
revision or missing the required APIs. A failed download or decode also
falls back. The request has a 1.8-second timeout. A still or film started
before the download completes uses the local generator immediately.

## Maintaining the resource

The source is Three.js r188’s MIT-licensed `RoomEnvironment` and
`PMREMGenerator.fromScene(room, 0.04)`. See
[`public/licenses/three-LICENSE.txt`](../public/licenses/three-LICENSE.txt).
The checked-in resource uses half-float samples at all six mip levels for
each of the six cube faces. The generator checks that all three colour
channels match and alpha is opaque. It stores each neutral sample once
using a reversible spatial predictor and gzip. There is no quantisation.

From the project root with dependencies installed, run

```sh
node scripts/build-room-map.mjs
pnpm exec vitest run room-map
```

Set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` for a system Chromium. The
script uses SwiftShader and only reads local, pinned Three.js modules.
A browser or shader update can change the reference values. Compare all
faces and captures with live generation before accepting a checksum change.
When updating Three.js, check the orientation, face format, roughness
levels, room blur and loader guard before regenerating the asset. The
application build does not regenerate it.
