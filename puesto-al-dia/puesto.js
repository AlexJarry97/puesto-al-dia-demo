/*! Puesto al Día · QR de ficha de práctica · UTF-8 · 6-H, 6-Q o 16-H.
 * Biblioteca de Project Nayuki v1.8.0, transformada de TypeScript a JS, encapsulada.
 * https://github.com/nayuki/QR-Code-generator/blob/v1.8.0/typescript-javascript/qrcodegen.ts
 * SHA-256 de la fuente: c4749095a91bf9696e3a303998b9905e467094f53041e64393e65e6d887737fd */
/*
 * QR Code generator library (TypeScript)
 *
 * Copyright (c) Project Nayuki. (MIT License)
 * https://www.nayuki.io/page/qr-code-generator-library
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy of
 * this software and associated documentation files (the "Software"), to deal in
 * the Software without restriction, including without limitation the rights to
 * use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of
 * the Software, and to permit persons to whom the Software is furnished to do so,
 * subject to the following conditions:
 * - The above copyright notice and this permission notice shall be included in
 *   all copies or substantial portions of the Software.
 * - The Software is provided "as is", without warranty of any kind, express or
 *   implied, including but not limited to the warranties of merchantability,
 *   fitness for a particular purpose and noninfringement. In no event shall the
 *   authors or copyright holders be liable for any claim, damages or other
 *   liability, whether in an action of contract, tort or otherwise, arising from,
 *   out of or in connection with the Software or the use or other dealings in the
 *   Software.
 */
;(function () {
"use strict";
(function(qrcodegen) {
    class QrCode {
        version;
        errorCorrectionLevel;
        static encodeText(text, ecl) {
            const segs = qrcodegen.QrSegment.makeSegments(text);
            return QrCode.encodeSegments(segs, ecl);
        }
        static encodeBinary(data, ecl) {
            const seg = qrcodegen.QrSegment.makeBytes(data);
            return QrCode.encodeSegments([
                seg
            ], ecl);
        }
        static encodeSegments(segs, ecl, minVersion = 1, maxVersion = 40, mask = -1, boostEcl = true) {
            if (!(QrCode.MIN_VERSION <= minVersion && minVersion <= maxVersion && maxVersion <= QrCode.MAX_VERSION) || mask < -1 || mask > 7) throw new RangeError("Invalid value");
            let version;
            let dataUsedBits;
            for(version = minVersion;; version++){
                const dataCapacityBits = QrCode.getNumDataCodewords(version, ecl) * 8;
                const usedBits = QrSegment.getTotalBits(segs, version);
                if (usedBits <= dataCapacityBits) {
                    dataUsedBits = usedBits;
                    break;
                }
                if (version >= maxVersion) throw new RangeError("Data too long");
            }
            for (const newEcl of [
                QrCode.Ecc.MEDIUM,
                QrCode.Ecc.QUARTILE,
                QrCode.Ecc.HIGH
            ]){
                if (boostEcl && dataUsedBits <= QrCode.getNumDataCodewords(version, newEcl) * 8) ecl = newEcl;
            }
            let bb = [];
            for (const seg of segs){
                appendBits(seg.mode.modeBits, 4, bb);
                appendBits(seg.numChars, seg.mode.numCharCountBits(version), bb);
                for (const b of seg.getData())bb.push(b);
            }
            assert(bb.length == dataUsedBits);
            const dataCapacityBits = QrCode.getNumDataCodewords(version, ecl) * 8;
            assert(bb.length <= dataCapacityBits);
            appendBits(0, Math.min(4, dataCapacityBits - bb.length), bb);
            appendBits(0, (8 - bb.length % 8) % 8, bb);
            assert(bb.length % 8 == 0);
            for(let padByte = 0xEC; bb.length < dataCapacityBits; padByte ^= 0xEC ^ 0x11)appendBits(padByte, 8, bb);
            let dataCodewords = [];
            while(dataCodewords.length * 8 < bb.length)dataCodewords.push(0);
            bb.forEach((b, i)=>dataCodewords[i >>> 3] |= b << 7 - (i & 7));
            return new QrCode(version, ecl, dataCodewords, mask);
        }
        size;
        mask;
        modules = [];
        isFunction = [];
        constructor(version, errorCorrectionLevel, dataCodewords, msk){
            this.version = version;
            this.errorCorrectionLevel = errorCorrectionLevel;
            if (version < QrCode.MIN_VERSION || version > QrCode.MAX_VERSION) throw new RangeError("Version value out of range");
            if (msk < -1 || msk > 7) throw new RangeError("Mask value out of range");
            this.size = version * 4 + 17;
            let row = [];
            for(let i = 0; i < this.size; i++)row.push(false);
            for(let i = 0; i < this.size; i++){
                this.modules.push(row.slice());
                this.isFunction.push(row.slice());
            }
            this.drawFunctionPatterns();
            const allCodewords = this.addEccAndInterleave(dataCodewords);
            this.drawCodewords(allCodewords);
            if (msk == -1) {
                let minPenalty = 1000000000;
                for(let i = 0; i < 8; i++){
                    this.applyMask(i);
                    this.drawFormatBits(i);
                    const penalty = this.getPenaltyScore();
                    if (penalty < minPenalty) {
                        msk = i;
                        minPenalty = penalty;
                    }
                    this.applyMask(i);
                }
            }
            assert(0 <= msk && msk <= 7);
            this.mask = msk;
            this.applyMask(msk);
            this.drawFormatBits(msk);
            this.isFunction = [];
        }
        getModule(x, y) {
            return 0 <= x && x < this.size && 0 <= y && y < this.size && this.modules[y][x];
        }
        drawFunctionPatterns() {
            for(let i = 0; i < this.size; i++){
                this.setFunctionModule(6, i, i % 2 == 0);
                this.setFunctionModule(i, 6, i % 2 == 0);
            }
            this.drawFinderPattern(3, 3);
            this.drawFinderPattern(this.size - 4, 3);
            this.drawFinderPattern(3, this.size - 4);
            const alignPatPos = this.getAlignmentPatternPositions();
            const numAlign = alignPatPos.length;
            for(let i = 0; i < numAlign; i++){
                for(let j = 0; j < numAlign; j++){
                    if (!(i == 0 && j == 0 || i == 0 && j == numAlign - 1 || i == numAlign - 1 && j == 0)) this.drawAlignmentPattern(alignPatPos[i], alignPatPos[j]);
                }
            }
            this.drawFormatBits(0);
            this.drawVersion();
        }
        drawFormatBits(mask) {
            const data = this.errorCorrectionLevel.formatBits << 3 | mask;
            let rem = data;
            for(let i = 0; i < 10; i++)rem = rem << 1 ^ (rem >>> 9) * 0x537;
            const bits = (data << 10 | rem) ^ 0x5412;
            assert(bits >>> 15 == 0);
            for(let i = 0; i <= 5; i++)this.setFunctionModule(8, i, getBit(bits, i));
            this.setFunctionModule(8, 7, getBit(bits, 6));
            this.setFunctionModule(8, 8, getBit(bits, 7));
            this.setFunctionModule(7, 8, getBit(bits, 8));
            for(let i = 9; i < 15; i++)this.setFunctionModule(14 - i, 8, getBit(bits, i));
            for(let i = 0; i < 8; i++)this.setFunctionModule(this.size - 1 - i, 8, getBit(bits, i));
            for(let i = 8; i < 15; i++)this.setFunctionModule(8, this.size - 15 + i, getBit(bits, i));
            this.setFunctionModule(8, this.size - 8, true);
        }
        drawVersion() {
            if (this.version < 7) return;
            let rem = this.version;
            for(let i = 0; i < 12; i++)rem = rem << 1 ^ (rem >>> 11) * 0x1F25;
            const bits = this.version << 12 | rem;
            assert(bits >>> 18 == 0);
            for(let i = 0; i < 18; i++){
                const color = getBit(bits, i);
                const a = this.size - 11 + i % 3;
                const b = Math.floor(i / 3);
                this.setFunctionModule(a, b, color);
                this.setFunctionModule(b, a, color);
            }
        }
        drawFinderPattern(x, y) {
            for(let dy = -4; dy <= 4; dy++){
                for(let dx = -4; dx <= 4; dx++){
                    const dist = Math.max(Math.abs(dx), Math.abs(dy));
                    const xx = x + dx;
                    const yy = y + dy;
                    if (0 <= xx && xx < this.size && 0 <= yy && yy < this.size) this.setFunctionModule(xx, yy, dist != 2 && dist != 4);
                }
            }
        }
        drawAlignmentPattern(x, y) {
            for(let dy = -2; dy <= 2; dy++){
                for(let dx = -2; dx <= 2; dx++)this.setFunctionModule(x + dx, y + dy, Math.max(Math.abs(dx), Math.abs(dy)) != 1);
            }
        }
        setFunctionModule(x, y, isDark) {
            this.modules[y][x] = isDark;
            this.isFunction[y][x] = true;
        }
        addEccAndInterleave(data) {
            const ver = this.version;
            const ecl = this.errorCorrectionLevel;
            if (data.length != QrCode.getNumDataCodewords(ver, ecl)) throw new RangeError("Invalid argument");
            const numBlocks = QrCode.NUM_ERROR_CORRECTION_BLOCKS[ecl.ordinal][ver];
            const blockEccLen = QrCode.ECC_CODEWORDS_PER_BLOCK[ecl.ordinal][ver];
            const rawCodewords = Math.floor(QrCode.getNumRawDataModules(ver) / 8);
            const numShortBlocks = numBlocks - rawCodewords % numBlocks;
            const shortBlockLen = Math.floor(rawCodewords / numBlocks);
            let blocks = [];
            const rsDiv = QrCode.reedSolomonComputeDivisor(blockEccLen);
            for(let i = 0, k = 0; i < numBlocks; i++){
                let dat = data.slice(k, k + shortBlockLen - blockEccLen + (i < numShortBlocks ? 0 : 1));
                k += dat.length;
                const ecc = QrCode.reedSolomonComputeRemainder(dat, rsDiv);
                if (i < numShortBlocks) dat.push(0);
                blocks.push(dat.concat(ecc));
            }
            let result = [];
            for(let i = 0; i < blocks[0].length; i++){
                blocks.forEach((block, j)=>{
                    if (i != shortBlockLen - blockEccLen || j >= numShortBlocks) result.push(block[i]);
                });
            }
            assert(result.length == rawCodewords);
            return result;
        }
        drawCodewords(data) {
            if (data.length != Math.floor(QrCode.getNumRawDataModules(this.version) / 8)) throw new RangeError("Invalid argument");
            let i = 0;
            for(let right = this.size - 1; right >= 1; right -= 2){
                if (right == 6) right = 5;
                for(let vert = 0; vert < this.size; vert++){
                    for(let j = 0; j < 2; j++){
                        const x = right - j;
                        const upward = (right + 1 & 2) == 0;
                        const y = upward ? this.size - 1 - vert : vert;
                        if (!this.isFunction[y][x] && i < data.length * 8) {
                            this.modules[y][x] = getBit(data[i >>> 3], 7 - (i & 7));
                            i++;
                        }
                    }
                }
            }
            assert(i == data.length * 8);
        }
        applyMask(mask) {
            if (mask < 0 || mask > 7) throw new RangeError("Mask value out of range");
            for(let y = 0; y < this.size; y++){
                for(let x = 0; x < this.size; x++){
                    let invert;
                    switch(mask){
                        case 0:
                            invert = (x + y) % 2 == 0;
                            break;
                        case 1:
                            invert = y % 2 == 0;
                            break;
                        case 2:
                            invert = x % 3 == 0;
                            break;
                        case 3:
                            invert = (x + y) % 3 == 0;
                            break;
                        case 4:
                            invert = (Math.floor(x / 3) + Math.floor(y / 2)) % 2 == 0;
                            break;
                        case 5:
                            invert = x * y % 2 + x * y % 3 == 0;
                            break;
                        case 6:
                            invert = (x * y % 2 + x * y % 3) % 2 == 0;
                            break;
                        case 7:
                            invert = ((x + y) % 2 + x * y % 3) % 2 == 0;
                            break;
                        default:
                            throw new Error("Unreachable");
                    }
                    if (!this.isFunction[y][x] && invert) this.modules[y][x] = !this.modules[y][x];
                }
            }
        }
        getPenaltyScore() {
            let result = 0;
            for(let y = 0; y < this.size; y++){
                let runColor = false;
                let runX = 0;
                let runHistory = [
                    0,
                    0,
                    0,
                    0,
                    0,
                    0,
                    0
                ];
                for(let x = 0; x < this.size; x++){
                    if (this.modules[y][x] == runColor) {
                        runX++;
                        if (runX == 5) result += QrCode.PENALTY_N1;
                        else if (runX > 5) result++;
                    } else {
                        this.finderPenaltyAddHistory(runX, runHistory);
                        if (!runColor) result += this.finderPenaltyCountPatterns(runHistory) * QrCode.PENALTY_N3;
                        runColor = this.modules[y][x];
                        runX = 1;
                    }
                }
                result += this.finderPenaltyTerminateAndCount(runColor, runX, runHistory) * QrCode.PENALTY_N3;
            }
            for(let x = 0; x < this.size; x++){
                let runColor = false;
                let runY = 0;
                let runHistory = [
                    0,
                    0,
                    0,
                    0,
                    0,
                    0,
                    0
                ];
                for(let y = 0; y < this.size; y++){
                    if (this.modules[y][x] == runColor) {
                        runY++;
                        if (runY == 5) result += QrCode.PENALTY_N1;
                        else if (runY > 5) result++;
                    } else {
                        this.finderPenaltyAddHistory(runY, runHistory);
                        if (!runColor) result += this.finderPenaltyCountPatterns(runHistory) * QrCode.PENALTY_N3;
                        runColor = this.modules[y][x];
                        runY = 1;
                    }
                }
                result += this.finderPenaltyTerminateAndCount(runColor, runY, runHistory) * QrCode.PENALTY_N3;
            }
            for(let y = 0; y < this.size - 1; y++){
                for(let x = 0; x < this.size - 1; x++){
                    const color = this.modules[y][x];
                    if (color == this.modules[y][x + 1] && color == this.modules[y + 1][x] && color == this.modules[y + 1][x + 1]) result += QrCode.PENALTY_N2;
                }
            }
            let dark = 0;
            for (const row of this.modules)dark = row.reduce((sum, color)=>sum + (color ? 1 : 0), dark);
            const total = this.size * this.size;
            const k = Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1;
            assert(0 <= k && k <= 9);
            result += k * QrCode.PENALTY_N4;
            assert(0 <= result && result <= 2568888);
            return result;
        }
        getAlignmentPatternPositions() {
            if (this.version == 1) return [];
            else {
                const numAlign = Math.floor(this.version / 7) + 2;
                const step = this.version == 32 ? 26 : Math.ceil((this.version * 4 + 4) / (numAlign * 2 - 2)) * 2;
                let result = [
                    6
                ];
                for(let pos = this.size - 7; result.length < numAlign; pos -= step)result.splice(1, 0, pos);
                return result;
            }
        }
        static getNumRawDataModules(ver) {
            if (ver < QrCode.MIN_VERSION || ver > QrCode.MAX_VERSION) throw new RangeError("Version number out of range");
            let result = (16 * ver + 128) * ver + 64;
            if (ver >= 2) {
                const numAlign = Math.floor(ver / 7) + 2;
                result -= (25 * numAlign - 10) * numAlign - 55;
                if (ver >= 7) result -= 36;
            }
            assert(208 <= result && result <= 29648);
            return result;
        }
        static getNumDataCodewords(ver, ecl) {
            return Math.floor(QrCode.getNumRawDataModules(ver) / 8) - QrCode.ECC_CODEWORDS_PER_BLOCK[ecl.ordinal][ver] * QrCode.NUM_ERROR_CORRECTION_BLOCKS[ecl.ordinal][ver];
        }
        static reedSolomonComputeDivisor(degree) {
            if (degree < 1 || degree > 255) throw new RangeError("Degree out of range");
            let result = [];
            for(let i = 0; i < degree - 1; i++)result.push(0);
            result.push(1);
            let root = 1;
            for(let i = 0; i < degree; i++){
                for(let j = 0; j < result.length; j++){
                    result[j] = QrCode.reedSolomonMultiply(result[j], root);
                    if (j + 1 < result.length) result[j] ^= result[j + 1];
                }
                root = QrCode.reedSolomonMultiply(root, 0x02);
            }
            return result;
        }
        static reedSolomonComputeRemainder(data, divisor) {
            let result = divisor.map((_)=>0);
            for (const b of data){
                const factor = b ^ result.shift();
                result.push(0);
                divisor.forEach((coef, i)=>result[i] ^= QrCode.reedSolomonMultiply(coef, factor));
            }
            return result;
        }
        static reedSolomonMultiply(x, y) {
            if (x >>> 8 != 0 || y >>> 8 != 0) throw new RangeError("Byte out of range");
            let z = 0;
            for(let i = 7; i >= 0; i--){
                z = z << 1 ^ (z >>> 7) * 0x11D;
                z ^= (y >>> i & 1) * x;
            }
            assert(z >>> 8 == 0);
            return z;
        }
        finderPenaltyCountPatterns(runHistory) {
            const n = runHistory[1];
            assert(n <= this.size * 3);
            const core = n > 0 && runHistory[2] == n && runHistory[3] == n * 3 && runHistory[4] == n && runHistory[5] == n;
            return (core && runHistory[0] >= n * 4 && runHistory[6] >= n ? 1 : 0) + (core && runHistory[6] >= n * 4 && runHistory[0] >= n ? 1 : 0);
        }
        finderPenaltyTerminateAndCount(currentRunColor, currentRunLength, runHistory) {
            if (currentRunColor) {
                this.finderPenaltyAddHistory(currentRunLength, runHistory);
                currentRunLength = 0;
            }
            currentRunLength += this.size;
            this.finderPenaltyAddHistory(currentRunLength, runHistory);
            return this.finderPenaltyCountPatterns(runHistory);
        }
        finderPenaltyAddHistory(currentRunLength, runHistory) {
            if (runHistory[0] == 0) currentRunLength += this.size;
            runHistory.pop();
            runHistory.unshift(currentRunLength);
        }
        static MIN_VERSION = 1;
        static MAX_VERSION = 40;
        static PENALTY_N1 = 3;
        static PENALTY_N2 = 3;
        static PENALTY_N3 = 40;
        static PENALTY_N4 = 10;
        static ECC_CODEWORDS_PER_BLOCK = [
            [
                -1,
                7,
                10,
                15,
                20,
                26,
                18,
                20,
                24,
                30,
                18,
                20,
                24,
                26,
                30,
                22,
                24,
                28,
                30,
                28,
                28,
                28,
                28,
                30,
                30,
                26,
                28,
                30,
                30,
                30,
                30,
                30,
                30,
                30,
                30,
                30,
                30,
                30,
                30,
                30,
                30
            ],
            [
                -1,
                10,
                16,
                26,
                18,
                24,
                16,
                18,
                22,
                22,
                26,
                30,
                22,
                22,
                24,
                24,
                28,
                28,
                26,
                26,
                26,
                26,
                28,
                28,
                28,
                28,
                28,
                28,
                28,
                28,
                28,
                28,
                28,
                28,
                28,
                28,
                28,
                28,
                28,
                28,
                28
            ],
            [
                -1,
                13,
                22,
                18,
                26,
                18,
                24,
                18,
                22,
                20,
                24,
                28,
                26,
                24,
                20,
                30,
                24,
                28,
                28,
                26,
                30,
                28,
                30,
                30,
                30,
                30,
                28,
                30,
                30,
                30,
                30,
                30,
                30,
                30,
                30,
                30,
                30,
                30,
                30,
                30,
                30
            ],
            [
                -1,
                17,
                28,
                22,
                16,
                22,
                28,
                26,
                26,
                24,
                28,
                24,
                28,
                22,
                24,
                24,
                30,
                28,
                28,
                26,
                28,
                30,
                24,
                30,
                30,
                30,
                30,
                30,
                30,
                30,
                30,
                30,
                30,
                30,
                30,
                30,
                30,
                30,
                30,
                30,
                30
            ]
        ];
        static NUM_ERROR_CORRECTION_BLOCKS = [
            [
                -1,
                1,
                1,
                1,
                1,
                1,
                2,
                2,
                2,
                2,
                4,
                4,
                4,
                4,
                4,
                6,
                6,
                6,
                6,
                7,
                8,
                8,
                9,
                9,
                10,
                12,
                12,
                12,
                13,
                14,
                15,
                16,
                17,
                18,
                19,
                19,
                20,
                21,
                22,
                24,
                25
            ],
            [
                -1,
                1,
                1,
                1,
                2,
                2,
                4,
                4,
                4,
                5,
                5,
                5,
                8,
                9,
                9,
                10,
                10,
                11,
                13,
                14,
                16,
                17,
                17,
                18,
                20,
                21,
                23,
                25,
                26,
                28,
                29,
                31,
                33,
                35,
                37,
                38,
                40,
                43,
                45,
                47,
                49
            ],
            [
                -1,
                1,
                1,
                2,
                2,
                4,
                4,
                6,
                6,
                8,
                8,
                8,
                10,
                12,
                16,
                12,
                17,
                16,
                18,
                21,
                20,
                23,
                23,
                25,
                27,
                29,
                34,
                34,
                35,
                38,
                40,
                43,
                45,
                48,
                51,
                53,
                56,
                59,
                62,
                65,
                68
            ],
            [
                -1,
                1,
                1,
                2,
                4,
                4,
                4,
                5,
                6,
                8,
                8,
                11,
                11,
                16,
                16,
                18,
                16,
                19,
                21,
                25,
                25,
                25,
                34,
                30,
                32,
                35,
                37,
                40,
                42,
                45,
                48,
                51,
                54,
                57,
                60,
                63,
                66,
                70,
                74,
                77,
                81
            ]
        ];
    }
    qrcodegen.QrCode = QrCode;
    function appendBits(val, len, bb) {
        if (len < 0 || len > 31 || val >>> len != 0) throw new RangeError("Value out of range");
        for(let i = len - 1; i >= 0; i--)bb.push(val >>> i & 1);
    }
    function getBit(x, i) {
        return (x >>> i & 1) != 0;
    }
    function assert(cond) {
        if (!cond) throw new Error("Assertion error");
    }
    class QrSegment {
        mode;
        numChars;
        bitData;
        static makeBytes(data) {
            let bb = [];
            for (const b of data)appendBits(b, 8, bb);
            return new QrSegment(QrSegment.Mode.BYTE, data.length, bb);
        }
        static makeNumeric(digits) {
            if (!QrSegment.isNumeric(digits)) throw new RangeError("String contains non-numeric characters");
            let bb = [];
            for(let i = 0; i < digits.length;){
                const n = Math.min(digits.length - i, 3);
                appendBits(parseInt(digits.substr(i, n), 10), n * 3 + 1, bb);
                i += n;
            }
            return new QrSegment(QrSegment.Mode.NUMERIC, digits.length, bb);
        }
        static makeAlphanumeric(text) {
            if (!QrSegment.isAlphanumeric(text)) throw new RangeError("String contains unencodable characters in alphanumeric mode");
            let bb = [];
            let i;
            for(i = 0; i + 2 <= text.length; i += 2){
                let temp = QrSegment.ALPHANUMERIC_CHARSET.indexOf(text.charAt(i)) * 45;
                temp += QrSegment.ALPHANUMERIC_CHARSET.indexOf(text.charAt(i + 1));
                appendBits(temp, 11, bb);
            }
            if (i < text.length) appendBits(QrSegment.ALPHANUMERIC_CHARSET.indexOf(text.charAt(i)), 6, bb);
            return new QrSegment(QrSegment.Mode.ALPHANUMERIC, text.length, bb);
        }
        static makeSegments(text) {
            if (text == "") return [];
            else if (QrSegment.isNumeric(text)) return [
                QrSegment.makeNumeric(text)
            ];
            else if (QrSegment.isAlphanumeric(text)) return [
                QrSegment.makeAlphanumeric(text)
            ];
            else return [
                QrSegment.makeBytes(QrSegment.toUtf8ByteArray(text))
            ];
        }
        static makeEci(assignVal) {
            let bb = [];
            if (assignVal < 0) throw new RangeError("ECI assignment value out of range");
            else if (assignVal < 1 << 7) appendBits(assignVal, 8, bb);
            else if (assignVal < 1 << 14) {
                appendBits(0b10, 2, bb);
                appendBits(assignVal, 14, bb);
            } else if (assignVal < 1000000) {
                appendBits(0b110, 3, bb);
                appendBits(assignVal, 21, bb);
            } else throw new RangeError("ECI assignment value out of range");
            return new QrSegment(QrSegment.Mode.ECI, 0, bb);
        }
        static isNumeric(text) {
            return QrSegment.NUMERIC_REGEX.test(text);
        }
        static isAlphanumeric(text) {
            return QrSegment.ALPHANUMERIC_REGEX.test(text);
        }
        constructor(mode, numChars, bitData){
            this.mode = mode;
            this.numChars = numChars;
            this.bitData = bitData;
            if (numChars < 0) throw new RangeError("Invalid argument");
            this.bitData = bitData.slice();
        }
        getData() {
            return this.bitData.slice();
        }
        static getTotalBits(segs, version) {
            let result = 0;
            for (const seg of segs){
                const ccbits = seg.mode.numCharCountBits(version);
                if (seg.numChars >= 1 << ccbits) return Infinity;
                result += 4 + ccbits + seg.bitData.length;
            }
            return result;
        }
        static toUtf8ByteArray(str) {
            str = encodeURI(str);
            let result = [];
            for(let i = 0; i < str.length; i++){
                if (str.charAt(i) != "%") result.push(str.charCodeAt(i));
                else {
                    result.push(parseInt(str.substr(i + 1, 2), 16));
                    i += 2;
                }
            }
            return result;
        }
        static NUMERIC_REGEX = /^[0-9]*$/;
        static ALPHANUMERIC_REGEX = /^[A-Z0-9 $%*+.\/:-]*$/;
        static ALPHANUMERIC_CHARSET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:";
    }
    qrcodegen.QrSegment = QrSegment;
})(qrcodegen || (qrcodegen = {}));
(function(qrcodegen) {
    (function(QrCode) {
        class Ecc {
            ordinal;
            formatBits;
            static LOW = new Ecc(0, 1);
            static MEDIUM = new Ecc(1, 0);
            static QUARTILE = new Ecc(2, 3);
            static HIGH = new Ecc(3, 2);
            constructor(ordinal, formatBits){
                this.ordinal = ordinal;
                this.formatBits = formatBits;
            }
        }
        QrCode.Ecc = Ecc;
    })(qrcodegen.QrCode || (qrcodegen.QrCode = {}));
})(qrcodegen || (qrcodegen = {}));
(function(qrcodegen) {
    (function(QrSegment) {
        class Mode {
            modeBits;
            numBitsCharCount;
            static NUMERIC = new Mode(0x1, [
                10,
                12,
                14
            ]);
            static ALPHANUMERIC = new Mode(0x2, [
                9,
                11,
                13
            ]);
            static BYTE = new Mode(0x4, [
                8,
                16,
                16
            ]);
            static KANJI = new Mode(0x8, [
                8,
                10,
                12
            ]);
            static ECI = new Mode(0x7, [
                0,
                0,
                0
            ]);
            constructor(modeBits, numBitsCharCount){
                this.modeBits = modeBits;
                this.numBitsCharCount = numBitsCharCount;
            }
            numCharCountBits(ver) {
                return this.numBitsCharCount[Math.floor((ver + 7) / 17)];
            }
        }
        QrSegment.Mode = Mode;
    })(qrcodegen.QrSegment || (qrcodegen.QrSegment = {}));
})(qrcodegen || (qrcodegen = {}));
var qrcodegen;

function padFichaQR(texto,estilo='centro') {
    if (typeof texto !== 'string' || !texto.trim()) {
        throw new TypeError('Escribe una ficha de texto.');
    }
    if (/[\u0000-\u0009\u000b\u000c\u000e-\u001f\u007f\ud800-\udfff]/u.test(texto)) {
        throw new TypeError('La ficha contiene caracteres no válidos.');
    }
    const bytes = new TextEncoder().encode(texto);
    if (bytes.length > 180) throw new RangeError('La ficha admite hasta 180 bytes UTF-8.');

    // Texto UTF-8 con ECI 26. No se interpolan datos del pedido en el marcado.
    const {QrCode, QrSegment} = qrcodegen;
    const segments = [QrSegment.makeEci(26), QrSegment.makeBytes(bytes)];
    // Una ficha breve cabe en 6-H. Hasta 72 bytes caben en 6-Q.
    // La versión 6 evita patrones funcionales centrales y reduce la densidad.
    const code = bytes.length <= 72
        ? QrCode.encodeSegments(segments, bytes.length <= 56 ? QrCode.Ecc.HIGH : QrCode.Ecc.QUARTILE, 6, 6)
        : QrCode.encodeSegments(segments, QrCode.Ecc.HIGH, 16, 16);

    // Cuatro módulos libres por lado. La ficha breve usa 41 módulos.
    const border = 4;
    const span = code.size + 2 * border;
    const side = span * 0.14;
    const inset = (span - side) / 2;
    // La versión artística conserva los centros oscuros y los patrones de referencia.
    if(estilo==='arte' && code.size===41){
        const dark=[],light=[],fixed=[];
        for(let y=0;y<code.size;y++)for(let x=0;x<code.size;x++){
            if((x<8&&y<8)||(x>=33&&y<8)||(x<8&&y>=33))continue;
            const bit=code.getModule(x,y), X=x+4,Y=y+4;
            if(x===6||y===6||(Math.abs(x-34)<=2&&Math.abs(y-34)<=2)){
                fixed.push(`<rect x="${X}" y="${Y}" width="1" height="1" fill="${bit?'#101e1b':'white'}"/>`);
            }else{
                (bit?dark:light).push(`M${X+.5} ${Y+.5}h.001`);
            }
        }
        const eye=(x,y)=>`<g transform="translate(${x} ${y})">
           <rect x="-1" y="-1" width="9" height="9" fill="white"/>
           <rect x=".5" y=".5" width="6" height="6" stroke="#0a221c" stroke-width="1.02" fill="white"/>
           <rect x="2" y="2" width="3" height="3" fill="#981c18"/></g>`;
        return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 49 49" width="100%" height="100%" aria-hidden="true" fill="none">
          <path d="M0 0H49V49H0ZM4 4V45H45V4Z" fill="white" fill-rule="evenodd"/>
          <g stroke-linecap="round"><path stroke="white" stroke-width=".74" d="${light.join('')}"/>
          <path stroke="#030e0d" stroke-width=".96" d="${dark.join('')}"/></g>
          ${fixed.join('')}${eye(4,4)}${eye(span-11,4)}${eye(4,span-11)}
        </svg>`;
    }
    const paths = [];
    for (let y=0; y<code.size; y++) {
        let x=0;
        while (x<code.size) {
            if (!code.getModule(x,y)) { x++; continue; }
            const start = x;
            while (x<code.size && code.getModule(x,y)) x++;
            const width = x-start;
            paths.push('M'+(start+border)+' '+(y+border)+'h'+width+'v1h-'+width+'z');
        }
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+span+' '+span+
        '" width="100%" height="100%" shape-rendering="crispEdges" role="img" aria-label="Ficha de práctica, sin cobro">'+
        '<rect width="'+span+'" height="'+span+'" fill="#fff"/>'+
        '<path fill="#000" d="'+paths.join('')+'"/>'+
        (estilo==='clasico'?'':'<rect x="'+inset.toFixed(2)+'" y="'+inset.toFixed(2)+'" width="'+side.toFixed(2)+
        '" height="'+side.toFixed(2)+'" fill="#fff"/>')+'</svg>';
}
window.padFichaQR = padFichaQR;
})();

;
(() => {
  'use strict';
  const currency = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' });
  const money = cents => currency.format(cents / 100);
  const now = () => Math.floor(Date.now() / 1000);
  const eid = id => /^[a-f0-9]{32}$/.test(id);
  const ref = order => order.order_id.slice(-6).toUpperCase();
  const clock = secs => new Date(secs * 1000).toLocaleTimeString('es-MX', {hour:'2-digit', minute:'2-digit',hour12:false});
  const safe = value => String(value).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const labels = {paid:'Simulación confirmada', pending:'En espera', expired:'Venció el enlace'};
  // Precio y costo quedan congelados al crear un pedido. Los centavos son enteros.
  const units=['vaso','pieza','bolsa','canasta','kilo','porción','plato'];
  const artKeys=new Set('oso chamoy bomba fresas bionico vasito sandialoca mango tuna lima pina sandia melon papaya fresa platano pepino jicama naranja manzana uva guayaba flor jicaleta yogur mitades'.split(' '));
  const {giros,alias}={"giros":{"elotes":["vasoelote","mazorca","asado","trolelote","chasca","tuetano","vasolote","sopalote","esquiloco"],"botanas":["duro","durosencillo","duropuerco","chilindrina","bolsa","churritos","papas","cacahuate","japones","tostiloco","cevichurros","cueritos"],"dulces":["paleta","cocada","alegria","tamarindo","pepitoria","rollo","palanqueta","garapinado","jamoncillo","guayabate","charamusca","camote","santaclara"]},"alias":{"vasoelote":["esquite","esquites","elote desgranado","grano de elote","cóctel de elote","elote en vasito","vasolote","trolelote","chasca","chaska"],"mazorca":["mazorca","elote entero","elote hervido","elote en palo","elote preparado"],"asado":["mazorca asada","elote al carbón","elote a las brasas"],"trolelote":["trole","troles","trolelotes","elote en capas","elote de Tampico","esquite con mantequilla"],"chasca":["chasca","chascas","chaska","chaskas","elote con champiñones","esquite de Aguascalientes"],"tuetano":["esquite con tuétano","elote con tuétano","tuétano en vaso"],"vasolote":["vasolote","vasolotes","esquites con totopos","elote a la tarasca","elote de Michoacán"],"sopalote":["sopa instantánea con elote","sopa de fideos con esquites","sopalote","esquites con sopa"],"esquiloco":["esquiloco","esquites locos","frituras con elote","elote en bolsa","dorilocos con esquites"],"duro":["chicharrón preparado","chicharrón de harina","duro de harina","durito preparado","duro con verdura","chimichanga con verdura","viejita con verdura","cacala preparada","chilindrina"],"durosencillo":["duro sencillo","durito con salsa","chicharrón de harina solo","lámina de harina"],"duropuerco":["duro de cerdo","chicharrón de puerco","chicharrón de cerdo","duro de marrano"],"chilindrina":["chilindrina","chilindrina loca","chilindrina de Juárez","duro con frituras","chicharrón de harina mixto"],"bolsa":["frituras de harina","rueditas","duritos","mini duritos","chicharrones de harina","chicharrines"],"churritos":["churros de maíz","churritos","frituras de maíz"],"papas":["papitas","papas de bolsa","papas en hojuelas","papas caseras"],"cacahuate":["cacahuate salado","cacahuates tostados","cacahuates con limón","maní salado"],"japones":["cacahuate japonés","japoneses","cacahuates con cubierta"],"tostiloco":["tostiloco","tostilocos","doriloco","dorilocos","bolsa preparada","frituras preparadas","totopos locos"],"cevichurros":["cevichurro","cevichurros de Culiacán","churritos preparados","churros con salchicha"],"cueritos":["cueritos","cueritos preparados","cueritos de puerco","cueritos en vaso"],"paleta":["paleta de dulce","paleta de espiral","paleta de fresa","piruleta"],"cocada":["cocadas","dulce de coco","coco de leche"],"alegria":["alegría","alegrías","barra de amaranto","amaranto con pasas"],"tamarindo":["tarugo","tarugo de tamarindo","tamarindos","dulce de tamarindo","tamarindo enchilado"],"pepitoria":["pepitoria","pepitorias","oblea con pepitas","oblea de colores"],"rollo":["oblea con cajeta","obleas de cajeta","rollo de cajeta","barquillo de cajeta","oblea de Celaya"],"palanqueta":["palanqueta","palanquetas","barra de cacahuate"],"garapinado":["garapiñados","cacahuate garapiñado","cacahuates garrapiñados","cacahuates dulces"],"jamoncillo":["jamoncillo","jamoncillos","dulce de leche con nuez"],"guayabate":["guayabate","rollito de guayaba","dulce de guayaba","ate de guayaba"],"charamusca":["charamuscas","charamusca de coco","momia de Guanajuato","dulce de piloncillo"],"camote":["camote poblano","camotes de Puebla","dulce de camote","camotito"],"santaclara":["tortitas de Santa Clara","tortita poblana","galleta de pepita","dulce de Puebla"]}};
  const extras=new Set(Object.values(giros).flat());

  for(const a of 'vasoelote mazorca duro bolsa cacahuate paleta cocada alegria tamarindo pepitoria rollo tostiloco'.split(' '))artKeys.add(a);
  const menuKey='padmx.leon.menu.4';
  const isSKU=k=>artKeys.has(k)||extras.has(k)||/^c[a-f0-9]{10}$/.test(k);
  const cash=(x,min=0)=>Number.isSafeInteger(x)&&x>=min&&x<=999900;
  function validItem(v){
    return Array.isArray(v)&&v.length===9&&typeof v[0]==='string'&&v[0].trim()&&v[0].length<=80&&units.includes(v[1])&&cash(v[2],1)&&artKeys.has(v[3])&&
      Array.isArray(v[4])&&v[4].length<=12&&v[4].every(x=>typeof x==='string'&&x.trim()&&x.length<=70)&&typeof v[5]==='boolean'&&cash(v[6])&&cash(v[7],v[1]==='vaso'?1:0)&&cash(v[8]);
  }
  function verified(o){
    if(!o||!Object.keys(o).every(k=>isSKU(k)&&validItem(o[k]))||!Object.values(o).some(x=>x[5])||Object.keys(o).length>100)throw Error('El menú no se pudo verificar.');
    return o;
  }
  const selected=(v,size,parts)=>[v[0],v[1],size==='grande'?v[7]:v[2],v[3],parts,true,size==='grande'?v[8]:v[6],v[7],v[8]];
  const dayOf=s=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Mexico_City',year:'numeric',month:'2-digit',day:'2-digit'}).format(s*1000);
  const mxVal=s=>{const t=String(s).trim().replace(',','.');return /^\d{1,4}(\.\d{1,2})?$/.test(t)?Math.round(Number(t)*100):NaN;};

  // La maqueta guarda un registro por folio. No forma parte del transporte WordPress.
  function offline(items, op, args) {
    const key='padmx.leon.pedidos.4';
    if(op==='save_menu'){
      const next=verified(JSON.parse(args.menu));
      localStorage.setItem(menuKey,JSON.stringify(next));
      return {items:next};
    }
    let rows;
    try { rows = JSON.parse(localStorage.getItem(key) || '[]'); }
    catch { throw Error('Permite almacenamiento local para probar la demo en este navegador.'); }
    const write = () => localStorage.setItem(key, JSON.stringify(rows));
    const status = row => ({...row, status:row.confirmed_at ? 'paid' : row.expires_at > now() ? 'pending' : 'expired'});
    if (op === 'list') return rows.slice(0,1000).map(status);
    if (op === 'create') {
      const id = Array.from(crypto.getRandomValues(new Uint8Array(16)), b=>b.toString(16).padStart(2,'0')).join('');
      const v=items[args.sku], parts=JSON.parse(args.parts);
      if(!v?.[5]||!parts.every(p=>v[4].includes(p))||(!parts.length&&v[4].length))throw Error('Revisa la preparación.');
      const item=selected(v,args.size,parts);
      const row = {item,size:args.size,order_id:id, quantity:args.quantity, sku:args.sku, currency:'MXN', simulation:true, qr_image:null,
        amount_cents:item[2] * args.quantity, confirmed_at:0, expires_at:now()+900};
      rows.unshift(row);
      write();
      return status(row);
    }
    const row = rows.find(r => r.order_id === args.order_id);
    if (!row) throw Error('No se encontró este pedido en el navegador. Usa el enlace de esta demo.');
    if (op === 'simulate' && status(row).status === 'pending') {
      row.confirmed_at = now();
      write();
    }
    return status(row);
  }


  // Sello de limones inspirado en las marcas de las cajas de fruta.
  const seal = `<svg viewBox="0 0 88 88" aria-hidden="true" focusable="false">
    <circle cx="44" cy="44" r="40" stroke="#136451" fill="#fff6df" stroke-width="3.2"/>
    <circle cx="44" cy="44" r="36" fill="#07534d"/>
    <circle cx="44" cy="44" r="32" stroke="#fff6df" fill="none" stroke-width="1.4" stroke-dasharray="2 3.45"/>
    <path fill="#95d4a1" d="M45 34Q22 35 25 18Q43 18 45 34"/>
    <path fill="#dcfa68" d="M44 34Q50 14 62 23Q59 34 44 34M25 56Q23 36 42 34Q59 32 61 45Q64 57 51 62L46 66Q43 69 40 65Q29 66 25 56"/>
    <path fill="none" stroke="#EFF9E8" stroke-linecap="round" stroke-width="3" d="M31 49Q33 42 41 40"/>
    <path d="M48 38A14 14 0 1 0 70 55Z" stroke="#fff6df" stroke-width="2" fill="#f5933b"/>
    <path stroke="#fff6df" stroke-width="1.6" d="M59 47L45 52M59 47L52 61M59 47L62 62"/>
  </svg>`;
  const bag = `<svg viewBox="0 0 90 92" aria-hidden="true" focusable="false">
    <path fill="#dcfa68" d="M44 23Q16 25 13 5Q39 0 44 23M45 23Q53 2 76 9Q65 29 45 23"/>
    <path d="M37 23C31 4 11 23 30 26L59 26C78 24 61 5 52 23" fill="none" stroke="#ff9257" stroke-width="3"/>
    <path d="M32 26Q4 50 17 75Q28 93 64 84Q97 73 59 26Z" fill="#ffe7b4" stroke="#FFF6DF" stroke-width="3"/>
    ${[[44,44],[31,64],[57,65]].map(([x,y])=>`<g transform="translate(${x} ${y}) rotate(-26)"><ellipse rx="14" ry="12" fill="#bfde47" stroke="#07534d" stroke-width="2.4"/><path d="M-7 -3Q-5 -8 2 -7" stroke="#fff6df" stroke-width="3" stroke-linecap="round" fill="none"/></g>`).join('')}
    <path d="M34 27L26 76M57 28L64 77M17 55L70 65M18 65L71 56" stroke="#fff6df" stroke-width="1.6"/>
  </svg>`;
  function mount(root) {
    const cfg = JSON.parse(root.dataset.padmx);
    let items=cfg.items,defaults=cfg.items;
    if(cfg.local)try{
      const saved=JSON.parse(localStorage.getItem(menuKey));
      if(saved)items=verified({...verified(saved),...Object.fromEntries(Object.entries(defaults).filter(([k])=>!Object.hasOwn(saved,k)))});
    }catch{items=defaults;}
    const base = (cfg.local ? location.href : cfg.base).split('#')[0];
    const url = row => `${base}#pedido=${row.order_id}`;
    const loyaltyUrl = `${base}#pilon`;
    const orderId = () => new URLSearchParams(location.hash.slice(1)).get('pedido');
    const cardOnly = () => location.hash === '#pilon' || (!cfg.merchant && orderId() === null);
    const stampKey = `padmx.pilon.v2.${cfg.local?'demo-v3':new URL(cfg.endpoint).pathname}.`;
    let sku='', size='unico', parts=[], category='preparados', query='', day=dayOf(now());
    let draftId='', message='', quantity=1, active='', busy=false, rows=[], timer=0, watch=0;
    let nonce='', freshStamp=false;
    const post = async (op,args={}) => {
      const answer = await fetch(cfg.endpoint,{method:'POST',credentials:'same-origin',cache:'no-store',
        body:new URLSearchParams({action:'padmx',nonce,op,...args})});
      const data=await answer.json();
      if (!data.success) {
        const e=Error(typeof data.data==='string' ? data.data : 'Actualiza el pedido para continuar.');
        e.status=answer.status;
        throw e;
      }
      return data.data;
    };
    async function session() {
      if (cfg.local) return;
      const data=await post('session');
      if (!data.nonce || typeof data.merchant!=='boolean') throw Error('No pudimos abrir la sesión de prueba.');
      nonce=data.nonce;
      cfg.merchant=data.merchant;
      items=verified(data.items);defaults=verified(data.defaults);
    }
    async function request(op,args={}) {
      if (cfg.local) return offline(items,op,args);
      try { return await post(op,args); }
      catch (e) {
        if (e.status!==403) throw e;
        await session();
        return post(op,args);
      }
    }
    const valid = r => {
      if (!r || !eid(r.order_id) || r.simulation !== true || r.currency !== 'MXN' ||
          !Number.isInteger(r.quantity) || r.quantity<1 || r.quantity>9 || !isSKU(r.sku)||!validItem(r.item)||!['chico','grande','unico'].includes(r.size) ||
          !Number.isInteger(r.amount_cents) || r.amount_cents!==r.item[2]*r.quantity || !Object.hasOwn(labels,r.status)) {
        throw Error('El pedido no se pudo verificar. Solicita otro enlace de prueba.');
      }
      return r;
    };
    const paths={
      shop:'M3 10v10h18V10M2 10l2-6h16l2 6M2 10a3.33 3.33 0 006.67 0 3.33 3.33 0 006.66 0A3.33 3.33 0 0022 10M8 20v-5h5v5',
      paper:'M5 3l3 2 4-2 4 2 3-2v18l-3-2-4 2-4-2-3 2zM9 10h6M9 14h4',
      gift:'M4 10v11h16V10M2 7h20v4H2zM12 7v14M12 7c-9 0-6-10 0 0 6-10 9 0 0 0',
      arrow:'M4 12h16m-6-6 6 6-6 6', check:'M4 12l5 5L20 6', left:'M20 12H4m6 6-6-6 6-6',
      plus:'M5 12h14M12 5v14',minus:'M5 12h14',clock:'M21 12a9 9 0 11-18 0 9 9 0 0118 0M12 7v5l3 2',
      refresh:'M4 9a8.5 8.5 0 0115-2l2 3m0-6v6h-6M20 15a8.5 8.5 0 01-15 2l-2-3m0 6v-6h6',
      out:'M6 18 18 6M7 6h11v11',close:'M5 5l14 14M5 19 19 5',copy:'M9 9h11v12H9zM14 6V3H4v12h2',
      lock:'M5 10h14v11H5zM8 10V7a4 4 0 018 0v3M12 14v3',demo:'M9 3h6m-5 0v6l-6 9q-1 3 2 3h12q3 0 2-3l-6-9V3M8 14h8'
    };
    const icon=(k,n=20)=>`<svg width="${n}" height="${n}" viewBox="0 0 24 24" class="pad-i" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[k]}"/></svg>`;
    const logo=`<svg class="pc-store" width="48" height="48" viewBox="0 0 160 160" aria-hidden="true" focusable="false">
  <g fill="#093f36" stroke-linejoin="round">
    <path d="M14 46h13v82H14zm119 0h13v82h-13zM8 149l23-5h99l25 6-37 2 9 2H36l9-2Z"/>
    <path fill="#28895a" d="M18 58h4v41l-4-4zm119 0h4v38l-4 5z"/>
    <path fill="#fff0bd" d="M18 59h2l-2 21zm119 0h2l-2 21z"/>

    <g transform="scale(1 .91)">
      <path fill="#ef4125" d="M5 43 25 12q2-4 7-4h96q5 0 7 4l20 31v4c0 17-25 18-30 3-5 15-25 15-30 0-5 15-25 15-30 0-5 15-25 15-30 0C30 65 5 64 5 47Z"/>
      <path fill="#fff3cf" d="M35 43 48 8h21l-4 35v7c-5 15-25 15-30 0zm60 0L91 8h21l13 35v7c-5 15-25 15-30 0z"/>
      <path fill="#ff851a" d="M69 8h22l4 35v7c-5 15-25 15-30 0v-7z"/>
      <path fill="#ffc044" d="M71 12h15L70 37ZM26 17l7-4h7L13 38Zm95-5h7l15 23Z"/>
      <path fill="#fffbea" d="M31 12h11l-13 4-8 8zm20 0h11L41 35zm23 0h10l-11 4-3 10zm21 0h11l9 19zm22 0h10l10 12-11-8Z"/>
      <path fill="#cb291d" d="M6 44h29v6C30 65 5 64 5 47Zm119 0h30v3c0 17-25 18-30 3Z"/>
      <path fill="#ff6240" d="M8 45h19q-2 9-12 9zm120 0h19q-1 9-12 9Z"/>
      <path fill="#e85812" d="M65 44h30v6c-5 15-25 15-30 0Z"/>
      <path fill="#ffac25" d="M68 45h19q-2 9-12 9Z"/>
      <path fill="#f7c273" d="M36 49q17 12 22-5h7v6c-5 15-25 15-29-1Zm60 0q17 12 22-5h7v6c-5 15-25 15-29-1Z"/>
      <g fill="none" stroke="#093f36">
        <path stroke-width="3.2" d="M5 43h150M35 50v-7L48 8m17 42v-7l4-35m26 42v-7L91 8m34 42v-7L112 8"/>
        <path stroke-width="5.6" d="M5 43 25 12q2-4 7-4h96q5 0 7 4l20 31v4c0 17-25 18-30 3-5 15-25 15-30 0-5 15-25 15-30 0-5 15-25 15-30 0C30 65 5 64 5 47Z"/>
      </g>
    </g>

    <path d="M77 88C62 59 40 73 25 67c9 19 31 30 52 21ZM79 86c8-23 30-22 51-20-11 9-13 32-51 20Z"/>
    <path fill="#159055" d="M34 72q25-1 36 11-24 7-36-11Zm51 11q14-18 38-14-14 19-38 14Z"/>
    <path fill="#a9d641" d="M34 72q20 3 35 11l-18-5-1 4-4-6Zm51 11q16-12 36-13l-13 4-7 6 1-4Z"/>

    <path fill="#f52853" d="M22 90c8-11 24-8 34 2 9 8 13 27 5 33H31C21 117 15 100 22 90Z"/>
    <path fill="#ba1041" d="M21 106q14 16 32-16l10 33-32 2Z"/>
    <path fill="#ff8154" d="M21 101q0-17 18-15-11 5-9 21Z"/>
    <path fill="#fff0b4" d="M23 98q-1-8 10-10l-6 6-2 8Z"/>
    <path fill="none" stroke="#093f36" stroke-width="4.5" d="M22 90c8-11 24-8 34 2 9 8 13 27 5 33H31C21 117 15 100 22 90Z"/>
    <path fill="#fd9741" stroke="#093f36" stroke-width="3.4" d="M20 93q-8-8 5-13 11-4 12 4-6 10-17 9Z"/>
    <path d="M20 88q6-6 13-5ZM33 102l3-4 2 5-4 2Zm9-9 3-3 1 4-3 2Zm-1 18 4-4 1 5-4 1Z"/>

    <path fill="#58ab2d" stroke="#093f36" stroke-width="5" d="M95 115c-4-14 6-29 21-32 17-4 30 8 28 24-1 9-6 16-15 20h-27Z"/>
    <circle cx="120" cy="104" r="20" fill="#fffac3" stroke="#8dbf20" stroke-width="3.5"/>
    <path fill="#c7df25" d="M120 100l-10-10q9-7 19 0Zm-4 2-13 1q0-6 5-11zm8 0 8-10q5 5 5 11Zm-8 4-8 10q-5-4-5-11zm8 0 13-1q0 6-5 11Zm-4 2 10 10q-10 6-20 0Z"/>
    <path fill="#87ba27" d="M113 90q7-4 14 0l-4 4 1-3Zm14 18 9-2-4 8Zm-13 10 6-8 3 6-3-2Z"/>
    <path fill="#ffffde" d="M105 100l3-6 2 2zm13-9h4l-2 5Z"/>

    <path stroke="#093f36" stroke-width="2.5" d="M76 87q0-9-7-14l5-4q8 8 7 18Z"/>
    <path fill="#ffb511" d="M78 83c15-3 27 8 27 23 0 9-4 16-13 22H51q-9-5-2-13c8-8 2-35 29-32Z"/>
    <path fill="#ff7020" d="M58 91q12-13 31-7 19 8 14 31-13-5-22-16-10-12-23-8Z"/>
    <path fill="#ed3821" d="M71 84q28-8 33 20l-9-8 2 6q-11-13-26-18Z"/>
    <path fill="#ffdb29" d="M51 116q7-23 21-23-14 22 11 19-15 10-32 4Z"/>
    <path fill="#e65a12" d="M58 123q31 2 45-17l-2 13-11 9Z"/>
    <path fill="#fffcbd" d="M56 111q0-19 16-20-9 4-16 20Zm8-21q3-4 9-3Z"/>
    <path fill="#ba3d18" d="m81 95 2-1 1 2-2 1Zm5 4 2-1 1 2-2 1Zm5 4 2-1 1 2-2 1Zm-8-1 2-1 1 2-2 1Zm5 4 2-1 1 2-2 1Z"/>
    <path fill="none" stroke="#093f36" stroke-width="5" d="M78 83c15-3 27 8 27 23 0 9-4 16-13 22H51q-9-5-2-13c8-8 2-35 29-32Z"/>

    <path fill="#ff9d23" stroke="#093f36" stroke-width="5.5" d="M15 128h130l-5 20H20Z"/>
    <path fill="#e25524" d="M20 131h120l-3 12-29 2 6-5-51-1 17-2-58 1Z"/>
    <path fill="#fff1c2" stroke="#093f36" stroke-width="5" d="M9 122h142v10H9Z"/>
    <path fill="#ffbe4e" d="M12 129h98l-19-3h57v4H12Z"/>
  </g>
</svg>`;
    const image=(id)=>`<img src="${safe(cfg.assets+id+'.svg'+(cfg.local?'?v=0.5.0':''))}" alt="" draggable="false" width="240" height="170">`;
    const unit=(v,n,sz)=> (v[1]==='porción'&&n>1?'porciones':v[1]+(n===1?'':'s'))+(sz&&sz!=='unico'?' '+sz+(n===1?'':'s'):'');
    const button=(act,label,css='link',props='')=>`<button type="button" class="pd-${css}" data-act="${act}" ${props}>${label}</button>`;
    const home=()=>cfg.merchant?`<a class="pd-return" href="#puesto">${icon('left',17)}Volver al puesto</a>`:'';
    const pilot=cfg.local?`<a href="./cobro/demo.html" class="pd-codi">CoDi ${icon('out',17)}</a>`:'';
    const bill=()=>selected(items[sku],size,parts);
    let view='puesto',filter='all',opened=false;
    root.innerHTML=`<div class="pd-awning"></div><div class="pd-top"></div><div class="pd-area"></div>
        <div class="pd-err" role="alert"></div><div class="pd-alert" aria-live="polite" role="status" aria-atomic="true"></div>
        <div class="pd-foot"><span>${icon('demo',16)} Simulación sin dinero. ${cfg.local?'Usa este navegador para ambas vistas.':'Los sellos se guardan en este navegador.'}</span><span>Precios en MXN</span></div>`;
    const top=root.querySelector('.pd-top'),main=root.querySelector('.pd-area'),err=root.querySelector('.pd-err');
    const lab=document.querySelector('.pd-lab');
    if(lab){
      top.after(lab);
      lab.hidden=false;
      lab.querySelector('button').addEventListener('click',()=>lab.querySelector('dialog').showModal());
    }
    const loading=label=>{main.innerHTML='<div class="pd-wrap pd-view" role="status"><p>'+safe(label)+'</p></div>';};
    function say(t){root.querySelector('.pd-alert').textContent=t;}
    const count=()=>{try{return Math.min(5,Object.keys(localStorage).filter(k=>k.startsWith(stampKey)).length);}catch{return null;}};
    function grant(r){
      const id=cfg.local?r.order_id:r.stamp_id,n=count();
      if(r.status!=='paid'||!r.confirmed_at||n===null||n>=5||!(cfg.local?eid(id):/^[a-f0-9]{64}$/.test(id)))return;
      try{if(localStorage.getItem(stampKey+id)===null){localStorage.setItem(stampKey+id,'1'); freshStamp=true;}}
      catch{err.textContent='Pedido confirmado. Este navegador no pudo guardar el sello.';}
    }
    function header(){
      const tab=(key,i,label)=>`<a href="#${key}" ${view===key?'aria-current="page"':''}>${icon(i)}${label}</a>`;
      top.innerHTML=`<div class="pd-wrap pd-header"><div class="pd-brand">${logo}<span>Puesto al Día<span class="pd-dot">.</span></span></div>
        ${cfg.merchant&&view!=='cliente'?`<nav aria-label="Puesto al Día">${tab('puesto','shop','Mostrador')}${tab('pedidos','paper','Pedidos')}${tab('pilon','gift','El Pilón')}${pilot}</nav>`:''}
        <span class="pd-mode">${icon('demo',17)} Simulación</span></div>`;
    }

    const tints={vasoelote:'#ffe291',mazorca:'#fce68e',duro:'#ffd8ac',bolsa:'#faddbd',cacahuate:'#fbe5b9',paleta:'#fed2de',cocada:'#ffd6cd',alegria:'#ffebbc',tamarindo:'#ffd1b8',pepitoria:'#e6efab',rollo:'#f4dcb7',tostiloco:'#e3efb2',flor:"#ffe2a3",jicaleta:"#ffcbc3",yogur:"#ece1ff",mitades:"#ffe09b",oso:'#d9edb2',bomba:'#ffdaad',chamoy:'#ffce9b',fresas:'#ffd4d5',bionico:'#f2d9f2',vasito:'#d3eee4',sandialoca:'#ffcaca',pina:'#e9efac',sandia:'#ffd0c1',naranja:'#ffe0b7',fresa:'#ffced5',papaya:'#ffdab7',melon:'#f8e6a6',pepino:'#d7eea7',jicama:'#f9e1c0',uva:'#e7d5ed',manzana:'#f7c8c2',guayaba:'#ffe9bb',mango:'#ffde99',tuna:'#ffd5ce',lima:'#dfecab',platano:'#d3eac9'};
    const plain=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
    const visible=()=>Object.keys(items).filter(k=>items[k][5]);
    function choose(k){
      sku=k;parts=[...items[k][4]];size=items[k][1]==='vaso'?'chico':'unico';category=findGroup(items[k],k);
    }
    function tabs(){
      const pool=visible().filter(k=>query.trim()?matches(k,query):findGroup(items[k],k)===category);
      return pool.map(k=>{
        const [name,u,c,a]=items[k];
        return `<button type="button" class="pd-fruit pd-${a}" style="--tint:${tints[a]}" data-act="fruit" data-code="${k}" aria-pressed="${sku===k}">
        <span class="pd-art">${image(a)}</span><span class="pd-checked">${icon('check',17)}</span>
        <span class="pd-label">${safe(name)}</span><span class="pd-price"><strong>${money(c)}</strong> / ${u==='vaso'?'chico':u}</span>
        </button>`;
      }).join('')||`<div class="mx-nada"><p>No hay coincidencias en tu puesto.</p>${button('menu','Ver todas las plantillas','manage')}</div>`;
    }
    const amount=(v)=>`<span class="pd-money">${money(v)} <small>MXN</small></span>`;
    function line(v,n,sz,detail=false){
      return `<div class="pd-line"><span><strong>${safe(v[0])}</strong><small>${n} ${unit(v,n,sz)} × ${money(v[2])}</small></span><b>${money(n*v[2])}</b></div>`+
      (detail&&v[4].length?`<p class="mx-receta">${v[4].map(safe).join(' · ')}</p>`:'');
    }
    function ticket(){
      const q=(a,i,label,off)=>button(a,icon(i,21),'step',`aria-label="${label}" ${off?'disabled':''}`), v=items[sku], ready=!v[4].length||parts.length>0;
      return `<div class="pd-stub"><h3>${icon('paper',23)}Tu pedido</h3>${line(bill(),quantity,size)}
        ${size!=='unico'?`<div class="mx-sizes" role="group" aria-label="Tamaño del vaso">${['chico','grande'].map((s,i)=>button('size',(i?'Grande':'Chico')+' '+money(v[i?7:2]),'chip',`aria-pressed="${size===s}" data-key="${s}"`)).join('')}</div>`:''}
        ${v[4].length?`<div class="mx-build"><b>¿Qué le ponemos?</b><div>${v[4].map((x,i)=>button('part',(parts.includes(x)?icon('check',14):icon('plus',14))+safe(x),'chip',`data-key="${i}" aria-pressed="${parts.includes(x)}"`)).join('')}</div><small>${ready?'Quita o agrega al gusto. Precio fijo por tamaño.':'Elige al menos un ingrediente.'}</small></div>`:''}
        <div class="pd-qty"><span>Cantidad</span><div>${q('less','minus','Quitar una unidad',quantity<=1)}<output aria-label="Unidades">${quantity}</output>${q('more','plus','Agregar una unidad',quantity>=9)}</div></div>
        <div class="pd-total">Total ${amount(quantity*bill()[2])}</div>
        ${button('create','Crear pedido '+icon('arrow'),'main',ready?'':'disabled')}
        ${button('showqr','Ver QR del pedido · Sin cobro','link',ready?'':'disabled')}</div>`;
    }
    function ficha(){
      const v=bill();
      const detail=quantity+' '+unit(v,quantity,size)+' · '+money(quantity*v[2])+' MXN';
      const label=String(v[0]).replace(/[\r\n\u202a-\u202e\u2066-\u2069]/g,' ').trim();
      const text='Sin cobro\n'+quantity+' x '+label+(size==='unico'?'':' ('+size+')')+'\n'+money(quantity*v[2])+' MXN';
      if(new TextEncoder().encode(text).length>180||/(?:https?:|www\.|@|\w+\.\w{2,})/i.test(label)){
        say('Para el QR usa un nombre breve sin enlaces ni correos.');err.textContent='Para el QR usa un nombre breve sin enlaces ni correos.';return;
      }
      const dlg=document.createElement('dialog');
      dlg.className='mx-ficha';dlg.setAttribute('aria-labelledby','mx-q-title');
      const estilos=['arte','centro','clasico'];
      const short=new TextEncoder().encode(text).length<=72;
      const fruitArt={fresa:'fresa',fresas:'fresa',sandialoca:'sandia',sandia:'sandia',mango:'mango',flor:'mango',chamoy:'mango'}[v[3]];
      const art=fruitArt?'qr-'+fruitArt:v[3];
      dlg.dataset.fruit=fruitArt||'puesto';
      dlg.innerHTML=`<div class="mx-qrhead"><b>Ficha de práctica</b><button type="button" aria-label="Cerrar ficha">Cerrar ×</button></div>
        <div class="mx-sticker"><span>${image(v[3])}</span><div><h2 id="mx-q-title">${safe(label)}</h2><strong>${safe(detail)}</strong></div></div>
        <div class="mx-modes" role="group" aria-label="Estilo del QR">${estilos.map((s,i)=>`<button type="button" data-mode="${s}" ${!short&&!i?'hidden':''}>${['Ilustrado','Al centro','Clásico'][i]}</button>`).join('')}</div>
        <div class="mx-code" aria-hidden="true"></div>
        <p><b>Este QR solo muestra el pedido.</b> El cobro privado de $0.01 MXN usó otro QR de CoDi.</p>
        <small>Si tu cámara no lo lee, elige Clásico.</small>`;
      const draw=mode=>{
        const slot=dlg.querySelector('.mx-code');
        slot.dataset.style=mode;
        slot.innerHTML=(mode==='clasico'?'':image(art))+window.padFichaQR(text,mode);
        dlg.querySelectorAll('[data-mode]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.mode===mode?'true':'false'));
      };
      dlg.querySelectorAll('[data-mode]').forEach(el=>el.addEventListener('click',()=>draw(el.dataset.mode)));
      draw(short?'arte':'centro');
      root.append(dlg);
      dlg.querySelector('button').onclick=()=>dlg.close();
      dlg.addEventListener('close',()=>dlg.remove(),{once:true});
      dlg.showModal();
    }

    const productRows=(list)=>list.length?`<div class="pd-orders">${list.map(r=>`<button type="button" data-act="select" data-id="${r.order_id}" aria-label="Ver pedido ${ref(r)} · ${safe(r.item[0])} · ${labels[r.status]}">
       <span class="pd-mini pd-${r.item[3]}" style="--tint:${tints[r.item[3]]}">${image(r.item[3])}</span>
       <span class="pd-desc"><b>${safe(r.item[0])}</b><small>${r.quantity} ${unit(r.item,r.quantity,r.size)} · ${ref(r)}</small></span>
       <span class="pd-when">${clock(r.confirmed_at||r.expires_at-900)} h</span>
       <span class="pd-state is-${r.status}">${icon(r.status==='paid'?'check':r.status==='pending'?'clock':'close',16)}${{paid:'Confirmado',expired:'Vencido',pending:'En espera'}[r.status]}</span>
       <b class="pd-val">${money(r.amount_cents)}</b>${icon('arrow',18)}</button>`).join('')}</div>`:
       `<div class="pd-empty">${icon('paper',25)} <span>${rows.length?'No hay pedidos con este estado.':'Tu primer pedido aparecerá aquí.'}</span></div>`;

    function counter(){
      if(!items[sku]?.[5])choose(visible()[0]);
      const cat=(k,s)=>button('category',s,'cat',`data-key="${k}" aria-pressed="${category===k}"`);
      return `<div class="mx-bar"><h2 tabindex="-1">¿Qué se te antoja?</h2><div>${button('menu','Mi menú · '+(regiones[regionActual()]?.[0]||groups[regionActual()]||'Propio'),'manage')}${button('today',icon('paper',17)+'Corte del día','manage')}</div></div>
      ${message?`<p class="mx-note" role="status">${safe(message)}</p>`:''}
      <div class="mx-banner"><strong>Plantillas</strong>${Object.keys(giros).map((g,i)=>button('quick',image(['vasoelote','duro','paleta'][i])+groups[g],'snack',`data-key="${g}"`)).join('')}${button('menu','Frutas y más '+icon('arrow',16),'link')}</div>
      <div class="pd-layout mx-layout"><section class="pd-choice">
        <div class="mx-toolbar"><div>${Object.entries(groups).filter(([c])=>visible().some(k=>findGroup(items[k],k)===c)).map(([k,t])=>cat(k,t)).join('')}</div>
        <input aria-label="Buscar en mi puesto" type="search" placeholder="Buscar en mi puesto" maxlength="32" value="${safe(query)}" data-search></div>
        <div class="pd-fruits" role="group" aria-label="Producto">${tabs()}</div>
      </section>
      <section class="pd-receipt" aria-label="Pedido actual">${ticket()}</section></div>
      <section class="pd-recent"><div class="pd-hrow"><h3>Pedidos recientes</h3><a href="#pedidos">Ver todos ${icon('arrow',17)}</a></div>${productRows(rows.slice(0,3))}</section>`;
    }
    const toolbar=t=>`<div class="mx-bar"><h2 tabindex="-1">${t}</h2>${button('backshop',icon('left',17)+'Mostrador','manage')}</div>`;
    const feesKey=()=>`padmx.egresos4.${cfg.local?'practica':cfg.base}.${day}`;
    const expense=()=>{try{let n=Number(localStorage.getItem(feesKey()));return cash(n)?n:0;}catch{return 0;}};
    function report(){
      const paid=rows.filter(r=>r.status==='paid'&&dayOf(r.confirmed_at)===day);
      let total=0,cost=0,chico=0,grande=0;
      const group=new Map();
      paid.forEach(({quantity:n,item:v,size:z,amount_cents:t})=>{
        const k=JSON.stringify([v[0],v[1],z]);
        if(!group.has(k))group.set(k,[v[0],unit(v,1,z),0,0,0]);
        const row=group.get(k); row[2]+=n;row[3]+=t;row[4]+=n*v[6];
        if(z==='chico')chico+=n;
        if(z==='grande')grande+=n;
        total+=t;cost+=n*v[6];
      });
      return {total,cost,chico,grande,qty:paid.length,group:[...group.values()],fees:expense()};
    }
    function corte(){
      const r=report(),net=r.total-r.cost-r.fees;
      const stat=(s,n)=>`<div><small>${s}</small><strong>${n}</strong></div>`;
      return toolbar('Corte del día')+`<div class="mx-tools"><label>Fecha en León <input type="date" data-day value="${day}" max="${dayOf(now())}"></label>${button('update',icon('refresh',16)+'Actualizar','manage')}${button('csv','Descargar CSV','manage')}</div>
      <p class="pd-sub">Solo pedidos confirmados de práctica. ${rows.length>=1000?'Corte parcial de los últimos 1,000 pedidos.':''} Precios y costos de ejemplo en MXN.</p>
      <div class="mx-summary">${stat('Ventas · '+r.qty+(r.qty===1?' pedido':' pedidos'),money(r.total))}${stat('Costo de lo vendido',money(r.cost))}${stat('Otros gastos',money(r.fees))}${stat(net<0?'Pérdida estimada':'Ganancia estimada',money(net))}</div>
      <div class="mx-bar mx-mini"><h3>${r.chico+r.grande} ${r.chico+r.grande===1?'vaso vendido':'vasos vendidos'}</h3><span>${r.chico} chico${r.chico===1?'':'s'} · ${r.grande} grande${r.grande===1?'':'s'}</span></div>
      <div class="mx-units">${units.filter(u=>u!=='vaso').map(u=>{const n=r.group.filter(x=>x[1]===u).reduce((sum,x)=>sum+x[2],0);return n?`<b>${n} ${unit(['',u],n)}</b>`:'';}).join('')}</div>
      <div class="mx-table"><table><thead><tr>${['Producto','Presentación','Unidades','Ventas','Costo','Margen bruto'].map(x=>`<th>${x}</th>`).join('')}</tr></thead>
      <tbody>${r.group.map(([name,unit,n,t,c])=>`<tr><th>${safe(name)}</th><td>${safe(unit)}</td><td>${n}</td><td>${money(t)}</td><td>${money(c)}</td><td>${money(t-c)}</td></tr>`).join('')||'<tr><td colspan="6">Aún no hay ventas confirmadas para este día.</td></tr>'}</tbody></table></div>
      <div class="mx-fees"><label>Otros gastos del día (MXN)<input inputmode="decimal" data-fee value="${(r.fees/100).toFixed(2)}"></label>${button('fee','Guardar gastos','manage')}
      <p>Incluye aquí solo los gastos que no sumaste al costo por unidad. Se guardan en este navegador. La estimación resta ambos costos a las ventas y no calcula impuestos.</p></div>`;
    }
    function exportar(){
      const r=report(), m=c=>(c/100).toFixed(2);
      const data=[['Fecha','Producto','Presentación','Cantidad','Ventas MXN','Costos MXN','Margen bruto MXN'],...r.group.map(([n,u,q,v,c])=>[day,n,u,q,m(v),m(c),m(v-c)]),[day,'TOTAL','','',m(r.total),m(r.cost),m(r.total-r.cost)],[day,'Otros gastos MXN',m(r.fees)],[day,'Resultado estimado MXN',m(r.total-r.cost-r.fees)],[day,'Vasos chicos',r.chico],[day,'Vasos grandes',r.grande],[day,'Simulación',rows.length>=1000?'Corte parcial':'Práctica sin dinero']];
      const text=data.map(row=>row.map(x=>'"'+String(x).replace(/^(?=[=+@\-])/,"'").replace(/"/g,'""')+'"').join(',')).join('\r\n');
      const url=URL.createObjectURL(new Blob(['\uFEFF'+text],{type:'text/csv;charset=utf-8'}));
      const anchor=document.createElement('a');anchor.href=url;anchor.download='Corte-Puesto-'+day+'.csv';anchor.click();setTimeout(()=>URL.revokeObjectURL(url),3000);
    }


    const regiones={
      leon:['León','oso','bomba','chamoy','fresas','bionico','vasito','sandialoca'],
      cdmx:['Ciudad de México','flor','jicaleta','chamoy','vasito','sandialoca','fresas'],
      puebla:['Puebla','yogur','mitades','bionico','fresas','vasito']
    };
    const stateNames='Aguascalientes|Baja California|Baja California Sur|Campeche|Chiapas|Chihuahua|Ciudad de México|Coahuila|Colima|Durango|Estado de México|Guanajuato|Guerrero|Hidalgo|Jalisco|Michoacán|Morelos|Nayarit|Nuevo León|Oaxaca|Puebla|Querétaro|Quintana Roo|San Luis Potosí|Sinaloa|Sonora|Tabasco|Tamaulipas|Tlaxcala|Veracruz|Yucatán|Zacatecas'.split('|');
    const labelByState=s=>{
      if(s==='Aguascalientes')return ['chasca','Chasca'];
      if(s==='Michoacán')return ['vasolote','Vasolote'];
      if(['Tamaulipas','Veracruz'].includes(s))return ['trolelote','Trolelote'];
      if(['Baja California','Baja California Sur','Sonora'].includes(s))return ['vasoelote','Cóctel de elote'];
      if(s==='Durango')return ['vasoelote','Elote desgranado'];
      if(['Guanajuato','Jalisco','Chihuahua','Coahuila','Nuevo León','San Luis Potosí','Sinaloa','Zacatecas'].includes(s))return ['vasoelote','Elote en vaso'];
      return ['vasoelote','Esquites'];
    };
    const fruitKeys=Object.keys(defaults).filter(id=>!extras.has(id)&&!defaults[id][4].length);
    const groups={preparados:'Preparados',fruta:'Fruta fresca',elotes:'Elotes',botanas:'Botanas',dulces:'Dulces'};
    const names=['Elote en vaso','Esquites','Esquite','Cóctel de elote','Elote desgranado'];
    const findGroup=(v,k)=>Object.keys(giros).find(t=>giros[t].includes(k))||
      (!Object.hasOwn(defaults,k)?Object.keys(giros).find(t=>giros[t].includes(v[3])):null)||
      (v[4].length?'preparados':'fruta');
    const matches=(k,q)=>[items[k][0],defaults[k]?.[0],...(alias[k]||[]),...(k==='vasoelote'?names:[])].some(t=>t&&plain(t).includes(plain(q.trim())));
    let state='Guanajuato',kind='',mix=false;
    const placeKey='padmx.entidad.5.'+(cfg.local?'practica':base);
    try{const saved=localStorage.getItem(placeKey);if(stateNames.includes(saved))state=saved;}catch{}
    function regionActual(){
      const active=Object.keys(giros).filter(t=>giros[t].some(k=>items[k]?.[5]));
      if(active.length)return active.length===1&&visible().every(k=>giros[active[0]].includes(k))?active[0]:'propio';
      return Object.keys(regiones).find(k=>Object.keys(defaults).filter(id=>!extras.has(id)&&defaults[id][4].length).every(id=>items[id][5]===regiones[k].includes(id)))||'propio';
    }
    function setup(){
      return `<section class="mx-calle"><div class="mx-bar"><div><h3>¿Qué vendes?</h3></div><label>Estado <select data-place>${stateNames.map(s=>`<option ${s===state?'selected':''}>${s}</option>`).join('')}</select></label></div>
        <div class="mx-kinds">${Object.keys(giros).map((k,i)=>`<button data-act="kind" data-key="${k}" type="button" aria-pressed="${kind===k}" style="--tone:${['#ffe59b','#ffd5b2','#ffcbd9'][i]}">${image(['vasoelote','duro','cocada'][i])}<span>${groups[k]}<small>${giros[k].length} productos</small></span></button>`).join('')}</div>
        <div data-design>${preview()}</div></section>`;
    }
    function choices(){
      if(!kind)return [];
      const ids=[...giros[kind]];
      const first=kind==='elotes'?labelByState(state)[0]:kind==='dulces'&&state==='Puebla'?'camote':kind==='botanas'&&state==='Chihuahua'?'chilindrina':ids[0];
      return [first,...ids.filter(k=>k!==first)];
    }
    function localName(k){
      const n=items[k][0];
      if(k==='vasoelote'&&names.includes(n))return labelByState(state)[0]===k?labelByState(state)[1]:'Elote en vaso';
      if(k==='duro'&&['Duro preparado','Chicharrón preparado'].includes(n))return state==='Guanajuato'?'Duro preparado':'Chicharrón preparado';
      return n;
    }
    function preview(){
      if(!kind)return '<p>Elige un giro para ver sus productos antes de agregarlos. Los precios y costos son de ejemplo.</p>';
      const list=choices();
      return `<div class="mx-sample"><strong>${groups[kind]} en ${state}</strong>
        <p>${kind==='elotes'?'En algunas ciudades cambian el nombre y la receta. Revisa los ingredientes de cada vaso.':kind==='botanas'?'Separamos el chicharrón de harina y el de cerdo para que cada receta tenga su propio costo.':'Puedes vender por pieza o bolsa. Cambia la unidad al editar cada dulce.'}</p>
        <div class="mx-choose">${list.map(k=>`<label><input type="checkbox" checked data-sel="${k}"><span>${safe(localName(k))}<small>${money(items[k][2])} / ${items[k][1]==='vaso'?'chico':items[k][1]}</small></span></label>`).join('')}</div>
        <label class="mx-mix"><input type="checkbox" data-mix ${mix?'checked':''}> Conservar también lo que ya vendo</label>
        <p data-help>${notice()}</p>
        <div class="mx-tools">${button('install','Usar selección','main')+button('cancelkind','Cancelar','manage')}</div><span role="alert" data-warning></span></div>`;
    }
    function notice(){return mix?'Se suman los productos marcados al menú actual.':'Los demás productos de ejemplo quedarán ocultos. Conservamos tus productos propios, precios, recetas y ventas.';}
    async function applyTemplate(k){
      const fruit=Object.hasOwn(regiones,k);
      if(!fruit&&!Object.hasOwn(giros,k))return;
      const list=fruit?[...regiones[k].slice(1),...fruitKeys]:[...main.querySelectorAll('[data-sel]:checked')].map(e=>e.dataset.sel).filter(x=>giros[k].includes(x));
      if(!list.length){main.querySelector('[data-warning]').textContent='Marca al menos un producto.';return;}
      const data=Object.fromEntries([...list,...Object.keys(items).filter(id=>!list.includes(id))].map(id=>{
        const v=[...items[id]];
        if(Object.hasOwn(defaults,id)){
          if(list.includes(id)){
            if(!fruit)v[0]=localName(id);
            v[5]=true;
          }else if(fruit||!mix)v[5]=false;
        }
        return [id,v];
      }));
      items=verified((await request('save_menu',{menu:JSON.stringify(verified(data))})).items);
      choose(list[0]);quantity=1;query='';active='';
      message=(fruit?regiones[k][0]:groups[k])+' · Menú guardado. En Mi menú puedes ajustar precios y costos.';
      kind='';mix=false;
      await render();root.scrollIntoView({block:'start'});
    }
    function selector(){
      return `<h3>Fruta y preparados</h3><p class="pd-sub">Elige la carta de una ciudad para cambiar los ejemplos por sus preparados y 15 frutas frescas. Tus productos propios se conservan.</p><div class="mx-regions" aria-label="Menús precargados">${Object.entries(regiones).map(([k,[name,...choices]])=>
        `<button data-act="preset" data-key="${k}" type="button" aria-pressed="${regionActual()===k}">${image(choices[0])}<span>${name}<small>${choices.length} preparados</small></span></button>`).join('')}</div>`;
    }
    function editorRows(q=''){
      const keys=Object.keys(items).filter(k=>matches(k,q)).sort((a,b)=>Number(items[b][5])-Number(items[a][5]));
      return keys.map(k=>{
        const v=items[k];
        return `<button type="button" data-act="edit" data-code="${k}">
          ${image(v[3])}<span>${safe(v[0])}<small>${v[5]?money(v[2])+(v[1]==='vaso'?' · '+money(v[7]):' / '+v[1]):'Oculto · Editar'}</small></span> ${icon('arrow',18)}</button>`;
      }).join('')||'<p>Sin resultados. Puedes agregar un producto.</p>';
    }
    function admin(){
      return toolbar('Mi menú')+setup()+selector()+`<div class="mx-tools">${button('add','+ Nuevo producto','manage')}<span>${visible().length} disponibles · ${Object.keys(items).length} en tu menú</span>
        <input type="search" data-editsearch maxlength="40" placeholder="Busca por nombre local" aria-label="Buscar productos para editar"></div>
        <p class="pd-sub">Toca un producto para cambiar su nombre, receta, precio o costo y marcar su disponibilidad. ${cfg.local?'Se guarda en este navegador de práctica.':'Se guarda en este WordPress de práctica.'}</p>
        <div class="mx-list">${editorRows()}</div>`;
    }





























    function editor(id){
      draftId=id;
      const v=items[id]||['','vaso',3000,'vasito',[],true,1500,4500,2100];
      const val=c=>(c/100).toFixed(2);
      const field=(label,key,x,extra='')=>`<label>${label}<input name="${key}" maxlength="40" autocomplete="off" value="${safe(x)}" ${extra}></label>`;
      const opts=(options,key)=>options.map(([k,t])=>`<option value="${k}" ${k===key?'selected':''}>${safe(t)}</option>`).join('');
      const price=(label,key,x)=>field(label,key,val(x),'inputmode="decimal"');
      const all=[...new Set([...Object.values(defaults).filter(z=>findGroup(z,z[3])===findGroup(v,id)).flatMap(z=>z[4]),'Naranja','Tuna','Uva','Guayaba','Cacahuate','Coco','Tamarindo','Sin picante'])].filter(x=>x!=='Sin picante');
      return toolbar(id?'Editar producto':'Nuevo producto')+`<div class="mx-editor">
        <section class="mx-form">
        <div>${field('Nombre','title',v[0],'placeholder="Ej. Vaso del Coecillo"')}<label>Unidad<select name="unit">${opts(units.map(x=>[x,x]),v[1])}</select></label></div>
        <div><label>Ilustración<select name="art">${opts([...artKeys].map(k=>[k,defaults[k][0]]),v[3])}</select></label><label><input type="checkbox" name="show" ${v[5]?'checked':''}>Disponible</label></div>
        <p>Incluye insumos, empaques y mermas en tu costo por unidad. Las cantidades de ejemplo se pueden cambiar.</p>
        <div>${price('¿A cuánto lo vendes?','price',v[2])}${price('¿Cuánto te cuesta?','cost',v[6])}</div><small data-presentation>${v[1]==='vaso'?'Importes por vaso chico.':'Importes por '+v[1]+'.'}</small>
        <div data-large ${v[1]==='vaso'?'':'hidden'}>${price('Precio grande','big',v[7]||v[2])}${price('Costo grande','bigcost',v[8]||v[6])}</div>
        <label>Receta del preparado<textarea name="parts" maxlength="445" rows="3" placeholder="Mango, piña, limón, chamoy">${safe(v[4].join(', '))}</textarea></label>
        <p>Hasta 12 ingredientes, separados por comas. Es opcional.</p>
        <div class="mx-presets">${all.map(x=>button('addpart','+ '+safe(x),'chip',`data-key="${safe(x)}"`)).join('')}</div>
        <div class="mx-error" role="alert"></div>
        <div>${button('cancelmenu','Cancelar','manage')}${button('save','Guardar producto','main')}</div>
        </section><div class="mx-preview" style="background:${tints[v[3]]}">${image(v[3])}</div></div>`;
    }
    async function save(){
      const input=k=>main.querySelector(`[name="${k}"]`);
      const value=k=>input(k).value.trim().replace(/\s+/g,' ');
      const split=value('parts').split(',').map(x=>x.trim()).filter(Boolean);
      const cup=value('unit')==='vaso';
      const v=[value('title'),value('unit'),mxVal(value('price')),value('art'),[...new Set(split)],input('show').checked,mxVal(value('cost')),cup?mxVal(value('big')):0,cup?mxVal(value('bigcost')):0];
      if(!v[0]||/^[=+\-@]|[<>]/.test(v[0]))throw Error('Escribe un nombre que empiece con una letra o número.');
      if(v[4].length>12||v[4].some(x=>x.length>35||/[<>]/.test(x)))throw Error('Usa hasta 12 ingredientes de 35 caracteres cada uno.');
      if(!validItem(v))throw Error('Revisa el precio y el costo en pesos, con dos decimales como máximo. El precio debe ser mayor que cero.');
      if(!draftId&&Object.keys(items).length>=100)throw Error('Tu menú tiene 100 productos. Edita uno existente.');
      const id=draftId||'c'+Array.from(crypto.getRandomValues(new Uint8Array(5)),x=>x.toString(16).padStart(2,'0')).join('');
      const update={...items,[id]:v};
      if(!Object.values(update).some(x=>x[5]))throw Error('Deja al menos un producto disponible.');
      const ans=await request('save_menu',{menu:JSON.stringify(verified(update))});
      items=verified(ans.items);
      choose(v[5]?id:visible()[0]);quantity=1;query='';active='';
      message='Guardamos '+v[0]+(v[5]?'.':' como producto oculto.');
    }

    function history(){
      const modes={all:'Todos',pending:'En espera',paid:'Confirmados',expired:'Vencidos'};
      return `<div class="pd-hrow"><h2 tabindex="-1">Pedidos</h2>${button('refresh',icon('refresh',17)+' Actualizar')}</div>
        <p class="pd-sub">Pedidos de práctica de este puesto, hasta los 1,000 más recientes.</p>
        <div class="pd-filters">${Object.entries(modes).map(([k,v])=>button('filter',v,'filter',`data-code="${k}" aria-pressed="${k===filter}"`)).join('')}</div>
        ${productRows(rows.filter(r=>filter==='all'||filter===r.status))}`;
    }
    function copy(link,label){
      return `<div class="pd-share">${button('copy',icon('copy',17)+'Copiar enlace')}<input hidden readonly aria-label="${label}" value="${safe(link)}"></div>`;
    }
    function stamps(){
      const n=count();
      if(n===null)return '<p>Se necesita almacenamiento local para guardar sellos.</p>';
      return `<div class="pd-stamps"><div class="pd-hrow"><b>El Pilón</b><strong>${n} de 5 sellos</strong></div>
      <div aria-hidden="true" class="pd-marks">${[1,2,3,4,5].map(i=>`<span class="${freshStamp&&i===n?'pd-fresh':''}">${i<=n?seal:i}</span>`).join('')}</div>
      <p>${n===5?'¡Te toca pilón! Ganaste una bolsita de limones de muestra. Sin canje ni entrega.':'Con cinco sellos descubres un pilón de prueba.'}</p></div>`;
    }
    function pilon(){
      return `<div class="pd-layout pd-loyal"><section><h2 tabindex="-1">El Pilón</h2><p class="pd-sub">Un sello por cada pedido que confirmes como cliente.</p>${stamps()}
        <small>Solo en este navegador. No tiene valor de canje.</small></section>
        <section class="pd-open"><h3>¿Tienes un pedido?</h3><p>Pega el enlace que te dio el puesto.</p>
        <label>Enlace del pedido<input data-paste autocomplete="off" placeholder="Pega tu enlace aquí"></label>
        ${button('visit','Abrir mi pedido '+icon('arrow'),'main')}
        ${cfg.merchant?`<details><summary>Tarjeta y etiqueta NFC</summary><p>${cfg.local?'Este enlace de prueba se abre en el mismo navegador.':'Graba el enlace fijo de la tarjeta en la etiqueta NFC.'} La tarjeta muestra sellos. El enlace privado del pedido va por separado.</p>${copy(loyaltyUrl,'Enlace de la tarjeta')}</details>`:''}
        </section></div>`;
    }
    function order(r,client){
      const done=r.status==='paid',pending=r.status==='pending',when=done?r.confirmed_at:r.expires_at;
      const title=done?'Pedido confirmado':pending?(client?'Revisa tu pedido':'Enlace listo'):'Enlace vencido';
      const subtitle=done?'Simulación confirmada. No se movió dinero.':pending?(client?'Al confirmar sumas un sello de prueba.':cfg.local?'Pasa a la vista del cliente para completar la práctica.':'Comparte el enlace privado con tu cliente.'):'Este enlace ya no acepta confirmaciones.';
      let actions;
      if(client) actions=`${pending?button('simulate',icon('check')+'Confirmar sin pagar','main'):''}
        ${done?stamps():''}<div class="pd-between">${home()}<a href="#pilon">Ver mi tarjeta ${icon('gift',17)}</a></div>`;
      else actions=`${pending?`<div class="pd-actions ${cfg.local?'is-local':''}"><a class="${cfg.local?'pd-main':'pd-link'}" href="${safe(url(r))}">Abrir como cliente ${icon('arrow')}</a>${copy(url(r),'Enlace del pedido')}</div>`:''}
        ${button('new',icon('plus',18)+'Nuevo pedido',pending?'link':'main')}`;
      return `<div class="pd-centered"><section class="pd-stub pd-view"><div class="pd-hrow"><span>${client?'Tu compra':'Mostrador'}</span><span>Folio ${ref(r)}</span></div>
        <div class="pd-state-art pd-${r.item[3]}" style="--tint:${tints[r.item[3]]}">${image(r.item[3])}${done?`<span>${icon('check',24)}</span>`:''}</div>
        <h2 tabindex="-1">${title}</h2><p>${subtitle}</p>${line(r.item,r.quantity,r.size,true)}
        <div class="pd-total">Total ${amount(r.amount_cents)}</div>
        <div class="pd-time">${icon(done?'check':'clock',16)} ${done?'Confirmado':pending?'Vence':'Venció'} a las ${clock(when)} h</div>${actions}</section></div>`;
    }
    function stop(){clearTimeout(timer);watch++;}
    function observe(){
      const stamp=watch;
      if(!cfg.merchant||!rows.some(r=>r.status==='pending')||!['puesto','pedidos'].includes(view))return;
      async function tick(){
        if(stamp!==watch)return;
        if(!busy&&!document.hidden){
          try{
            const next=(await request('list')).map(valid);
            if(stamp!==watch||busy)return;
            const changed=next.find(r=>rows.some(s=>s.order_id===r.order_id&&s.status!==r.status));
            if(changed||rows.map(r=>r.order_id).join()!==next.map(r=>r.order_id).join()){
              rows=next;
              if(active&&active===changed?.order_id){ main.innerHTML=order(changed,false); }
              else if(!active&&view==='puesto'){ main.querySelector('.pd-recent > :last-child').outerHTML=productRows(rows.slice(0,3)); }
              else if(!active&&view==='pedidos'){main.innerHTML=history();}
              if(changed)say('Pedido '+ref(changed)+'. '+labels[changed.status]);
            }
            if(err.dataset.poll){err.textContent='';delete err.dataset.poll;}
          } catch{if(stamp===watch){err.dataset.poll='1';err.textContent='Conexión interrumpida. Volveremos a consultar.';}}
        }
        if(stamp===watch&&rows.some(r=>r.status==='pending'))timer=setTimeout(tick,5000);
      }
      timer=setTimeout(tick,5000);
    }
    async function render(){
      stop();
      const id=orderId();
      view=id!==null?'cliente':cardOnly()?'pilon':location.hash==='#pedidos'?'pedidos':'puesto';
      header();
      if(!cfg.local&&!main.querySelector('h2'))loading(view==='cliente'?'Consultando tu pedido…':'Consultando los pedidos del puesto…');
      if(view==='cliente'){
        if(!eid(id))throw Error('El enlace está incompleto. Pide otro al puesto.');
        const row=valid(await request('read',{order_id:id}));
        if(row.order_id!==id)throw Error('El pedido no coincide.');
        main.innerHTML=order(row,true);
        freshStamp=false;
      }else if(view==='pilon')main.innerHTML=pilon();
      else{
        rows=(await request('list')).map(valid);
        const r=rows.find(r=>r.order_id===active);
        if(active&&!r)active='';
        // Enlaces de muestra para la demo estática. Respetan la carta del vendedor.
        const sample=cfg.local&&!opened&&/^#qr-(fresa|mango|sandia|pina|melon|tuna)$/.exec(location.hash)?.[1];
        const previewFruit=sample&&visible().includes(sample);
        if(cfg.local&&!opened&&location.hash==='#fruta'){
          const first=visible().find(k=>findGroup(items[k],k)==='fruta');
          if(first)choose(first);
        }
        if(previewFruit)choose(sample);
        main.innerHTML=r?order(r,false):view==='pedidos'?history():counter();
        observe();
        if(previewFruit)ficha();
      }
      if(opened)main.querySelector('h2')?.focus({preventScroll:true});
      opened=true;
    }
    async function run(action,el){
      if(busy)return;
      const hash=location.hash;
      busy=true;root.setAttribute('aria-busy','true');err.textContent='';
      try{
        if(!nonce&&!cfg.local){
          loading('Abriendo Puesto al Día…');
          await session();
        }
        if(action==='visit'){
          const link=main.querySelector('[data-paste]').value.trim();
          const id=link.startsWith(base+'#pedido=')?link.slice(base.length+8):'';
          if(!eid(id)){err.textContent='Usa el enlace completo de este puesto.';main.querySelector('[data-paste]').focus();return;}
          location.hash='pedido='+id;return;
        }
        if(action==='copy'){
          const inp=el.nextElementSibling;
          try{await navigator.clipboard.writeText(inp.value);el.innerHTML=icon('check',17)+'Enlace copiado';say('Enlace copiado.');}
          catch{inp.hidden=false;inp.select();el.textContent='Seleccionado. Usa Copiar.';}
          return;
        }

        if(cfg.merchant){
          if(action==='preset'){await applyTemplate(el.dataset.key);return;}
          if(action==='showqr'){ficha();return;}
          if(action==='quick'||action==='kind'||action==='cancelkind'){
            stop();kind=el.dataset.key||'';mix=false;
            main.innerHTML=admin();main.scrollIntoView({block:'start'});
            if(kind)main.querySelector('[data-act=kind][aria-pressed=true]')?.focus({preventScroll:true});
            return;
          }
          if(action==='install'){await applyTemplate(kind);return;}
          if(action==='menu'||action==='cancelmenu'){stop();kind='';mix=false;main.innerHTML=admin();main.scrollIntoView({block:'start'});return;}
          if(action==='add'||action==='edit'){main.innerHTML=editor(el.dataset.code||'');main.querySelector('[name=title]').focus();return;}
          if(action==='addpart'){
            const input=main.querySelector('[name=parts]');
            const list=input.value.split(',').map(x=>x.trim()).filter(Boolean);
            if(!list.includes(el.dataset.key)&&list.length<12)list.push(el.dataset.key);
            input.value=list.join(', ');return;
          }
          if(action==='save'){
            try{await save();}catch(ex){main.querySelector('.mx-error').textContent=ex.message;return;}
            await render();main.scrollIntoView({block:'start'});return;
          }
          if(action==='backshop'){message='';active='';await render();return;}
          if(action==='today'||action==='update'||action==='fee'){
            stop();
            if(action==='fee'){
              const cost=mxVal(main.querySelector('[data-fee]').value);
              if(!cash(cost)){main.querySelector('.mx-fees p').textContent='Indica el gasto en pesos de 0.00 a 9,999.00.';return;}
              localStorage.setItem(feesKey(),String(cost));
            }
            if(action!=='fee')rows=(await request('list')).map(valid);
            main.innerHTML=corte();if(action==='fee')say('Gastos registrados');return;
          }
          if(action==='csv'){exportar();return;}
          if(action==='category'){
            const group=el.dataset.key;
            category=group;query='';message='';
            const first=visible().find(k=>findGroup(items[k],k)===group);
            if(first)choose(first);
            main.innerHTML=counter();
            main.querySelector('.pd-cat[aria-pressed=true]')?.focus({preventScroll:true});return;
          }
          if(['fruit','size','part','more','less'].includes(action)){
            const key=el.dataset.key;
            if(action==='fruit'){
              if(!Object.hasOwn(items,el.dataset.code)||!items[el.dataset.code][5])return;
              if(sku!==el.dataset.code)choose(el.dataset.code);
              main.querySelectorAll('.pd-fruit').forEach(b=>b.setAttribute('aria-pressed',b.dataset.code===sku?'true':'false'));
            }else if(action==='size')size=key;
            else if(action==='part'){
              const x=items[sku][4][Number(key)];
              parts=items[sku][4].filter(p=>p===x?!parts.includes(p):parts.includes(p));
            }else quantity=Math.min(9,Math.max(1,quantity+(action==='more'?1:-1)));
            const receipt=main.querySelector('.pd-receipt');
            receipt.innerHTML=ticket();
            if(action==='fruit'&&root.clientWidth<736)receipt.scrollIntoView({block:'start'});
            if(action!=='fruit')(main.querySelector(`[data-act="${action}"]${key!==undefined?'[data-key="'+key+'"]':''}:enabled`)||main.querySelector('.pd-step:enabled'))?.focus({preventScroll:true});
            say(items[sku][0]+', '+quantity+' '+unit(bill(),quantity,size)+', total '+money(quantity*bill()[2]));
            return;
          }
        }

        if(action==='filter'){
          filter=el.dataset.code;main.innerHTML=history();
          main.querySelector('.pd-filter[aria-pressed="true"]').focus({preventScroll:true});return;
        }
        if(action==='create'){
          el.textContent='Creando pedido…';
          const r=valid(await request('create',{sku,quantity,size,name:items[sku][0],price:bill()[2],parts:JSON.stringify(parts)}));active=r.order_id;
          if(!cfg.local)el.textContent='Pedido creado. Preparando el enlace…';
        }
        if(action==='new'){
          active='';quantity=1;message='';query='';if(sku)choose(sku);
          if(location.hash==='#pedidos'){location.hash='puesto';return;}
        }
        if(action==='select')active=el.dataset.id;
        if(action==='simulate'){
          const id=orderId();
          if(!cfg.local)el.textContent='Comprobando el pedido…';
          const r=valid(await request('simulate',{order_id:id}));
          if(r.order_id!==id)throw Error('Verifica el número de pedido.');
          grant(r);
        }
        await render();
        if(action==='create'||action==='simulate'||action==='select'||action==='new'||action==='navigate'){
          main.scrollIntoView({block:'nearest'});
          if(root.getBoundingClientRect().top<0)root.scrollIntoView({block:'start'});
        }
        say(main.querySelector('h2')?.textContent||'Listo');
      }catch(e){
        err.textContent=e instanceof TypeError||e instanceof SyntaxError?'Revisa la conexión y consulta tus pedidos antes de continuar.':e.message;
        main.innerHTML=`<div class="pd-centered">${button('refresh','Consultar de nuevo','main')}${home()}</div>`;
      }finally{busy=false;root.removeAttribute('aria-busy');if(location.hash!==hash){active='';run('navigate');}}
    }
    root.addEventListener('input',e=>{
      if(e.target.matches('[data-editsearch]'))main.querySelector('.mx-list').innerHTML=editorRows(e.target.value);
      if(e.target.matches('[data-search]')){query=e.target.value;main.querySelector('.pd-fruits').innerHTML=tabs();}
    });
    root.addEventListener('change',e=>{
      if(e.target.matches('[data-place]')){
        state=e.target.value;
        try{localStorage.setItem(placeKey,state);}catch{}
        const keep=new Set([...main.querySelectorAll('[data-sel]:checked')].map(c=>c.dataset.sel));
        main.querySelector('[data-design]').innerHTML=preview();
        main.querySelectorAll('[data-sel]').forEach(c=>c.checked=keep.has(c.dataset.sel));return;
      }
      if(e.target.matches('[data-mix]')){mix=e.target.checked;main.querySelector('[data-help]').textContent=notice();return;}
      if(e.target.matches('[name=unit]'))main.querySelector('[data-presentation]').textContent=e.target.value==='vaso'?'Importes por vaso chico.':'Importes por '+e.target.value+'.';
      if(e.target.matches('[data-day]')&&/^\d{4}-\d\d-\d\d$/.test(e.target.value)){day=e.target.value;main.innerHTML=corte();}
      if(e.target.matches('[name=unit]'))main.querySelector('[data-large]').hidden=e.target.value!=='vaso';
      if(e.target.matches('[name=art]')&&artKeys.has(e.target.value)){const p=main.querySelector('.mx-preview');p.style.background=tints[e.target.value];p.innerHTML=image(e.target.value);}
    });
    root.addEventListener('click',e=>{
      const el=e.target.closest('[data-act]');
      if(el)run(el.dataset.act,el);
      const link=e.target.closest('a[href^="#"]');
      if(link&&link.hash===location.hash){e.preventDefault();active='';run('navigate');}
    });
    window.addEventListener('hashchange',()=>{active='';run('navigate');});
    window.addEventListener('pagehide',stop);
    window.addEventListener('pageshow',e=>{if(e.persisted)run('refresh');});
    run('refresh');
  }
  document.querySelectorAll('[data-padmx]').forEach(mount);
})();
