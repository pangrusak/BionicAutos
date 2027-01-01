# BionicAutos

BionicAutos is Team 4909's workspace for FRC autonomous strategy and route planning.

## Current season: 2026 REBUILT

The default page is a REBUILT field workspace with:
- Red/blue alliance orientation and click-to-place robot start / route waypoints.
- A robot footprint loaded from the saved Robot Settings profile.
- Approximate obstacle-clearance warnings using the configured robot dimensions.
- Route distance and simplified motion-time estimates using configured speed and acceleration limits.
- A preserved 2025 REEFSCAPE replay and analysis page at [reefscape.html](./reefscape.html).

## Robot configuration and planner integration

Open [Robot Settings](./settings.html) to enter robot dimensions, mass and center of gravity, drivetrain geometry, motor specifications, electrical limits, measured motion constraints, localization sensors, mechanism envelopes, and software/field assumptions. Profiles autosave in the current browser under \`bionicautos.robotConfig.v1\` and can be exported/imported as JSON.

The planner reads that same-origin profile and uses:
- Overall length and width to draw a robot footprint at the selected start pose.
- Overall dimensions to create a conservative circular clearance envelope for route checks against the current approximate field obstacle map.
- Planner speed/acceleration/deceleration caps, falling back to measured limits, to estimate route travel time.
- Motor free RPM, reduction, and wheel diameter only as a theoretical speed fallback when no measured speed is entered.

The profile is browser-local. Open the settings and planner pages on the same origin and in the same browser profile. After editing settings in another tab, the planner reloads the profile automatically; use **Reload profile** if needed.

## Important limitations

This is still an early planning aid, not a validated trajectory generator or full physics simulator:
- Field element locations are approximate and must be replaced with official dimensioned CAD coordinates.
- The clearance check treats the robot as a conservative circle derived from its rectangular footprint. It samples straight waypoint segments and does not model heading-dependent swept geometry, bumpers/mechanism deployment states, or exact obstacle shapes.
- Route timing is a simplified start/stop estimate. It does not implement full swerve/differential/mecanum kinematics, path curvature constraints, voltage/current simulation, wheel slip, battery sag, mechanism sequencing, localization uncertainty, or controller dynamics.
- The planner does not export PathPlanner/Choreo paths or robot code yet.

Use these results to find obviously bad sketches, not to certify an autonomous. Validate paths in official field CAD, robot simulation, and supervised practice.

## 2025 archive

The previous REEFSCAPE simulator remains available at [reefscape.html](./reefscape.html). Its 2025 replay data, statistics, robot model, and field geometry are season-specific and are not reused as REBUILT data.

## Official 2026 references

- [2026 REBUILT game manual](https://firstfrc.blob.core.windows.net/frc2026/Manual/2026GameManual.pdf)
- [FIRST official playing-field assets](https://www.firstinspires.org/resources/library/frc/playing-field)

## Development

The site is static HTML, CSS, and JavaScript. Open \`index.html\` through a local static server or host it on a static web host. The 2025 archive uses the bundled Three.js library.
