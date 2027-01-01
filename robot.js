// The numbers of robot 4909, taken from the CAD design. The design is in mm with its origin on the front rail;
// here it is in metres round the middle of the drivebase. Local -Y is the intake end, +Y the scoring end, +X the climber side.
export const mm = v => v / 1000;
export const Y0 = 330.2;
export const D = (x, y, z) => [x / 1000, (y - Y0) / 1000, z / 1000];
export const HALF = (330.2 + 92.075) / 1000;           // bumper, middle to outside
export const BUMPER = [0.04597, 0.16459];              // bottom and top
export const WHEEL = 0.235;                            // swerve wheel, middle to middle / 2
export const LANE = -0.197;                            // the coral lane, off to one side
export const PIVOT = [81.28, 305.562];                 // intake arm pivot (y, z)
export const ARM = { down: 1.4, stowed: 122.4, speed: 230 };
export const LIFT = { max: 0.803, v: 1.15, a: 7, L1: 0.17, L2: 0.278, L3: 0.480, L4: 0.798, algaeHigh: 0.2015 };
export const STICK = { pivot: [622, 590], len: 0.305, x: -0.3206, speed: 260 };
export const CLIMB = { hinge: [304.8, 381, 462.28], out: 2, in: 104 };
// Intake rollers in the arm's own axes: y, z, radius, where the wheels are along X, stiffness per contact, grip
export const ROLLERS = [
  { id: 'front', y: -361.41, z: 146.28, r: 0.0635, spans: [[-0.256, 0.256]], k: 300, core: 5, mu: 1.0, dir: 1 },
  { id: 'middle', y: -258.6, z: 217.2, r: 0.0508, spans: [[-0.235, -0.158], [0.048, 0.236]], k: 300, core: 5, mu: 1.0, dir: 1 },
  { id: 'top', y: -146.21, z: 310.5, r: 0.0508, spans: [[-0.262, -0.132]], k: 300, core: 5, mu: 1.0, dir: 1 },
  { id: 'kicker', y: -254, z: 40.64, r: 0.028, spans: [[-0.228, 0.228]], k: 1500, cap: 0.02, mu: 1.4, dir: -1 },
];
export const ROLLER_V = 2.7;
// Side plates of the arm, outline in (y, z)
export const PLATE = [[-254, 14.5], [-270, 21], [-279, 40.6], [-278, 62], [-298, 120], [-309, 165], [-326, 204], [-326, 226], [-311, 256], [-298, 284], [-251, 331], [-204, 368], [-160, 352], [-125, 350], [81.28, 356], [132, 305], [81.28, 255], [37, 210], [-14, 172], [-95, 171.6], [-100, 143], [-122, 110], [-150, 92], [-236, 22]];
export const INDEX_PLATE = [[31, 175.4], [153.85, 198.76], [271.78, 221.33], [271.78, 325], [273.4, 383.2], [232.9, 383.2], [232.9, 340.36], [193, 340.36], [160, 360.14], [100, 360.14], [84, 376], [44, 372], [31, 350]];
export const SCORER_PLATE = [[282, 246], [290, 230], [301, 227], [518, 263], [602, 257], [625, 268], [631, 300], [631, 445], [657, 588], [657, 622], [641, 635], [605, 622], [588, 600], [566, 543], [550, 450], [503, 515], [461, 515], [378, 431], [290, 328], [282, 315]];
