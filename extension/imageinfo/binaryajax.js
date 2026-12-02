/*
 * Binary Ajax 0.1.5
 * Copyright (c) 2008 Jacob Seidelin, cupboy@gmail.com, http://blog.nihilogic.dk/
 * MIT License [http://www.opensource.org/licenses/mit-license.php]
 *
 * Rewritten for Manifest V3 (2026):
 * - XMLHttpRequest with the "x-user-defined" charset hack -> fetch() + ArrayBuffer.
 * - BinaryFile reads a Uint8Array instead of a binary string.
 * - Removed the Internet Explorer path: ActiveXObject and the VBScript block
 *   injected with document.write (inline script, blocked by the MV3 CSP).
 * - The public interface (BinaryFile methods, BinaryAjax(url, ok, err, range))
 *   is unchanged, so exif.js and imageinfo.js keep working as before.
 */

var BinaryFile = function(bytes, iDataOffset, iDataLength) {
  var data = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes || 0);
  var dataOffset = iDataOffset || 0;
  var dataLength = iDataLength || data.length;

  this.getRawData = function() { return data; };
  this.getLength = function() { return dataLength; };

  this.getByteAt = function(iOffset) {
    var b = data[iOffset + dataOffset];
    return b === undefined ? 0 : b;
  };

  this.getSByteAt = function(iOffset) {
    var iByte = this.getByteAt(iOffset);
    return iByte > 127 ? iByte - 256 : iByte;
  };

  this.getShortAt = function(iOffset, bBigEndian) {
    var iShort = bBigEndian ?
      (this.getByteAt(iOffset) << 8) + this.getByteAt(iOffset + 1)
      : (this.getByteAt(iOffset + 1) << 8) + this.getByteAt(iOffset);
    if (iShort < 0) iShort += 65536;
    return iShort;
  };

  this.getSShortAt = function(iOffset, bBigEndian) {
    var iUShort = this.getShortAt(iOffset, bBigEndian);
    return iUShort > 32767 ? iUShort - 65536 : iUShort;
  };

  this.getLongAt = function(iOffset, bBigEndian) {
    var b1 = this.getByteAt(iOffset), b2 = this.getByteAt(iOffset + 1),
        b3 = this.getByteAt(iOffset + 2), b4 = this.getByteAt(iOffset + 3);
    var iLong = bBigEndian ?
      (((((b1 << 8) + b2) << 8) + b3) << 8) + b4
      : (((((b4 << 8) + b3) << 8) + b2) << 8) + b1;
    if (iLong < 0) iLong += 4294967296;
    return iLong;
  };

  this.getSLongAt = function(iOffset, bBigEndian) {
    var iULong = this.getLongAt(iOffset, bBigEndian);
    return iULong > 2147483647 ? iULong - 4294967296 : iULong;
  };

  this.getStringAt = function(iOffset, iLength) {
    var aStr = [];
    for (var i = iOffset, j = 0; i < iOffset + iLength; i++, j++) {
      aStr[j] = String.fromCharCode(this.getByteAt(i));
    }
    return aStr.join('');
  };

  this.getCharAt = function(iOffset) {
    return String.fromCharCode(this.getByteAt(iOffset));
  };
};


/**
 * BinaryAjax(url, onSuccess, onError, range)
 * onSuccess receives an object with the same fields the old XHR object had
 * that callers use: binaryResponse, fileSize, getResponseHeader(name).
 */
var BinaryAjax = function(strURL, fncCallback, fncError, aRange) {
  var headers = {};
  if (aRange) {
    var start = aRange[0] < 0 ? 0 : aRange[0];
    headers['Range'] = 'bytes=' + start + '-' + (start + aRange[1] - 1);
  }

  fetch(strURL, { headers: headers, cache: 'no-cache', credentials: 'omit' })
    .then(function(res) {
      if (res.status !== 200 && res.status !== 206) throw new Error('HTTP ' + res.status);
      return res.arrayBuffer().then(function(buf) {
        var total = null;
        var range = res.headers.get('Content-Range');           // bytes 0-10239/48213
        if (range && range.indexOf('/') > -1) total = parseInt(range.split('/')[1], 10);
        if (res.status === 200) total = buf.byteLength;           // Content-Length is missing for gzip/chunked
        if (fncCallback) fncCallback({
          binaryResponse: new BinaryFile(new Uint8Array(buf)),
          fileSize: total,
          status: res.status,
          getResponseHeader: function(name) { return res.headers.get(name); }
        });
      });
    })
    .catch(function(err) {
      console.warn('[Imageinfo] could not load', strURL, err);
      if (fncError) fncError(err);
    });
};
