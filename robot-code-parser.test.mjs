import test from 'node:test';
import assert from 'node:assert/strict';
import {scanRobotFiles} from './robot-code-parser.mjs';

test('parses Java WPILib unit conversion constants',()=>{
  const found=scanRobotFiles([{name:'Constants.java',path:'src/Constants.java',size:100,text:'public static final double kTrackWidth = Units.inchesToMeters(24.0);\\npublic static final double kMaxSpeedMetersPerSecond = 4.5;'}]);
  assert.equal(found.length,2);
  assert.ok(Math.abs(found.find(x=>x.target==='trackWidthM').value-.6096)<1e-9);
  assert.equal(found.find(x=>x.target==='measuredMaxSpeedMps').value,4.5);
});

test('parses namespaced C++ units and WPILib unit literals',()=>{
  const found=scanRobotFiles([{name:'Constants.cpp',path:'Constants.cpp',size:200,text:'constexpr units::length::meter_t wheelbaseM = units::meter_t{0.62};\\nconstexpr units::length::meter_t kTrackWidth = 24_in;'}]);
  assert.equal(found.find(x=>x.target==='wheelbaseM').value,.62);
  assert.ok(Math.abs(found.find(x=>x.target==='trackWidthM').value-.6096)<1e-9);
});

test('parses nested JSON robot configuration',()=>{
  const found=scanRobotFiles([{name:'robot.json',path:'robot.json',size:200,text:'{"drive":{"wheelDiameterM":0.1016,"driveReduction":6.75,"driveCurrentLimitA":40}}'}]);
  assert.deepEqual(found.map(x=>x.target).sort(),['driveCurrentLimitA','driveReduction','wheelDiameterM']);
});

test('parses YAML mappings with trailing comments',()=>{
  const found=scanRobotFiles([{name:'robot.yaml',path:'robot.yaml',size:100,text:'trackWidthM: 0.61 # measured'}]);
  assert.equal(found[0].value,.61);
});

test('ignores oversized and unsupported files and does not guess unitless dimensions',()=>{
  const found=scanRobotFiles([{name:'huge.java',path:'huge.java',size:700000,text:'lengthM = 1.0;'},{name:'notes.txt',path:'notes.txt',size:20,text:'lengthM = 1.0;'},{name:'Constants.java',path:'Constants.java',size:20,text:'length = 24;'}]);
  assert.equal(found.length,0);
});
