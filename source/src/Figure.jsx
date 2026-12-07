import { useEffect, useState } from 'react'
import bench1 from './bench1.webp'
import bench2 from './bench2.webp'
import seat1 from './seat1.webp'
import seat2 from './seat2.webp'
import row1 from './row1.webp'
import row2 from './row2.webp'
import french1 from './french1.webp'
import french2 from './french2.webp'
import incline1 from './incline1.webp'
import incline2 from './incline2.webp'
import lateral1 from './lateral1.webp'
import lateral2 from './lateral2.webp'
import dbsquat1 from './dbsquat1.webp'
import dbsquat2 from './dbsquat2.webp'
import dblunge1 from './dblunge1.webp'
import dblunge2 from './dblunge2.webp'
import row21 from './row21.webp'
import row22 from './row22.webp'
import bsquat1 from './bsquat1.webp'
import bsquat2 from './bsquat2.webp'
import bdead1 from './bdead1.webp'
import bdead2 from './bdead2.webp'
import brdl1 from './brdl1.webp'
import brdl2 from './brdl2.webp'
import bbench1 from './bbench1.webp'
import bbench2 from './bbench2.webp'
import bohp1 from './bohp1.webp'
import bohp2 from './bohp2.webp'
import brow1 from './brow1.webp'
import brow2 from './brow2.webp'
import blunge1 from './blunge1.webp'
import blunge2 from './blunge2.webp'
import curl1 from './curl1.webp'
import curl2 from './curl2.webp'

// the user's own drawn frames: [bottom, top] of the movement, crossfaded
const IMG_POSES = { dbBench: [bench1, bench2], dbSeated: [seat1, seat2], dbRow: [row1, row2], curl: [curl1, curl2],
  french: [french1, french2], dbIncline: [incline1, incline2], lateral: [lateral1, lateral2],
  dbSquat: [dbsquat1, dbsquat2], dbLunge: [dblunge1, dblunge2], dbRow2: [row21, row22],
  squat: [bsquat1, bsquat2], deadlift: [bdead1, bdead2], rdl: [brdl1, brdl2], bench: [bbench1, bbench2],
  ohp: [bohp1, bohp2], row: [brow1, brow2], lunge: [blunge1, blunge2] }

const INK = '#2B1B3A', FRONT = '#FF8A3D', BACK = '#FF5E8A', BODY = '#FF6F61'

// standing legs + torso, side view
const S = { h: [60, 28], n: [60, 38], p: [60, 68], k1: [58, 89], f1: [57, 110], k2: [62, 89], f2: [63, 110] }
const hang = { e1: [61, 53], w1: [62, 70], e2: [61, 53], w2: [62, 70] }
const bench = { bench: [36, 80, 64] }
const lie = { h: [94, 70], n: [84, 74], p: [50, 74], k1: [32, 86], f1: [30, 110], k2: [34, 86], f2: [33, 110], ...bench }
// lying on the floor, knees bent, feet flat (no bench)
const floorLie = { h: [94, 100], n: [84, 102], p: [50, 102], k1: [34, 84], f1: [24, 110], k2: [36, 84], f2: [26, 110] }
const sqDown = { h: [62, 49], n: [56, 58], p: [42, 86], k1: [64, 88], f1: [59, 110], k2: [67, 88], f2: [62, 110] }
const lungeDown = { h: [58, 42], n: [58, 52], p: [58, 82], k1: [46, 104], f1: [30, 107], k2: [80, 84], f2: [80, 110] }
const rowBody = { h: [85, 44], n: [76, 50], p: [50, 68], k1: [58, 89], f1: [56, 110], k2: [61, 89], f2: [59, 110] }
const seat = { h: [56, 38], n: [56, 48], p: [56, 78], k1: [74, 80], f1: [74, 110], k2: [77, 80], f2: [77, 110], box: [44, 80, 22] }
const bar = (x, y) => ({ plate: [x, y] })
const db2 = (a, b) => ({ db: [a, b] })

// front view: shoulders s1/s2, legs apart
const F = { front: true, h: [60, 26], n: [60, 36], s1: [49, 39], s2: [71, 39], p: [60, 68], k1: [53, 89], f1: [51, 110], k2: [67, 89], f2: [69, 110] }
const armsOut = { e1: [34, 40], w1: [18, 42], e2: [86, 40], w2: [102, 42] }

export const POSES = {
  squat: [
    { ...sqDown, e1: [46, 64], w1: [54, 56], e2: [47, 65], w2: [55, 56], ...bar(54, 56) },
    { ...S, e1: [48, 44], w1: [56, 36], e2: [50, 46], w2: [57, 36], ...bar(57, 36) },
  ],
  deadlift: [
    { h: [75, 50], n: [66, 56], p: [42, 80], k1: [62, 92], f1: [58, 110], k2: [65, 92], f2: [61, 110], e1: [67, 72], w1: [67, 88], e2: [67, 72], w2: [67, 88], ...bar(67, 94) },
    { ...S, ...hang, ...bar(62, 72) },
  ],
  rdl: [
    { h: [87, 54], n: [77, 58], p: [48, 66], k1: [58, 88], f1: [57, 110], k2: [61, 88], f2: [60, 110], e1: [77, 73], w1: [77, 88], e2: [77, 73], w2: [77, 88], ...bar(77, 90) },
    { ...S, ...hang, ...bar(62, 72) },
  ],
  bench: [
    { ...lie, e1: [72, 86], w1: [78, 66], e2: [72, 86], w2: [78, 66], ...bar(78, 64) },
    { ...lie, e1: [83, 58], w1: [82, 42], e2: [83, 58], w2: [82, 42], ...bar(82, 40) },
  ],
  ohp: [
    { ...S, e1: [54, 52], w1: [62, 38], e2: [55, 53], w2: [63, 38], ...bar(62, 36) },
    { ...S, e1: [61, 24], w1: [61, 8], e2: [62, 24], w2: [62, 8], ...bar(61, 8) },
  ],
  row: [
    { ...rowBody, e1: [76, 66], w1: [76, 82], e2: [76, 66], w2: [76, 82], ...bar(76, 84) },
    { ...rowBody, e1: [64, 56], w1: [72, 68], e2: [64, 56], w2: [72, 68], ...bar(72, 70) },
  ],
  lunge: [
    { ...lungeDown, e1: [48, 58], w1: [56, 50], e2: [49, 59], w2: [57, 50], ...bar(56, 50) },
    { ...S, e1: [48, 44], w1: [56, 36], e2: [50, 46], w2: [57, 36], ...bar(57, 36) },
  ],
  floorPress: [
    { ...floorLie, e1: [72, 108], w1: [76, 90], e2: [72, 108], w2: [76, 90], ...db2(true, true) },
    { ...floorLie, e1: [83, 86], w1: [83, 70], e2: [83, 86], w2: [83, 70], ...db2(true, true) },
  ],
  floorPullover: [
    { ...floorLie, e1: [106, 98], w1: [118, 99], e2: [107, 99], w2: [119, 100], ...db2(false, true) },
    { ...floorLie, e1: [85, 86], w1: [85, 70], e2: [86, 86], w2: [86, 70], ...db2(false, true) },
  ],
  floorFly: [
    { ...floorLie, e1: [86, 106], w1: [90, 108], e2: [86, 106], w2: [90, 108], ...db2(true, true) },
    { ...floorLie, e1: [83, 86], w1: [83, 70], e2: [83, 86], w2: [83, 70], ...db2(true, true) },
  ],
  dbBench: [
    { ...lie, e1: [72, 88], w1: [76, 68], e2: [72, 88], w2: [76, 68], ...db2(true, true) },
    { ...lie, e1: [83, 58], w1: [83, 42], e2: [83, 58], w2: [83, 42], ...db2(true, true) },
  ],
  dbSeated: [
    { ...seat, e1: [58, 64], w1: [62, 48], e2: [59, 64], w2: [63, 48], ...db2(true, true) },
    { ...seat, e1: [57, 32], w1: [57, 16], e2: [58, 32], w2: [58, 16], ...db2(true, true) },
  ],
  dbRow: [
    { h: [86, 50], n: [76, 54], p: [46, 66], k1: [46, 88], f1: [46, 110], k2: [66, 78], f2: [88, 78], e1: [80, 66], w1: [82, 78], e2: [74, 70], w2: [74, 86], box: [62, 80, 40], ...db2(false, true) },
    { h: [86, 50], n: [76, 54], p: [46, 66], k1: [46, 88], f1: [46, 110], k2: [66, 78], f2: [88, 78], e1: [80, 66], w1: [82, 78], e2: [62, 58], w2: [68, 70], box: [62, 80, 40], ...db2(false, true) },
  ],
  curl: [
    { ...S, e1: [60, 54], w1: [62, 71], e2: [61, 54], w2: [63, 71], ...db2(true, true) },
    { ...S, e1: [60, 54], w1: [70, 41], e2: [61, 54], w2: [71, 41], ...db2(true, true) },
  ],
  french: [
    { ...seat, e1: [60, 28], w1: [48, 40], e2: [61, 28], w2: [49, 40], ...db2(false, true) },
    { ...seat, e1: [57, 32], w1: [57, 15], e2: [58, 32], w2: [58, 15], ...db2(false, true) },
  ],
  fly: [
    { ...F, bench: [50, 14, 20, 'v'], ...armsOut, ...db2(true, true) },
    { ...F, bench: [50, 14, 20, 'v'], e1: [46, 32], w1: [56, 30], e2: [74, 32], w2: [64, 30], ...db2(true, true) },
  ],
  lateral: [
    { ...F, e1: [45, 55], w1: [44, 72], e2: [75, 55], w2: [76, 72], ...db2(true, true) },
    { ...F, ...armsOut, ...db2(true, true) },
  ],
  dbSquat: [
    { ...sqDown, e1: [58, 74], w1: [60, 90], e2: [59, 74], w2: [61, 90], ...db2(true, true) },
    { ...S, ...hang, ...db2(true, true) },
  ],
  dbLunge: [
    { ...lungeDown, e1: [59, 68], w1: [60, 85], e2: [60, 68], w2: [61, 85], ...db2(true, true) },
    { ...S, ...hang, ...db2(true, true) },
  ],
  dbRow2: [
    { ...rowBody, e1: [76, 66], w1: [76, 82], e2: [77, 66], w2: [77, 82], ...db2(true, true) },
    { ...rowBody, e1: [64, 56], w1: [72, 68], e2: [65, 56], w2: [73, 68], ...db2(true, true) },
  ],
  // --- гантели, новые ---
  concCurl: [
    { ...seat, e1: [62, 64], w1: [74, 78], e2: [70, 74], w2: [71, 92], ...db2(false, true) },
    { ...seat, e1: [62, 64], w1: [74, 78], e2: [70, 74], w2: [64, 58], ...db2(false, true) },
  ],
  frenchLying: [
    { ...lie, e1: [84, 57], w1: [95, 62], e2: [85, 57], w2: [96, 62], ...db2(false, true) },
    { ...lie, e1: [84, 57], w1: [84, 40], e2: [85, 57], w2: [85, 40], ...db2(false, true) },
  ],
  kickback: [
    { ...rowBody, e1: [76, 66], w1: [78, 80], e2: [63, 58], w2: [65, 74], ...db2(false, true) },
    { ...rowBody, e1: [76, 66], w1: [78, 80], e2: [63, 58], w2: [47, 53], ...db2(false, true) },
  ],
  dbOhp: [
    { ...S, e1: [52, 52], w1: [58, 37], e2: [54, 53], w2: [61, 37], ...db2(true, true) },
    { ...S, e1: [59, 24], w1: [58, 8], e2: [61, 24], w2: [61, 8], ...db2(true, true) },
  ],
  frontRaise: [
    { ...S, ...hang, ...db2(true, true) },
    { ...S, e1: [61, 53], w1: [62, 70], e2: [73, 42], w2: [87, 44], ...db2(true, true) },
  ],
  rearFly: [
    { ...rowBody, e1: [76, 66], w1: [76, 82], e2: [77, 66], w2: [77, 82], ...db2(true, true) },
    { ...rowBody, e1: [79, 54], w1: [83, 46], e2: [80, 54], w2: [85, 46], ...db2(true, true) },
  ],
  shrug: [
    { ...F, e1: [45, 55], w1: [44, 72], e2: [75, 55], w2: [76, 72], ...db2(true, true) },
    { ...F, n: [60, 33], s1: [49, 33], s2: [71, 33], e1: [45, 49], w1: [44, 66], e2: [75, 49], w2: [76, 66], ...db2(true, true) },
  ],
  dbRdl: [
    { h: [87, 54], n: [77, 58], p: [48, 66], k1: [58, 88], f1: [57, 110], k2: [61, 88], f2: [60, 110], e1: [77, 73], w1: [77, 88], e2: [78, 73], w2: [78, 88], ...db2(true, true) },
    { ...S, ...hang, ...db2(true, true) },
  ],
  pullover: [
    { ...lie, e1: [99, 67], w1: [113, 66], e2: [100, 68], w2: [114, 67], ...db2(false, true) },
    { ...lie, e1: [85, 57], w1: [85, 41], e2: [86, 57], w2: [86, 41], ...db2(false, true) },
  ],
  dbCalf: [
    { ...S, ...hang, ...db2(true, true) },
    { h: [60, 23], n: [60, 33], p: [60, 63], k1: [58, 85], f1: [57, 106], k2: [62, 85], f2: [63, 106], e1: [61, 48], w1: [62, 65], e2: [61, 48], w2: [62, 65], ...db2(true, true) },
  ],
  // --- кисть ---
  wrist: [
    { ...seat, e1: [62, 64], w1: [74, 78], e2: [64, 76], w2: [84, 76], hand: [90, 84], ...db2(false, true) },
    { ...seat, e1: [62, 64], w1: [74, 78], e2: [64, 76], w2: [84, 76], hand: [90, 68], ...db2(false, true) },
  ],
  farmer: [
    { ...S, ...hang, ...db2(true, true) },
    { ...S, h: [60, 27], n: [60, 37], e1: [61, 52], w1: [62, 69], e2: [61, 52], w2: [62, 69], ...db2(true, true) },
  ],
  hang: [
    { ...F, hbar: [30, 90, 20], h: [60, 38], n: [60, 46], s1: [50, 48], s2: [70, 48], e1: [45, 34], w1: [44, 20], e2: [75, 34], w2: [76, 20], p: [60, 76], k1: [56, 94], f1: [55, 110], k2: [64, 94], f2: [65, 110] },
    { ...F, hbar: [30, 90, 20], h: [60, 38], n: [60, 46], s1: [50, 48], s2: [70, 48], e1: [45, 34], w1: [44, 20], e2: [75, 34], w2: [76, 20], p: [61, 76], k1: [59, 94], f1: [60, 110], k2: [66, 94], f2: [69, 109] },
  ],
  squeeze: [
    { ...S, e1: [61, 53], w1: [62, 70], e2: [70, 52], w2: [82, 50], ball: [86, 50, 5.5] },
    { ...S, e1: [61, 53], w1: [62, 70], e2: [70, 52], w2: [82, 50], ball: [85, 50, 3.6] },
  ],
  roller: [
    { ...S, e1: [70, 50], w1: [82, 46], e2: [71, 51], w2: [83, 46], stick: [83, 46], rope: [83, 48, 96] },
    { ...S, e1: [70, 50], w1: [82, 46], e2: [71, 51], w2: [83, 46], stick: [83, 46], rope: [83, 48, 70] },
  ],
  // --- свой вес ---
  pushup: [
    { h: [92, 76], n: [82, 80], p: [52, 91], k1: [36, 99], f1: [20, 107], k2: [37, 100], f2: [21, 108], e1: [81, 95], w1: [81, 110], e2: [83, 95], w2: [83, 110] },
    { h: [90, 92], n: [80, 96], p: [52, 101], k1: [36, 104], f1: [20, 107], k2: [37, 105], f2: [21, 108], e1: [68, 100], w1: [81, 110], e2: [70, 101], w2: [83, 110] },
  ],
  pullup: [
    { ...F, hbar: [30, 90, 20], h: [60, 38], n: [60, 46], s1: [50, 48], s2: [70, 48], e1: [45, 34], w1: [44, 20], e2: [75, 34], w2: [76, 20], p: [60, 76], k1: [56, 94], f1: [55, 110], k2: [64, 94], f2: [65, 110] },
    { ...F, hbar: [30, 90, 20], h: [60, 13], n: [60, 22], s1: [50, 25], s2: [70, 25], e1: [37, 30], w1: [44, 20], e2: [83, 30], w2: [76, 20], p: [60, 54], k1: [56, 72], f1: [55, 88], k2: [64, 72], f2: [65, 88] },
  ],
  dips: [
    { ...F, pbar: [40, 80, 62], h: [60, 22], n: [60, 31], s1: [49, 34], s2: [71, 34], e1: [44, 48], w1: [42, 62], e2: [76, 48], w2: [78, 62], p: [60, 62], k1: [55, 80], f1: [53, 96], k2: [65, 80], f2: [67, 96] },
    { ...F, pbar: [40, 80, 62], h: [60, 37], n: [60, 46], s1: [49, 49], s2: [71, 49], e1: [36, 57], w1: [42, 62], e2: [84, 57], w2: [78, 62], p: [60, 76], k1: [55, 93], f1: [53, 108], k2: [65, 93], f2: [67, 108] },
  ],
  bodySquat: [
    { ...sqDown, e1: [64, 60], w1: [80, 58], e2: [65, 61], w2: [81, 59] },
    { ...S, e1: [68, 44], w1: [82, 44], e2: [69, 45], w2: [83, 45] },
  ],
  bwLunge: [
    { ...lungeDown, e1: [59, 68], w1: [60, 84], e2: [60, 68], w2: [61, 84] },
    { ...S, ...hang },
  ],
  bridge: [
    { h: [20, 103], n: [30, 104], p: [60, 106], k1: [77, 91], f1: [84, 110], k2: [79, 92], f2: [86, 110], e1: [41, 107], w1: [52, 108], e2: [42, 108], w2: [53, 109] },
    { h: [20, 103], n: [30, 104], p: [60, 88], k1: [79, 89], f1: [84, 110], k2: [81, 90], f2: [86, 110], e1: [41, 107], w1: [52, 108], e2: [42, 108], w2: [53, 109] },
  ],
  // --- пресс ---
  crunch: [
    { h: [18, 101], n: [28, 104], p: [58, 106], k1: [74, 89], f1: [86, 110], k2: [76, 90], f2: [88, 110], e1: [19, 93], w1: [14, 100], e2: [20, 94], w2: [15, 101] },
    { h: [27, 88], n: [35, 95], p: [58, 106], k1: [74, 89], f1: [86, 110], k2: [76, 90], f2: [88, 110], e1: [30, 84], w1: [22, 90], e2: [31, 85], w2: [23, 91] },
  ],
  legRaise: [
    { h: [18, 103], n: [28, 105], p: [58, 106], k1: [77, 106], f1: [96, 106], k2: [78, 107], f2: [97, 107], e1: [40, 108], w1: [52, 108], e2: [41, 109], w2: [53, 109] },
    { h: [18, 103], n: [28, 105], p: [58, 106], k1: [66, 88], f1: [72, 70], k2: [67, 89], f2: [73, 71], e1: [40, 108], w1: [52, 108], e2: [41, 109], w2: [53, 109] },
  ],
  hangRaise: [
    { hbar: [40, 80, 14], h: [67, 35], n: [60, 40], p: [60, 70], k1: [59, 90], f1: [59, 110], k2: [61, 90], f2: [61, 110], e1: [60, 27], w1: [60, 14], e2: [61, 27], w2: [61, 14] },
    { hbar: [40, 80, 14], h: [66, 35], n: [59, 40], p: [57, 70], k1: [78, 72], f1: [98, 72], k2: [79, 73], f2: [99, 73], e1: [60, 27], w1: [60, 14], e2: [61, 27], w2: [61, 14] },
  ],
  plank: [
    { h: [90, 82], n: [80, 87], p: [50, 92], k1: [35, 100], f1: [20, 108], k2: [36, 101], f2: [21, 108], e1: [79, 109], w1: [92, 109], e2: [81, 109], w2: [94, 109] },
    { h: [90, 81], n: [80, 86], p: [50, 89], k1: [35, 99], f1: [20, 108], k2: [36, 100], f2: [21, 108], e1: [79, 109], w1: [92, 109], e2: [81, 109], w2: [94, 109] },
  ],
  bicycle: [
    { h: [27, 88], n: [35, 95], p: [58, 104], k1: [62, 82], f1: [74, 90], k2: [78, 96], f2: [98, 94], e1: [30, 84], w1: [22, 90], e2: [40, 88], w2: [34, 82] },
    { h: [27, 88], n: [35, 95], p: [58, 104], k1: [78, 96], f1: [98, 94], k2: [62, 82], f2: [74, 90], e1: [40, 88], w1: [34, 82], e2: [30, 84], w2: [22, 90] },
  ],
  twist: [
    { h: [72, 64], n: [66, 72], p: [50, 102], k1: [72, 92], f1: [90, 96], k2: [73, 93], f2: [91, 97], e1: [58, 82], w1: [50, 88], e2: [60, 84], w2: [51, 89] },
    { h: [72, 64], n: [66, 72], p: [50, 102], k1: [72, 92], f1: [90, 96], k2: [73, 93], f2: [91, 97], e1: [76, 82], w1: [86, 82], e2: [77, 84], w2: [87, 83] },
  ],
  climber: [
    { h: [92, 76], n: [82, 80], p: [52, 91], k1: [36, 99], f1: [20, 107], k2: [70, 96], f2: [60, 108], e1: [81, 95], w1: [81, 110], e2: [83, 95], w2: [83, 110] },
    { h: [92, 76], n: [82, 80], p: [52, 91], k1: [70, 96], f1: [60, 108], k2: [36, 99], f2: [20, 107], e1: [81, 95], w1: [81, 110], e2: [83, 95], w2: [83, 110] },
  ],

}

const Limb = ({ pts, color }) => {
  const d = 'M' + pts.map(p => p.join(' ')).join(' L')
  return (
    <>
      <path d={d} stroke={INK} strokeWidth="11" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} stroke={color} strokeWidth="6.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </>
  )
}

const Dumbbell = ({ at, front }) => (
  <rect x={at[0] - (front ? 4 : 6)} y={at[1] - (front ? 6 : 4)} width={front ? 8 : 12} height={front ? 12 : 8} rx="2.5" fill={INK} />
)

function Pose({ f }) {
  const s1 = f.s1 || f.n, s2 = f.s2 || f.n
  return (
    <g>
      {f.bench && (f.bench[3] === 'v'
        ? <rect x={f.bench[0]} y={f.bench[1]} width={f.bench[2]} height="62" rx="5" fill="#E9DDF7" />
        : <g fill="#D9C8F0"><rect x={f.bench[0]} y={f.bench[1]} width={f.bench[2]} height="7" rx="3" /><rect x={f.bench[0] + 6} y={f.bench[1]} width="5" height={110 - f.bench[1]} /><rect x={f.bench[0] + f.bench[2] - 11} y={f.bench[1]} width="5" height={110 - f.bench[1]} /></g>)}
      {f.box && <rect x={f.box[0]} y={f.box[1]} width={f.box[2]} height={110 - f.box[1]} rx="4" fill="#D9C8F0" />}
      {f.hbar && <g><rect x={f.hbar[0]} y={f.hbar[2] - 2} width={f.hbar[1] - f.hbar[0]} height="4" rx="2" fill={INK} /><rect x={f.hbar[0] - 3} y={f.hbar[2] - 6} width="4" height="10" rx="2" fill="#B9A9C9" /><rect x={f.hbar[1] - 1} y={f.hbar[2] - 6} width="4" height="10" rx="2" fill="#B9A9C9" /></g>}
      {f.pbar && <g fill="#B9A9C9">{[f.pbar[0], f.pbar[1]].map(x => <g key={x}><rect x={x - 2} y={f.pbar[2]} width="4" height={110 - f.pbar[2]} rx="2" /><rect x={x - 7} y={f.pbar[2] - 2} width="14" height="4" rx="2" fill={INK} /></g>)}</g>}
      {f.rope && <g><line x1={f.rope[0]} y1={f.rope[1]} x2={f.rope[0]} y2={f.rope[2]} stroke="#8C7A99" strokeWidth="1.5" /><rect x={f.rope[0] - 6} y={f.rope[2]} width="12" height="9" rx="2" fill={INK} /></g>}
      <Limb pts={[f.p, f.k1, f.f1]} color={BACK} />
      <Limb pts={[s1, f.e1, f.w1]} color={BACK} />
      {f.db?.[0] && <Dumbbell at={f.w1} front={f.front} />}
      <Limb pts={[f.n, f.p]} color={BODY} />
      <circle cx={f.h[0]} cy={f.h[1]} r="9" fill={FRONT} stroke={INK} strokeWidth="2.5" />
      <Limb pts={[f.p, f.k2, f.f2]} color={FRONT} />
      <Limb pts={f.hand ? [s2, f.e2, f.w2, f.hand] : [s2, f.e2, f.w2]} color={FRONT} />
      {f.db?.[1] && <Dumbbell at={f.hand || f.w2} front={f.front} />}
      {f.ball && <circle cx={f.ball[0]} cy={f.ball[1]} r={f.ball[2]} fill="#86E0B0" stroke={INK} strokeWidth="2" />}
      {f.stick && <rect x={f.stick[0] - 12} y={f.stick[1] - 2} width="24" height="4" rx="2" fill={INK} />}
      {f.plate && <><circle cx={f.plate[0]} cy={f.plate[1]} r="10" fill={INK} /><circle cx={f.plate[0]} cy={f.plate[1]} r="3.5" fill={FRONT} /></>}
    </g>
  )
}


export default function Figure({ pose, size = 120 }) {
  if (IMG_POSES[pose]) return (
    <div className="img-fig" style={{ width: size, height: size }} aria-hidden="true">
      <img src={IMG_POSES[pose][0]} alt="" />
      <img src={IMG_POSES[pose][1]} alt="" className="img-top" />
    </div>
  )
  return <SvgFigure pose={pose} size={size} />
}

function SvgFigure({ pose, size }) {
  const [up, setUp] = useState(false)
  useEffect(() => {
    const t = setInterval(() => setUp(u => !u), 1000)
    return () => clearInterval(t)
  }, [])
  const frames = POSES[pose] || POSES.curl
  return (
    <svg viewBox="0 0 120 116" width={size} height={size} aria-hidden="true">
      <line x1="8" y1="111" x2="112" y2="111" stroke="#F3D5D8" strokeWidth="3" strokeLinecap="round" />
      {frames.map((f, i) => (
        <g key={i} style={{ opacity: (i === 1) === up ? 1 : 0, transition: 'opacity .35s' }}><Pose f={f} /></g>
      ))}
    </svg>
  )
}
