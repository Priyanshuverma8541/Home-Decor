// Add the neutral Oculus silence target to the bundled MPFB GLB.
// glTF accessors without a bufferView contain zeroes, so this target leaves
// every vertex at its authored neutral position.
import fs from "node:fs";

const file = process.argv[2];
if (!file) throw new Error("Provide a GLB path");
const input = fs.readFileSync(file);
if (input.readUInt32LE(0) !== 0x46546c67) throw new Error("Expected a GLB");
const jsonLength = input.readUInt32LE(12);
const document = JSON.parse(input.subarray(20, 20 + jsonLength).toString("utf8"));
const meshIndex = document.meshes.findIndex((mesh) => mesh.extras?.targetNames?.includes("viseme_aa"));
if (meshIndex < 0) throw new Error("No facial viseme mesh found");
const mesh = document.meshes[meshIndex];
if (mesh.extras.targetNames.includes("viseme_sil")) {
  console.log("Neutral target already present");
  process.exit(0);
}
for (const primitive of mesh.primitives) {
  if (!primitive.targets) throw new Error("Expected morph targets on every primitive");
  const count = document.accessors[primitive.attributes.POSITION].count;
  const accessor = document.accessors.push({
    componentType: 5126, count, type: "VEC3", min: [0, 0, 0], max: [0, 0, 0],
  }) - 1;
  primitive.targets.push({ POSITION: accessor });
}
mesh.extras.targetNames.push("viseme_sil");
if (mesh.weights) mesh.weights.push(0);
for (const node of document.nodes || []) {
  if (node.mesh === meshIndex && node.weights) node.weights.push(0);
}
const json = Buffer.from(JSON.stringify(document));
const padded = Buffer.alloc(Math.ceil(json.length / 4) * 4, 0x20);
json.copy(padded);
const rest = input.subarray(20 + jsonLength);
const header = Buffer.alloc(20);
header.writeUInt32LE(0x46546c67, 0);
header.writeUInt32LE(2, 4);
header.writeUInt32LE(20 + padded.length + rest.length, 8);
header.writeUInt32LE(padded.length, 12);
header.writeUInt32LE(0x4e4f534a, 16);
fs.writeFileSync(file, Buffer.concat([header, padded, rest]));
