#!/bin/sh
set -eu
cd "$(dirname "$0")"
cat data.js motor.js validate.js tests.js | node
cat data.js motor.js validate.js ui-tests.js app.js flow.js | node
