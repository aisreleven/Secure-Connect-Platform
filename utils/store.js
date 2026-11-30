const fs = require("fs");
const path = require("path");

const dataDirectory = path.join(__dirname, "..", "data");

fs.mkdirSync(dataDirectory, { recursive: true });

function readCollection(name) {
  const filePath = path.join(dataDirectory, `${name}.json`);
  if (!fs.existsSync(filePath)) return [];

  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch (error) {
    throw new Error(`Could not read ${name} data`);
  }
}

function writeCollection(name, collection) {
  const filePath = path.join(dataDirectory, `${name}.json`);
  const temporaryPath = `${filePath}.tmp`;
  fs.writeFileSync(temporaryPath, JSON.stringify(collection, null, 2));
  fs.renameSync(temporaryPath, filePath);
}

module.exports = { readCollection, writeCollection };
