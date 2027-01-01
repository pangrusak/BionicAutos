# BionicAutos

BionicAutos is Team 4909's workspace for FRC autonomous strategy and route planning.

## Current season: 2026 REBUILT

The default page is a lightweight REBUILT field workspace. It includes:
- A top-down field overview based on the 2026 REBUILT game manual's field illustration.
- Red/blue alliance orientation.
- Click-to-place robot start and route waypoints.
- A concise overview of the 2026 match periods and scoring concepts.
- A preserved 2025 REEFSCAPE replay and analysis page at [reefscape.html](./reefscape.html).

## Current limitations

The REBUILT workspace is a route sketcher, not a physics or game simulator. Field element placement is approximate and must not be used as dimensioned CAD. It does not currently perform collision checking, trajectory generation, robot-dynamics simulation, game-piece simulation, or scoring prediction. It intentionally does not draw a robot footprint because a verified 2026 Team 4909 robot configuration has not been added.

Before using a route for robot code, replace the diagram-derived field layout with coordinates from FIRST's official [field dimension drawings and CAD assets](https://www.firstinspires.org/resources/library/frc/playing-field), add the current robot CAD dimensions and drivetrain constraints, and validate generated trajectories in simulation and on the real robot under appropriate supervision.

## Robot configuration

Open [Robot Settings](./settings.html) to enter the robot's physical dimensions, mass and center of gravity, drivetrain geometry, motor specifications, electrical limits, measured motion constraints, localization sensors, mechanism envelopes, and software/field assumptions. Profiles autosave in the current browser and can be exported/imported as JSON. Unknown values remain blank rather than being guessed.

The settings page currently stores the configuration locally; the route sketcher does not yet consume these values for collision checking or trajectory generation. That integration is a separate next step.

## 2025 archive

The previous REEFSCAPE simulator remains available at [reefscape.html](./reefscape.html). Its 2025 replay data, statistics, robot model, and field geometry are season-specific and are not reused as REBUILT data.

## Official 2026 references

- [2026 REBUILT game manual](https://firstfrc.blob.core.windows.net/frc2026/Manual/2026GameManual.pdf)
- [FIRST official playing-field assets](https://www.firstinspires.org/resources/library/frc/playing-field)

## Development

The site is static HTML, CSS, and JavaScript. Open `index.html` through a local static server or host it on a static web host. The 2025 archive uses the bundled Three.js library.
