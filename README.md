# BionicAutos

Team 4909's FRC autonomous route-planning workspace.

## 2026 REBUILT planner

- Alliance-aware field coordinates using FIRST's published 2026 AprilTag frame (Blue at X=0, Red at maximum X), with selectable welded and AndyMark perimeter dimensions. The planner defaults to AndyMark, which FIRST lists for NE FIRST; confirm the actual event perimeter.
- Click to add route waypoints and drag the start marker or any numbered waypoint to refine the route; smoothed Catmull-Rom paths are sampled at approximately 4.5 cm intervals.
- Rectangular robot-footprint collision checks using oriented polygon intersection, including the optional front-only deployed-intake extension and field boundaries.
- BUMPS are traversable terrain with a configurable crossing-speed cap; TRENCHES are passable only when configured robot height and projected width fit the published underpass clearance.
- Curvature-based limits for centripetal acceleration and angular speed, plus swerve module-speed constraints from configured module geometry.
- Forward/backward velocity parameterization using acceleration and braking limits.
- Conservative collision inflation from pose standard deviations, heading uncertainty, camera latency, and control-loop period.
- Collision-gated CSV export of sampled timed states (field X/Y in meters, heading, speed, curvature, and angular velocity), with FIRST, center, or configured custom coordinate origin.
- Simplified motor-force, current-limit, battery-sag, friction, and center-of-gravity tipping estimates when the necessary configuration values are supplied.
- Preserved 2025 REEFSCAPE replay at [reefscape.html](./reefscape.html).

## Interactive 3D workspace

The 2026 planner now includes an interactive Three.js field view. Use **Open 3D view** in the main planner to orbit, pan, and zoom the field, inspect imported STEP triangle meshes, and play the planned route with a 3D robot envelope. Drag to orbit, Shift-drag or right-drag to pan, scroll to zoom, and double-click to reset the camera. The viewer uses the same field dimensions, route, robot footprint, and imported CAD data as the 2D planner.

The STEP worker now retains triangulated mesh positions and indices for 3D rendering in the browser's IndexedDB model. Field-only visual meshes are deliberately excluded from the existing 2.5D obstacle list.

This is the first 3D foundation, not the completed full simulator. The robot in the 3D planner is currently a dimensioned proxy, not a robot STEP assembly. Collision gating still uses the existing 2.5D footprint/height approximation. Continuous triangle-mesh collision, articulated mechanism CAD, contact/rigid-body physics, motor and wheel dynamics, and validated mechanism animation are not implemented yet.

## Robot settings

Configure the robot in [Robot Settings](./settings.html). The planner reads the same-origin \`bionicautos.robotConfig.v1\` localStorage profile. Open both pages in the same browser profile. Profiles can be exported/imported as JSON.

Measured robot speed and acceleration are preferred. Motor-derived speed and acceleration are estimates. The motor estimate uses motor free RPM, stall torque/current, current limit, gear reduction, wheel diameter, motor count, drivetrain efficiency, robot mass, and an approximate battery resistance model. Traction and tipping caps require coefficient of friction, mass, CG height/offsets, wheelbase, and track width. Yaw acceleration also uses configured yaw inertia; swerve steering speed uses steering free RPM and reduction. Localization standard deviations and camera/control latency expand the collision envelope.

## Known limitations

This is a planning prototype, not a full physics simulator or competition-certified path generator:
- Without an imported CAD file, the built-in field model uses nominal game-manual dimensions and approximate placements. Open [Integrations](./integrations.html), fetch or select FIRST's official STEP file, and import it with the browser-based Open CASCADE worker. The importer derives 2D convex-hull footprints from named CAD meshes, lets you classify/enable components, and stores the selected geometry in this browser's IndexedDB. The planner then uses the imported footprints for rendering, collision checks, and BUMP/TRENCH terrain rules. Each mesh also retains its vertical Z interval, so overhead geometry above the configured robot height is not treated as a floor-level collision. All non-field components are enabled by default, including unnamed parts; broad carpet/floor meshes are filtered by area. Smaller meshes use a convex hull of all vertices; very large meshes use a conservative bounding rectangle. This is a 2.5D vertical-clearance approximation, not exact triangle-mesh 3D collision detection. Verify X/Y orientation and review classifications before trusting clearances.
- The spline can overshoot between sparse or sharply turning waypoints. Add enough points to define the intended route and inspect the plotted path.
- The dynamics model is simplified. It does not yet model motor thermal limits, per-wheel current allocation, steering acceleration, wheel scrub, tire/carpet hysteresis, detailed voltage/current transients, suspension, or full rigid-body equations.
- Center-of-gravity tipping limits are conservative approximations. Robot mass and CG should come from CAD or measurement.
- Mechanism delay is not scheduled because route waypoints do not yet have mechanism actions.
- Export supports PathPlanner 2025.0 `.path` files, sampled CSV/JSON states, and a generated Java class containing timed state arrays. PathPlanner geometry is exported as cubic Bézier control points with global constraints and tangent rotation targets; PathPlanner will re-parameterize the path, so its final runtime timing may differ from BionicAutos' estimate. Choreo export is not implemented.
- Waypoints can carry PathPlanner named-command event markers. The named commands must already be registered in the robot project. BionicAutos does not generate those mechanism commands, model their execution time, or add mechanism delays to the estimated route duration.

Use official [field CAD and drawings](https://www.firstinspires.org/resources/library/frc/playing-field), then validate paths in WPILib/PathPlanner or Choreo simulation and on the real robot under team supervision.

BUMPS are not treated as solid obstacles because robots drive over them; their speed cap defaults to 1.0 m/s and can be changed in Robot Settings. TRENCH underpasses use the game-manual 22.25 in height and 50.34 in opening-width limits. The robot must have a valid configured height to receive underpass clearance.

## CAD and robot-code integrations

- STEP import uses `@sunbox/occt-import-js` 0.0.29 (Open CASCADE WebAssembly) in a module worker. The official FIRST STEP asset is linked below. If browser CORS prevents direct fetch, download the file from FIRST and select it locally. CAD geometry is not uploaded; it is stored in IndexedDB in the current browser.
- The importer checks the CAD model's XY extents against the selected field perimeter, supports X/Y flips for AprilTag-frame alignment, and exposes component classification (solid, HUB, BUMP, TRENCH, outpost, depot, tower, or ignore). It creates 2D convex-hull footprints from triangulated mesh vertices. This is a conservative 2D approximation, not full 3D continuous collision detection; review the part list and verify the alliance/table-side orientation.
- Robot code can be scanned from a GitHub repository or a local directory. Public GitHub repositories use raw file reads; private repositories require a read-only Contents token which is used in memory only. Local directory handles are saved in this browser where the File System Access API is supported. The scanner recognizes selected Java/C++/JSON/YAML/TOML constant names and explicit unit conversions, then requires review before applying values. Opening Integrations automatically refreshes public GitHub links and locally linked folders when permission is already granted. Use the refresh buttons to re-scan on demand; private GitHub repositories require the read-only token to be re-entered. The source commit SHA is recorded. This is page-open/manual refresh, not continuous background sync. It does not execute or build code, infer unrecognized constants, or push changes.
- Code scanning is heuristic. Imported constants should be compared with the actual robot code, measured robot, and deployed revision. No code is uploaded or pushed by this feature.

## Planner tests

Run the regression suite with `node --test planner-core.test.mjs`. GitHub Actions runs the same suite on pushes to `main`.

## 2025 archive

The previous REEFSCAPE simulator remains at [reefscape.html](./reefscape.html). Its replay data and geometry are season-specific.

## References

- [2026 REBUILT game manual](https://firstfrc.blob.core.windows.net/frc2026/Manual/2026GameManual.pdf)
- [FIRST official playing-field assets](https://www.firstinspires.org/resources/library/frc/playing-field)
- [Official 2026 REBUILT field STEP model](https://firstfrc.blob.core.windows.net/frc2026/FieldAssets/FE-2026-rev-rebuilt-playing-field.step)
- [2026 field dimension drawings](https://firstfrc.blob.core.windows.net/frc2026/FieldAssets/2026-field-dimension-dwgs.pdf)
