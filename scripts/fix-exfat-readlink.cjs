/**
 * Preload shim for Windows non-NTFS drives (e.g., exFAT) where readlink()
 * on regular files/directories returns EISDIR instead of EINVAL.
 */
const fs = require('node:fs');

function normalizeErr(err) {
  if (err && err.code === 'EISDIR') {
    err.code = 'EINVAL';
  }
  return err;
}

const origReadlink = fs.readlink.bind(fs);
fs.readlink = function patchedReadlink(p, opts, cb) {
  const callback = typeof opts === 'function' ? opts : cb;
  const options = typeof opts === 'function' ? undefined : opts;
  const wrappedCb = (err, res) => callback(normalizeErr(err), res);
  return options !== undefined ? origReadlink(p, options, wrappedCb) : origReadlink(p, wrappedCb);
};

const origReadlinkSync = fs.readlinkSync.bind(fs);
fs.readlinkSync = function patchedReadlinkSync(p, opts) {
  try {
    return optionsOrCall(origReadlinkSync, p, opts);
  } catch (err) {
    throw normalizeErr(err);
  }
};

function optionsOrCall(fn, p, opts) {
  return opts !== undefined ? fn(p, opts) : fn(p);
}

if (fs.promises && typeof fs.promises.readlink === 'function') {
  const origPromisesReadlink = fs.promises.readlink.bind(fs.promises);
  fs.promises.readlink = async function patchedPromisesReadlink(p, opts) {
    try {
      return await (opts !== undefined ? origPromisesReadlink(p, opts) : origPromisesReadlink(p));
    } catch (err) {
      throw normalizeErr(err);
    }
  };
}
