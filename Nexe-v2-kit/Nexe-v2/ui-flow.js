// Proves de flux de la interfície amb un DOM simulat (sense navegador).
const assert = require('node:assert/strict')
const dom = {}, document = { getElementById(id) { return dom[id] ??= { value: 'Demo', hidden: false, open: false, innerHTML: '', textContent: '', setAttribute() { }, close() { this.open = false }, showModal() { this.open = true } } }, createElement() { return { click() { } } } }
const scrollTo = () => { }, localStorage = { s: {}, getItem(k) { return this.s[k] }, setItem(k, v) { this.s[k] = v }, removeItem(k) { delete this.s[k] } }
const URL = { createObjectURL() { return '' }, revokeObjectURL() { } }, Blob = function () { }
