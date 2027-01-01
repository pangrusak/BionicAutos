# BionicAutos

AI-assisted autonomous planning for FIRST Robotics Competition (FRC).

BionicAutos is an experimental project exploring how match strategy and robot constraints can be translated into practical autonomous routines for Team 4909.

## Goal

Make it easier to go from a high-level autonomous objective to a robot-ready routine:

1. Describe the intended strategy and scoring objective.
2. Plan a route using the robot's actual dimensions, drivetrain configuration, and field geometry.
3. Convert the plan into a structured autonomous routine.
4. Validate the routine in simulation before testing it on the robot.

## Status

Early development. This repository is the starting point for the project; implementation details, supported hardware, and workflow will be documented here as they are established.

## Important

Generated paths are suggestions, not proof of a safe or working autonomous. Any routine must be checked against the current field layout, robot configuration, drivetrain limits, and subsystem behavior, then tested in simulation and on the robot under appropriate supervision. Do not deploy generated routines directly to a competition robot without validation.

## Project context

BionicAutos is intended for FRC autonomous development. It is separate from full-match strategy simulation: a match strategy may include teleoperated actions, defense, and endgame behavior, while an autonomous routine must account for the autonomous period's rules, timing, and available robot actions.

## Development

This project is under active development. Setup instructions and technical documentation will be added once the implementation and dependencies are in place.
