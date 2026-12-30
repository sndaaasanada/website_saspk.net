let version = 1;
let size = 21;
const maskedGrid = document.getElementById("maskedGrid");
const unmaskedGrid = document.getElementById("unmaskedGrid");
const versionSelect = document.getElementById("versionSelect");
const patternSelect = document.getElementById("maskPattern");
const maskDescription = document.getElementById("maskDescription");
const binaryOutput = document.getElementById("binaryOutput");
const hexOutput = document.getElementById("hexOutput");
const headerOutput = document.getElementById("headerOutput");
const textOutput = document.getElementById("textOutput");
let drawing = false;
let drawingBlack = true;
let detectedMask = null;

const formulas = [
    "(row + column) mod 2 == 0",
    "row mod 2 == 0",
    "column mod 3 == 0",
    "(row + column) mod 3 == 0",
    "(floor(row / 2) + floor(column / 3)) mod 2 == 0",
    "(row * column) mod 2 + (row * column) mod 3 == 0",
    "((row * column) mod 2 + (row * column) mod 3) mod 2 == 0",
    "((row * column) mod 3 + (row + column) mod 3) mod 2 == 0"
];

function maskCondition(row, column, pattern) {
    switch (pattern) {
        case 0: return (row + column) % 2 === 0;
        case 1: return row % 2 === 0;
        case 2: return column % 3 === 0;
        case 3: return (row + column) % 3 === 0;
        case 4: return (Math.floor(row / 2) + Math.floor(column / 3)) % 2 === 0;
        case 5: return ((row * column) % 2 + (row * column) % 3) === 0;
        case 6: return ((row * column) % 2 + (row * column) % 3) % 2 === 0;
        default: return ((row * column) % 3 + (row + column) % 3) % 2 === 0;
    }
}

function isFormatModule(row, column) {
    return (row === 8 && ((column >= 0 && column <= 5) || column === 7 || column === 8 || (column >= size - 8 && column < size)))
        || (column === 8 && ((row >= 0 && row <= 5) || row === 7 || (row >= size - 7 && row < size)));
}

function isSeparatorModule(row, column) {
    return (row === 7 && column <= 7)
        || (column === 7 && row <= 6)
        || (row === 7 && column >= size - 8)
        || (column === size - 8 && row <= 6)
        || (row === size - 8 && column <= 7)
        || (column === 7 && row >= size - 7);
}

function finderRegions() {
    return [
        { top: 0, left: 0 },
        { top: 0, left: size - 7 },
        { top: size - 7, left: 0 }
    ];
}

function isFinderRegion(row, column) {
    return finderRegions().some(({ top, left }) =>
        row >= top && row < top + 7 && column >= left && column < left + 7
    );
}

function alignmentCenters() {
    if (version === 1) return [];
    const count = Math.floor(version / 7) + 2;
    const step = version === 32
        ? 26
        : Math.ceil((version * 4 + count * 2 + 1) / (count * 2 - 2)) * 2;
    const positions = [6];
    for (let position = size - 7; positions.length < count; position -= step) {
        positions.splice(1, 0, position);
    }
    return positions;
}

function alignmentPatternCenters() {
    const positions = alignmentCenters();
    const last = positions.length - 1;
    const centers = [];
    positions.forEach((row, rowIndex) => {
        positions.forEach((column, columnIndex) => {
            if ((rowIndex === 0 && columnIndex === 0)
                || (rowIndex === 0 && columnIndex === last)
                || (rowIndex === last && columnIndex === 0)) return;
            centers.push([row, column]);
        });
    });
    return centers;
}

function isAlignmentModule(row, column) {
    return alignmentPatternCenters().some(([centerRow, centerColumn]) =>
        Math.abs(row - centerRow) <= 2 && Math.abs(column - centerColumn) <= 2
    );
}

function isVersionModule(row, column) {
    if (version < 7) return false;
    const top = size - 11;
    return (row >= top && row <= top + 2 && column <= 5)
        || (column >= top && column <= top + 2 && row <= 5);
}

function isTimingModule(row, column) {
    return (row === 6 && column >= 8 && column <= size - 9)
        || (column === 6 && row >= 8 && row <= size - 9);
}

function isFunctionModule(row, column) {
    return isFinderRegion(row, column)
        || isSeparatorModule(row, column)
        || isFormatModule(row, column)
        || isTimingModule(row, column)
        || isAlignmentModule(row, column)
        || isVersionModule(row, column)
        || (row === size - 8 && column === 8);
}

function isFixedPatternModule(row, column) {
    return isSeparatorModule(row, column)
        || isTimingModule(row, column)
        || isAlignmentModule(row, column)
        || (row === size - 8 && column === 8);
}

function fixedPatternIsBlack(row, column) {
    if (isSeparatorModule(row, column)) return false;
    if (isAlignmentModule(row, column)) {
        const center = alignmentPatternCenters().find(([centerRow, centerColumn]) =>
            Math.abs(row - centerRow) <= 2 && Math.abs(column - centerColumn) <= 2
        );
        if (!center) return false;
        return Math.max(Math.abs(row - center[0]), Math.abs(column - center[1])) !== 1;
    }
    if (isTimingModule(row, column)) return (row + column) % 2 === 0;
    return row === size - 8 && column === 8;
}

const maskedCells = [];
const unmaskedCells = [];

for (let currentVersion = 1; currentVersion <= 13; currentVersion++) {
    const option = document.createElement("option");
    const dimension = 17 + 4 * currentVersion;
    option.value = currentVersion;
    option.textContent = `Version ${currentVersion} (${dimension}×${dimension})`;
    versionSelect.appendChild(option);
}

function createGrids() {
    size = 17 + 4 * version;
    const cellSize = Math.min(18, Math.max(3, 360 / size));
    [maskedGrid, unmaskedGrid].forEach((grid) => {
        grid.style.setProperty("--grid-size", size);
        grid.style.setProperty("--cell-size", `${cellSize}px`);
        grid.replaceChildren();
    });
    maskedCells.length = 0;
    unmaskedCells.length = 0;

    for (let row = 0; row < size; row++) {
        for (let column = 0; column < size; column++) {
            const index = row * size + column;
            const inputCell = document.createElement("button");
            inputCell.type = "button";
            inputCell.className = "cell";
            inputCell.setAttribute("aria-label", `元データ row ${row + 1}, column ${column + 1}`);

            if (isFormatModule(row, column)) {
                inputCell.classList.add("format");
                inputCell.setAttribute("aria-label", `形式情報 row ${row + 1}, column ${column + 1}`);
            }

            if (isFixedPatternModule(row, column)) {
                inputCell.classList.add("fixed");
                if (fixedPatternIsBlack(row, column)) inputCell.classList.add("black");
                if (isSeparatorModule(row, column)) inputCell.classList.add("reserved");
            } else {
                inputCell.addEventListener("pointerdown", (event) => {
                    event.preventDefault();
                    drawing = true;
                    drawingBlack = !inputCell.classList.contains("black");
                    inputCell.classList.toggle("black", drawingBlack);
                    updateUnmasked();
                });

                inputCell.addEventListener("pointerenter", () => {
                    if (drawing) {
                        inputCell.classList.toggle("black", drawingBlack);
                        updateUnmasked();
                    }
                });
            }

            const outputCell = document.createElement("div");
            outputCell.className = "cell";
            outputCell.setAttribute("aria-hidden", "true");
            maskedCells[index] = inputCell;
            unmaskedCells[index] = outputCell;
            maskedGrid.appendChild(inputCell);
            unmaskedGrid.appendChild(outputCell);
        }
    }
}

function formatCoordinates(copy) {
    const coordinates = [];
    if (copy === 0) {
        for (let column = 0; column <= 5; column++) coordinates.push([8, column]);
        coordinates.push([8, 7], [8, 8], [7, 8]);
        for (let row = 5; row >= 0; row--) coordinates.push([row, 8]);
    } else {
        for (let offset = 0; offset <= 7; offset++) coordinates.push([8, size - 1 - offset]);
        for (let row = size - 7; row < size; row++) coordinates.push([row, 8]);
    }
    return coordinates;
}

function encodeFormatInfo(level, mask) {
    const data = (level << 3) | mask;
    let remainder = data << 10;
    for (let bit = 14; bit >= 10; bit--) {
        if (((remainder >>> bit) & 1) !== 0) remainder ^= 0x537 << (bit - 10);
    }
    return ((data << 10) | remainder) ^ 0x5412;
}

function decodeFormatCopy(copy) {
    let received = 0;
    formatCoordinates(copy).forEach(([row, column], bit) => {
        const cell = maskedCells[row * size + column];
        if (cell.classList.contains("black")) received |= 1 << bit;
    });

    let best = null;
    for (let level = 0; level < 4; level++) {
        for (let mask = 0; mask < 8; mask++) {
            const candidate = encodeFormatInfo(level, mask);
            let difference = received ^ candidate;
            let errors = 0;
            while (difference) {
                errors += difference & 1;
                difference >>>= 1;
            }
            if (!best || errors < best.errors) best = { level, mask, errors };
        }
    }
    return best && best.errors <= 3 ? best : null;
}

function detectMask() {
    const copies = [decodeFormatCopy(0), decodeFormatCopy(1)].filter(Boolean);
    if (copies.length === 0) return null;
    copies.sort((a, b) => a.errors - b.errors);
    if (copies.length > 1 && copies[0].errors === copies[1].errors
        && (copies[0].mask !== copies[1].mask || copies[0].level !== copies[1].level)) {
        return null;
    }
    return copies[0];
}

function readQrModules() {
    const bits = [];

    for (let right = size - 1; right > 0; right -= 2) {
        if (right === 6) right = 5;
        const left = right - 1;

        for (let offset = 0; offset < size; offset++) {
            const pairIndex = Math.floor((size - 1 - right) / 2);
            let row = (pairIndex % 2 === 0)
                ? size - 1 - offset
                : offset;

            for (const column of [right, left]) {
                if (isFunctionModule(row, column)) continue;
                const index = row * size + column;
                bits.push(unmaskedCells[index].classList.contains("black") ? "1" : "0");
            }
        }
    }

    return bits.join("");
}

function parseHeader(binary) {
    if (binary.length < 4) return null;

    const modeBits = binary.slice(0, 4);
    const mode = parseInt(modeBits, 2);
    const versionGroup = version <= 9 ? 0 : version <= 26 ? 1 : 2;
    const countLengths = {
        1: [10, 12, 14],
        2: [9, 11, 13],
        4: [8, 16, 16],
        8: [8, 10, 12]
    };
    const modeInfo = countLengths[mode] && {
        name: { 1: "数字", 2: "英数字", 4: "バイト", 8: "漢字" }[mode],
        countBits: countLengths[mode][versionGroup]
    };

    if (!modeInfo) {
        return {
            modeBits,
            modeName: mode === 0 ? "終端" : `未対応モード ${mode}`,
            countBits: "",
            count: null,
            restStart: 4
        };
    }

    if (binary.length < 4 + modeInfo.countBits) {
        return { modeBits, modeName: modeInfo.name, countBits: "", count: null, restStart: binary.length };
    }

    const countBits = binary.slice(4, 4 + modeInfo.countBits);
    return {
        modeBits,
        modeName: modeInfo.name,
        countBits,
        count: parseInt(countBits, 2),
        restStart: 4 + modeInfo.countBits
    };
}

function renderBinary(binary, header) {
    binaryOutput.replaceChildren();
    if (!binary) {
        binaryOutput.textContent = "データモジュールがありません";
        return;
    }

    if (header) {
        const highlighted = document.createElement("span");
        highlighted.className = "header-bits";
        highlighted.textContent = header.modeBits + header.countBits;
        binaryOutput.appendChild(highlighted);
        binaryOutput.appendChild(document.createTextNode(binary.slice(header.restStart)));
    } else {
        binaryOutput.textContent = binary;
    }
}

function updateReadout() {
    const binary = readQrModules();
    const bytes = [];
    for (let i = 0; i < binary.length; i += 8) {
        const chunk = binary.slice(i, i + 8);
        if (chunk.length === 8) bytes.push(parseInt(chunk, 2));
    }

    const header = parseHeader(binary);
    renderBinary(binary, header);
    hexOutput.textContent = bytes.length
        ? bytes.map((value) => value.toString(16).padStart(2, "0").toUpperCase()).join(" ")
        : "データモジュールがありません";

    headerOutput.replaceChildren();
    if (!header) {
        headerOutput.textContent = "モード情報を読み取れません";
        textOutput.textContent = "残りのデータを読み取れません";
        return;
    }

    const headerBox = document.createElement("span");
    headerBox.className = "header-bits";
    const countDescription = header.count === null
        ? "文字数フィールドなし"
        : `文字数 ${header.count}（${header.countBits}）`;
    headerBox.textContent = `モード ${header.modeName}（${header.modeBits}） / ${countDescription}`;
    headerOutput.appendChild(headerBox);

    const remainingBits = binary.slice(header.restStart);
    const remainingBytes = [];
    for (let i = 0; i + 8 <= remainingBits.length; i += 8) {
        remainingBytes.push(parseInt(remainingBits.slice(i, i + 8), 2));
    }
    const trailingBits = remainingBits.slice(remainingBytes.length * 8);
    const remainingHex = remainingBytes
        .map((value) => value.toString(16).padStart(2, "0").toUpperCase())
        .join(" ");
    const remainingText = remainingBytes.length
        ? new TextDecoder("utf-8", { fatal: false }).decode(new Uint8Array(remainingBytes))
        : "（完全な8ビットのバイトなし）";
    textOutput.textContent = `残り（誤り訂正コード語を含む全データ） HEX: ${remainingHex || "なし"}\n文字: ${remainingText}${trailingBits ? `\n末尾の端数ビット: ${trailingBits}` : ""}`;
}

function updateUnmasked() {
    detectedMask = detectMask();
    const selection = patternSelect.value;
    const pattern = selection === "none"
        ? null
        : selection === "auto"
            ? detectedMask?.mask ?? null
            : Number(selection);

    if (selection === "none") {
        maskDescription.textContent = "マスク解除なし（元データをそのまま表示）";
    } else if (selection === "auto") {
        maskDescription.textContent = detectedMask
            ? `形式情報からマスク${detectedMask.mask}を検知（誤り ${detectedMask.errors}/15）`
            : "形式情報からマスクを検知できません。形式情報を確認してください。";
    } else {
        maskDescription.textContent = `指定パターン${pattern}: ${formulas[pattern]}`;
    }

    for (let row = 0; row < size; row++) {
        for (let column = 0; column < size; column++) {
            const index = row * size + column;
            const inputCell = maskedCells[index];
            const outputCell = unmaskedCells[index];
            outputCell.className = inputCell.className.replace("fixed", "").replace("reserved", "").trim();

            if (isFixedPatternModule(row, column)) {
                outputCell.className = "cell";
                if (fixedPatternIsBlack(row, column)) {
                    outputCell.classList.add("black");
                }
                if (isSeparatorModule(row, column)) {
                    outputCell.classList.add("reserved");
                }
            } else if (isFunctionModule(row, column)) {
                outputCell.classList.toggle("black", inputCell.classList.contains("black"));
            } else if (pattern !== null && maskCondition(row, column, pattern)) {
                outputCell.classList.toggle("black", !inputCell.classList.contains("black"));
            } else {
                outputCell.classList.toggle("black", inputCell.classList.contains("black"));
            }
        }
    }

    updateReadout();
}

document.addEventListener("pointerup", () => {
    drawing = false;
});

document.getElementById("clear").addEventListener("click", () => {
    maskedCells.forEach((cell, index) => {
        if (!cell.classList.contains("fixed")) cell.classList.remove("black");
    });
    updateUnmasked();
});

versionSelect.addEventListener("change", () => {
    version = Number(versionSelect.value);
    createGrids();
    updateUnmasked();
});

patternSelect.addEventListener("change", updateUnmasked);
versionSelect.value = "1";
createGrids();
updateUnmasked();