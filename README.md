# BionicAutos

Team 4909's FRC autonomous route-planning workspace.

## 2026 REBUILT planner

- Alliance-aware field coordinates using FIRST's published 2026 AprilTag frame (Blue at X=0, Red at maximum X), with selectable welded and AndyMark perimeter dimensions. The planner defaults to AndyMark, which FIRST lists for NE FIRST; confirm the actual event perimeter.
- Smoothed Catmull-Rom waypoint paths sampled at approximately 4.5 cm intervals.
- Rectangular robot-footprint collision checks using oriented polygon intersection, including the optional front-only deployed-intake extension and field boundaries.
- BUMPS are traversable terrain with a configurable crossing-speed cap; TRENCHES are passable only when configured robot height and projected width fit the published underpass clearance.
- Curvature-based limits for centripetal acceleration and angular speed, plus swerve module-speed constraints from configured module geometry.
- Forward/backward velocity parameterization using acceleration and braking limits.
- Conservative collision inflation from pose standard deviations, heading uncertainty, camera latency, and control-loop period.
- Collision-gated CSV export of sampled timed states (field X/Y in meters, heading, speed, curvature, and angular velocity), with FIRST, center, or configured custom coordinate origin.
- Simplified motor-force, current-limit, battery-sag, friction, and center-of-gravity tipping estimates when the necessary configuration values are supplied.
- Preserved 2025 REEFSCAPE replay at [reefscape.html](./reefscape.html).

## Robot settings

Configure the robot in [Robot Settings](./settings.html). The planner reads the same-origin \`bionicautos.robotConfig.v1\` localStorage profile. Open both pages in the same browser profile. Profiles can be exported/imported as JSON.

Measured robot speed and acceleration are preferred. Motor-derived speed and acceleration are estimates. The motor estimate uses motor free RPM, stall torque/current, current limit, gear reduction, wheel diameter, motor count, drivetrain efficiency, robot mass, and an approximate battery resistance model. Traction and tipping caps require coefficient of friction, mass, CG height/offsets, wheelbase, and track width. Yaw acceleration also uses configured yaw inertia; swerve steering speed uses steering free RPM and reduction. Localization standard deviations and camera/control latency expand the collision envelope.

## Known limitations

This is a planning prototype, not a full physics simulator or competition-certified path generator:
- The field dimensions and AprilTag coordinate frame are based on FIRST's 2026 official references. Hub centers and trench centerlines use FIRST's published AprilTag coordinates. Hub, BUMP, TRENCH, and DEPOT dimensions use nominal game-manual measurements. The official STEP model is linked below but has not yet been parsed into the planner. BUMP centers and several perimeter/outpost/depot/tower footprints remain approximate; use the CAD model before relying on clearance checks near those elements.
- The spline can overshoot between sparse or sharply turning waypoints. Add enough points to define the intended route and inspect the plotted path.
- The dynamics model is simplified. It does not yet model motor thermal limits, per-wheel current allocation, steering acceleration, wheel scrub, tire/carpet hysteresis, detailed voltage/current transients, suspension, or full rigid-body equations.
- Center-of-gravity tipping limits are conservative approximations. Robot mass and CG should come from CAD or measurement.
- Mechanism delay is not scheduled because route waypoints do not yet have mechanism actions.
- The CSV export is a sampled state table, not a native PathPlanner/Choreo file. It does not generate robot code or schedule mechanism actions. Mechanism delays are not scheduled because waypoints do not yet have action annotations.

Use official [field CAD and drawings](https://www.firstinspires.org/resources/library/frc/playing-field), then validate paths in WPILib/PathPlanner or Choreo simulation and on the real robot under team supervision.

BUMPS are not treated as solid obstacles because robots drive over them; their speed cap defaults to 1.0 m/s and can be changed in Robot Settings. TRENCH underpasses use the game-manual 22.25 in height and 50.34 in opening-width limits. The robot must have a valid configured height to receive underpass clearance.

## Planner tests

Run the regression suite with `node --test planner-core.test.mjs`. GitHub Actions runs the same suite on pushes to `main`.

## 2025 archive

The previous REEFSCAPE simulator remains at [reefscape.html](./reefscape.html). Its replay data and geometry are season-specific.

## References

- [2026 REBUILT game manual](https://firstfrc.blob.core.windows.net/frc2026/Manual/2026GameManual.pdf)
- [FIRST official playing-field assets](https://www.firstinspires.org/resources/library/frc/playing-field)
- [Official 2026 REBUILT field STEP model](https://firstfrc.blob.core.windows.net/frc2026/FieldAssets/FE-2026-rev-rebuilt-playing-field.step)
- [2026 field dimension drawings](https://firstfrc.blob.core.windows.net/frc2026/FieldAssets/2026-field-dimension-dwgs.pdf)
