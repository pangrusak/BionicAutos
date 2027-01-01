import test from 'node:test';
import assert from 'node:assert/strict';
import { plannerObstacles } from './field-geometry.mjs';

test('3D-only CAD meshes never become 2.5D planner obstacles',()=>{
  const model={parts:[
    {id:'field',name:'Field carpet',category:'field',visualOnly:true,enabled:false,polygon:[{x:0,y:0},{x:2,y:0},{x:2,y:2}]},
    {id:'hub',name:'Hub',category:'hub',enabled:true,polygon:[{x:1,y:1},{x:2,y:1},{x:2,y:2}],zMin:0,zMax:1.2},
    {id:'disabled',name:'Ignored part',category:'solid',enabled:false,polygon:[{x:3,y:3},{x:4,y:3},{x:4,y:4}]},
    {id:'visual',name:'visual-only',category:'solid',visualOnly:true,enabled:true,polygon:[{x:5,y:5},{x:6,y:5},{x:6,y:6}]}
  ]};
  const obstacles=plannerObstacles(model);
  assert.equal(obstacles.length,1);
  assert.equal(obstacles[0].name,'Hub');
  assert.equal(obstacles[0].zMax,1.2);
});
