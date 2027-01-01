// Game plans: different routes for 4909. Faces are numbered from the driver's side of the reef:
// 0 faces the drivers, 1 and 2 are on the drivers' right, 4 and 5 on their left, 3 faces the barge.
// feed: which coral station our human players use (R, L or both). faces: how much each reef face is liked.
// lv: how much each level is liked. angle: how the intake meets a coral lying on the carpet.
export const PLANS = {
  nearest: { name: 'Nearest everything', about: 'Closest coral, closest open branch, both stations feeding' },
  side: { name: 'Side-on pickups', about: 'Same as nearest, but it drives round to meet each coral broadside', angle: 'side' },
  shuttleR: { name: 'Right shuttle', about: 'Right station to the right reef faces, without turning round', angle: 'side', feed: 'R', faces: { 1: 1.6, 0: 0.6, 2: 0.6 }, keep: 1 },
  shuttleL: { name: 'Left shuttle', about: 'Left station to the left reef faces, without turning round', angle: 'side', feed: 'L', faces: { 5: 1.6, 0: 0.6, 4: 0.6 }, keep: 5 },
  front: { name: 'Front face', about: 'Both stations, scoring only on the three faces nearest the drivers', angle: 'side', faces: { 0: 1.8, 1: 1.2, 5: 1.2, 2: -1, 3: -2, 4: -1 } },
  back: { name: 'Barge-side loop', about: 'Laps the reef and scores on the far faces, away from partners', angle: 'side', faces: { 3: 1.8, 2: 1.4, 4: 1.4 } },
  l3: { name: 'L3 first', about: 'Short lifts: fills L3 and L2 before L4', angle: 'side', lv: { 4: 2.6, 3: 5, 2: 3.8 } },
  l1: { name: 'L1 trough', about: 'Dumps every coral in the trough at the nearest face', angle: 'side', level: 1 },
  algae: { name: 'Clear algae first', about: 'Knocks three algae off the reef, then runs coral', angle: 'side', algae: 3 },
  noclimb: { name: 'Coral to the buzzer', about: 'Skips the climb and keeps scoring', angle: 'side', climbAt: 0 },
};
