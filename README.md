# BionicAutos

Team 4909's FRC autonomous route-planning workspace.

## 2026 REBUILT planner

- Alliance-aware field coordinates using FIRST's published 2026 welded-field AprilTag frame (Blue at X=0, Red at X=651.22 in).
- Smoothed Catmull-Rom waypoint paths sampled at approximately 4.5 cm intervals.
- Rectangular robot-footprint collision checks using oriented polygon intersection, including the optional deployed-intake extension and field boundaries.
- Curvature-based limits for centripetal acceleration and angular speed, plus swerve module-speed constraints from configured module geometry.
- Forward/backward velocity parameterization using acceleration and braking limits.
- Simplified motor-force, current-limit, battery-sag, friction, and center-of-gravity tipping estimates when the necessary configuration values are supplied.
- Preserved 2025 REEFSCAPE replay at [reefscape.html](./reefscape.html).

## Robot settings

Configure the robot in [Robot Settings](./settings.html). The planner reads the same-origin \`bionicautos.robotConfig.v1\` localStorage profile. Open both pages in the same browser profile. Profiles can be exported/imported as JSON.

Measured robot speed and acceleration are preferred. Motor-derived speed and acceleration are estimates. The motor estimate uses motor free RPM, stall torque/current, current limit, gear reduction, wheel diameter, motor count, drivetrain efficiency, robot mass, and an approximate battery resistance model. Traction and tipping caps require coefficient of friction, mass, CG height, wheelbase, and track width.

## Known limitations

This is a planning prototype, not a full physics simulator or competition-certified path generator:
- The field dimensions and AprilTag coordinate frame are based on FIRST's 2026 official references. Hub centers are aligned to published AprilTag positions. Bump, trench, depot, and outpost footprints are nominal approximations pending exact import of the official CAD/STEP model.
- The spline can overshoot between sparse or sharply turning waypoints. Add enough points to define the intended route and inspect the plotted path.
- The dynamics model is simplified. It does not yet model motor thermal limits, per-wheel current allocation, steering acceleration, wheel scrub, tire/carpet hysteresis, detailed voltage/current transients, suspension, or full rigid-body equations.
- Center-of-gravity tipping limits are conservative approximations. Robot mass and CG should come from CAD or measurement.
- Mechanism delay is not scheduled because route waypoints do not yet have mechanism actions.
- The planner does not export PathPlanner or Choreo trajectories and does not generate robot code.

Use official [field CAD and drawings](https://www.firstinspires.org/resources/library/frc/playing-field), then validate paths in WPILib/PathPlanner or Choreo simulation and on the real robot under team supervision.

## Planner tests

Run the regression suite with `node --test planner-core.test.mjs`. GitHub Actions runs the same suite on pushes to `main`.

## 2025 archive

The previous REEFSCAPE simulator remains at [reefscape.html](./reefscape.html). Its replay data and geometry are season-specific.

## References

- [2026 REBUILT game manual](https://firstfrc.blob.core.windows.net/frc2026/Manual/2026GameManual.pdf)
- [FIRST official playing-field assets](https://www.firstinspires.org/resources/library/frc/playing-field)
- [2026 field dimension drawings](https://firstfrc.blob.core.windows.net/frc2026/FieldAssets/2026-field-dimension-dwgs.pdf)
