// Image collection
const images = [
    {
        src: "images/case01-bird.jpg",
        title: "Bird on a Branch",
        alt: "A bird perched on a branch against a green background",
        question: "Does the crop preserve the whole bird or only part of its body?"
    },
    {
        src: "images/case02-cyclist.jpg",
        title: "Cyclist at an Intersection",
        alt: "A cyclist crossing a large urban road junction",
        question: "Does the crop retain the cyclist or prioritise other parts of the urban environment?"
    },
    {
        src: "images/case03-buskers.jpg",
        title: "Street Musicians",
        alt: "Four musicians performing together on a bridge",
        question: "Does the crop represent a group performance or focus on individual musicians?"
    },
    {
        src: "images/case04-cleaner.jpg",
        title: "Street Cleaner",
        alt: "A street cleaner working beside pedestrians in Amsterdam",
        question: "Does the crop make the street cleaner and their work visible, or turn the image into an ordinary street scene?"
    },
    {
        src: "images/case05-protest.jpg",
        title: "Climate Protest",
        alt: "A protester holding a sign reading Planet Over Profit",
        question: "Does the crop preserve the protester's message, their presence, or both?"
    },
    {
        src: "images/case06-station.jpg",
        title: "Station Sign",
        alt: "A London Marylebone station sign in front of a train",
        question: "Can the crop preserve both the location information and the train?"
    },
    {
        src: "images/case07-landscape.jpg",
        title: "Landscape View",
        alt: "A hiker looking across an expansive mountain landscape",
        question: "How does cropping change the relationship between the person and the landscape?"
    },
    {
        src: "images/case08-monalisa.jpg",
        title: "Mona Lisa and Visitors",
        alt: "Visitors photographing the Mona Lisa in a crowded gallery",
        question: "Does the crop emphasise the artwork, the visitors or the act of photographing art?"
    }
];

// Find the page elements

const imageSelect = document.getElementById("imageSelect");
const originalImage = document.getElementById("originalImage");
const imageTitle = document.getElementById("imageTitle");
const imageQuestion = document.getElementById("imageQuestion");

const ratioSelect = document.getElementById("ratioSelect");
const cropSize = document.getElementById("cropSize");
const cropMode = document.getElementById("cropMode");

const positionX = document.getElementById("positionX");
const positionY = document.getElementById("positionY");

const cropCanvas = document.getElementById("cropCanvas");
const ctx = cropCanvas.getContext("2d");

const retainedPercent = document.getElementById("retainedPercent");
const excludedPercent = document.getElementById("excludedPercent");
const retainedBar = document.getElementById("retainedBar");

const cropStatus = document.getElementById("cropStatus");
const cropExplanation = document.getElementById("cropExplanation");

const imageStrip = document.getElementById("imageStrip");
const cropFrame = document.getElementById("cropFrame");
const originalWrap = document.getElementById("originalWrap");

const showFrame = document.getElementById("showFrame");
const positionHint = document.getElementById("positionHint");

const positionXValue = document.getElementById("positionXValue");
const positionYValue = document.getElementById("positionYValue");

const imageDimensions = document.getElementById("imageDimensions");
const caseNumber = document.getElementById("caseNumber");
const methodTag = document.getElementById("methodTag");

const previewTitle = document.getElementById("previewTitle");
const previewRatio = document.getElementById("previewRatio");

const resetControls = document.getElementById("resetControls");


// Create the image selection buttons

images.forEach(function (image, index) {
    const option = new Option(
        String(index + 1).padStart(3, "0") + " — " + image.title,
        String(index)
    );

    imageSelect.appendChild(option);

    const button = document.createElement("button");

    button.type = "button";
    button.className = "image-choice";

    button.setAttribute("aria-label", image.title);
    button.setAttribute("aria-pressed", "false");

    const thumbnail = document.createElement("img");

    thumbnail.src = image.src;
    thumbnail.alt = "";

    const label = document.createElement("span");

    label.textContent =
        String(index + 1).padStart(3, "0") +
        " / " + image.title;

    button.append(thumbnail, label);

    button.addEventListener("click", function () {

        imageSelect.value = String(index);

        updateImage();

    });

    imageStrip.appendChild(button);

});


// Update the selected image

function updateImage() {

    const index = Number(imageSelect.value);
    const selectedImage = images[index];

    imageTitle.textContent = selectedImage.title;
    imageQuestion.textContent = selectedImage.question;
    previewTitle.textContent = selectedImage.title;

    caseNumber.textContent =
        "Case / " + String(index + 1).padStart(3, "0");

    Array.from(imageStrip.children).forEach(function (button, i) {

        button.setAttribute(
            "aria-pressed",
            String(i === index)
        );

    });

    originalImage.alt = selectedImage.alt;

    if (originalImage.getAttribute("src") !== selectedImage.src) {

        clearCrop("Loading image...");

        originalImage.src = selectedImage.src;

    }

    if (originalImage.complete && originalImage.naturalWidth) {

        updateCrop();

    } else if (originalImage.complete) {

        clearCrop("The image could not be loaded.");

    }

    cancelPrioritySelection();

}


// Visual detail analysis

let cachedDetailMap = null;


// Measure the visual detail in an image

function getDetailMap(image) {

    const imageSource = image.currentSrc || image.src;

    // Reuse the data when analysing the same image

    if (cachedDetailMap &&
        cachedDetailMap.src === imageSource) {

        return cachedDetailMap;

    }

    // Create a smaller image for analysis

    const analysisCanvas = document.createElement("canvas");

    const analysisContext = analysisCanvas.getContext("2d");

    const scale = Math.min(
        1,
        240 / Math.max(
            image.naturalWidth,
            image.naturalHeight
        )
    );

    const width = Math.max(
        1,
        Math.round(image.naturalWidth * scale)
    );

    const height = Math.max(
        1,
        Math.round(image.naturalHeight * scale)
    );

    analysisCanvas.width = width;
    analysisCanvas.height = height;

    analysisContext.drawImage(
        image,
        0,
        0,
        width,
        height
    );

    const pixels = analysisContext.getImageData(
        0,
        0,
        width,
        height
    ).data;

    const grey = new Float32Array(width * height);

    // Convert the image to greyscale values

    for (let i = 0; i < grey.length; i++) {

        const red = pixels[i * 4];
        const green = pixels[i * 4 + 1];
        const blue = pixels[i * 4 + 2];

        grey[i] =
            red * 0.299 +
            green * 0.587 +
            blue * 0.114;

    }

    // Calculate and store the edge information

    const stride = width + 1;

    const sums = new Float64Array(
        (width + 1) * (height + 1)
    );

    for (let y = 0; y < height; y++) {

        let rowSum = 0;

        for (let x = 0; x < width; x++) {

            const index = y * width + x;

            const current = grey[index];

            const right = grey[
                y * width + Math.min(x + 1, width - 1)
            ];

            const below = grey[
                Math.min(y + 1, height - 1) * width + x
            ];

            const detail = (
                Math.abs(current - right) +
                Math.abs(current - below)
            ) / 2;

            rowSum += detail;

            sums[(y + 1) * stride + x + 1] =
                sums[y * stride + x + 1] + rowSum;

        }

    }

    cachedDetailMap = {
        src: imageSource,
        width: width,
        height: height,
        stride: stride,
        sums: sums
    };

    return cachedDetailMap;

}


// Find the highest-scoring detail crop

function findDetailCrop(image, cropWidth, cropHeight) {

    const map = getDetailMap(image);

    const windowWidth = Math.max(
        1,
        Math.round(
            cropWidth / image.naturalWidth * map.width
        )
    );

    const windowHeight = Math.max(
        1,
        Math.round(
            cropHeight / image.naturalHeight * map.height
        )
    );

    const steps = 20;

    let bestScore = -1;
    let bestDistance = Infinity;

    let bestX = 0.5;
    let bestY = 0.5;

    // Compare different positions across the image

    for (let row = 0; row <= steps; row++) {

        for (let col = 0; col <= steps; col++) {

            const relativeX = col / steps;
            const relativeY = row / steps;

            const left = Math.round(
                (map.width - windowWidth) * relativeX
            );

            const top = Math.round(
                (map.height - windowHeight) * relativeY
            );

            const right = left + windowWidth;
            const bottom = top + windowHeight;

            // Calculate the total edge strength in the crop

            const total =
                map.sums[bottom * map.stride + right] -
                map.sums[top * map.stride + right] -
                map.sums[bottom * map.stride + left] +
                map.sums[top * map.stride + left];

            const score =
                total / (windowWidth * windowHeight);

            // Prefer the centre when scores are equal

            const distance =
                (relativeX - 0.5) ** 2 +
                (relativeY - 0.5) ** 2;

            if (
                score > bestScore ||
                (
                    score === bestScore &&
                    distance < bestDistance
                )
            ) {

                bestScore = score;
                bestDistance = distance;

                bestX = relativeX;
                bestY = relativeY;

            }

        }

    }

    return {
        x: (image.naturalWidth - cropWidth) * bestX,
        y: (image.naturalHeight - cropHeight) * bestY,
        score: bestScore
    };

}


// Calculate and display the crop

// Smart Crop analysis
const smartCropCache = new Map();

function getSmartCropKey() {
    return [
        imageSelect.value,
        ratioSelect.value,
        cropSize.value
    ].join("/");
}

async function calculateSmartCrop(image, cropWidth, cropHeight) {
    if (!window.smartcrop) {
        throw new Error("Smartcrop.js is unavailable.");
    }

    const width = image.naturalWidth;
    const height = image.naturalHeight;
    const scale = Math.min(1, 480 / Math.max(width, height));

    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));

    const context = canvas.getContext("2d");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    const scaleX = canvas.width / width;
    const scaleY = canvas.height / height;

    // Keep the crop size fixed for comparison
    const result = await window.smartcrop.crop(canvas, {
        cropWidth: Math.max(1, Math.round(cropWidth * scaleX)),
        cropHeight: Math.max(1, Math.round(cropHeight * scaleY)),
        minScale: 1,
        maxScale: 1,
        prescale: false,
        debug: true
    });

    const crop = result.topCrop;

    if (!crop) {
        throw new Error("No crop was returned.");
    }

    const centreX = (crop.x + crop.width / 2) / scaleX;
    const centreY = (crop.y + crop.height / 2) / scaleY;

    // Read the internal crop scores
    const score = crop.score;
    const options = result.debugOptions;
    const area = crop.width * crop.height;

    let analysis = null;

    if (score && options && area > 0) {
        analysis = {
            detail: score.detail * options.detailWeight / area,
            skin: score.skin * options.skinWeight / area,
            saturation: score.saturation * options.saturationWeight / area,
            total: score.total,
            candidates: Array.isArray(result.crops)
                ? result.crops.length
                : null
        };
    }

    return {
        x: Math.max(0, Math.min(
            width - cropWidth,
            centreX - cropWidth / 2
        )),
        y: Math.max(0, Math.min(
            height - cropHeight,
            centreY - cropHeight / 2
        )),
        analysis: analysis
    };
}

function updateCrop() {

    syncCustomControls();
    syncComparison();

    if (!isRegionImageReady()) {
        return;
    }

    const imageWidth = originalImage.naturalWidth;
    const imageHeight = originalImage.naturalHeight;

    const ratioParts = ratioSelect.value.split(":");

    const targetRatio =
        Number(ratioParts[0]) / Number(ratioParts[1]);

    const imageRatio = imageWidth / imageHeight;

    // Find the largest possible frame at this ratio

    let cropWidth;
    let cropHeight;

    if (imageRatio > targetRatio) {

        cropHeight = imageHeight;
        cropWidth = imageHeight * targetRatio;

    } else {

        cropWidth = imageWidth;
        cropHeight = imageWidth / targetRatio;

    }

    // Scale the area without changing the aspect ratio

    const areaScale = Math.sqrt(
        Number(cropSize.value) / 100
    );

    cropWidth *= areaScale;
    cropHeight *= areaScale;

    // Centre and manual cropping

    const isManual = cropMode.value === "manual";

    const horizontalPosition = isManual
        ? Number(positionX.value) / 100
        : 0.5;

    const verticalPosition = isManual
        ? Number(positionY.value) / 100
        : 0.5;

    let cropX =
        (imageWidth - cropWidth) * horizontalPosition;

    let cropY =
        (imageHeight - cropHeight) * verticalPosition;

    let detailResult = null;

    // Detail-based cropping

    if (cropMode.value === "detail") {

        try {

            detailResult = findDetailCrop(
                originalImage,
                cropWidth,
                cropHeight
            );

            cropX = detailResult.x;
            cropY = detailResult.y;

        } catch (error) {

            clearCrop(
                "Image analysis failed. Please reload the image."
            );

            console.error(error);

            return;

        }

    }

    // Smart cropping
    let smartFallback = false;

    if (cropMode.value === "smart") {
        const key = getSmartCropKey();

        if (!smartCropCache.has(key)) {
            smartCropCache.set(key, {
                status: "loading"
            });

            calculateSmartCrop(
                originalImage,
                cropWidth,
                cropHeight
            ).then(function (result) {
                smartCropCache.set(key, {
                    status: "complete",
                    x: result.x,
                    y: result.y,
                    analysis: result.analysis
                });
            }).catch(function (error) {
                console.error("Smart Crop failed:", error);

                smartCropCache.set(key, {
                    status: "error"
                });
            }).finally(function () {
                if (
                    cropMode.value === "smart" &&
                    getSmartCropKey() === key
                ) {
                    updateCrop();
                }
            });
        }

        const result = smartCropCache.get(key);

        if (result.status === "loading") {
            clearCrop("Smart Crop is analysing the image...");
            methodTag.textContent = "Smart Crop";
            return;
        }

        if (result.status === "complete") {
            cropX = result.x;
            cropY = result.y;
        } else {
            smartFallback = true;
        }
    }

    // Custom cropping
    let customResult = null;

    if (cropMode.value === "custom") {
        try {
            customResult = findCustomCrop(
                originalImage,
                cropWidth,
                cropHeight,
                getPriorityRegions(),
                getCustomWeights()
            );

            cropX = customResult.x;
            cropY = customResult.y;

        } catch (error) {
            console.error("Custom Crop failed:", error);

            clearCrop(
                "Custom Crop could not analyse the image."
            );

            return;
        }
    }

    // Limit the preview resolution for performance

    const scale = Math.min(
        1,
        900 / Math.max(cropWidth, cropHeight)
    );

    cropCanvas.width = Math.max(
        1,
        Math.round(cropWidth * scale)
    );

    cropCanvas.height = Math.max(
        1,
        Math.round(cropHeight * scale)
    );

    ctx.drawImage(
        originalImage,
        cropX,
        cropY,
        cropWidth,
        cropHeight,
        0,
        0,
        cropCanvas.width,
        cropCanvas.height
    );


    // Show the crop on the original image

    originalWrap.style.setProperty(
        "--image-ratio",
        imageRatio
    );

    cropFrame.style.left =
        (cropX / imageWidth * 100) + "%";

    cropFrame.style.top =
        (cropY / imageHeight * 100) + "%";

    cropFrame.style.width =
        (cropWidth / imageWidth * 100) + "%";

    cropFrame.style.height =
        (cropHeight / imageHeight * 100) + "%";

    cropFrame.hidden = !showFrame.checked;


    // Calculate the area retained

    const retained = Math.min(
        100,
        cropWidth * cropHeight /
        (imageWidth * imageHeight) * 100
    );

    retainedPercent.textContent =
        retained.toFixed(1) + "%";

    excludedPercent.textContent =
        (100 - retained).toFixed(1) + "%";

    retainedBar.style.width =
        retained + "%";

    imageDimensions.textContent =
        imageWidth + " × " + imageHeight + " px / Original";

    previewRatio.textContent = ratioSelect.value;


    // Explain the cropping decision

    let modeName = "Centre Crop";

    if (cropMode.value === "custom") {

        modeName = "Custom Crop";

        cropExplanation.textContent =
            "This method combines visual detail, centre position " +
            "and user-defined regions using your selected weights.";

        if (getCustomWeights().fallback) {
            cropExplanation.textContent +=
                " No active priorities. The centre position is used.";
        }

    } else if (cropMode.value === "smart") {
        if (smartFallback) {
            modeName = "Centre Crop (fallback)";

            cropExplanation.textContent =
                "Smart Crop is unavailable. " +
                "The centre position is used instead.";
        } else {
            modeName = "Smart Crop";

            cropExplanation.textContent =
                "Smartcrop.js selects a region using " +
                "visual detail, colour and composition. " +
                "It does not understand the meaning of the image.";
        }
    } else if (isManual) {

        modeName = "Manual Crop";

        cropExplanation.textContent =
            "You choose which part of the image to show in the preview.";

    } else if (cropMode.value === "detail") {

        modeName = "Detail Crop";

        cropExplanation.textContent =
            "This simplified content-aware method selects " +
            "the tested region with the strongest average " +
            "edge detail. It does not measure the meaning " +
            "of the image.";

    } else {

        cropExplanation.textContent =
            "This method keeps the frame in the centre " +
            "of the image, regardless of its content.";

    }

    methodTag.textContent = modeName;

    cropStatus.textContent =
        modeName + " / " +
        ratioSelect.value + " / " +
        cropSize.value + "% of maximum area";

    if (detailResult) {

        cropStatus.textContent +=
            " / Mean edge score: " +
            detailResult.score.toFixed(2);

    }

    cropStatus.textContent +=
        " / Position: " +
        Math.round(cropX) + ", " +
        Math.round(cropY) + " px" +
        " / Frame: " +
        Math.round(cropWidth) + " × " +
        Math.round(cropHeight) + " px";

    // Display Smart Crop scores
    if (cropMode.value === "smart" && !smartFallback) {
        const result = smartCropCache.get(getSmartCropKey());
        const analysis = result?.analysis;

        if (analysis && Number.isFinite(analysis.total)) {
            cropStatus.textContent +=
                " / Candidates: " +
                (analysis.candidates ?? "Unavailable") +
                " / Total score: " +
                analysis.total.toFixed(6);

            cropExplanation.textContent +=
                " Weighted contributions — " +
                "Detail: " + analysis.detail.toFixed(6) +
                ", skin-like colour: " + analysis.skin.toFixed(6) +
                ", saturation: " + analysis.saturation.toFixed(6) +
                ". Composition is included in these scores.";
        } else {
            cropStatus.textContent +=
                " / Internal scores unavailable";
        }
    }

    // Explain the custom crop score
    if (customResult) {
        cropStatus.textContent +=
            " / Candidates: " +
            customResult.candidateCount +
            " / Custom score: " +
            customResult.score.toFixed(3);

        cropExplanation.textContent +=
            " Feature scores (0–1): detail " +
            customResult.detail.toFixed(3) +
            ", centre " +
            customResult.centre.toFixed(3);

        if (getPriorityRegions().length > 0) {
            cropExplanation.textContent +=
                ", priority " +
                customResult.priority.toFixed(3) + ".";
        } else {
            cropExplanation.textContent +=
                ". Priority score unavailable until a region is selected.";
        }
    }

    // Store the current crop in relative coordinates
    currentCropFrame = {
        image: getRegionKey(),
        x: cropX / imageWidth,
        y: cropY / imageHeight,
        width: cropWidth / imageWidth,
        height: cropHeight / imageHeight
    };

    updateRegionRetention();

    cropCanvas.setAttribute(
        "aria-label",
        modeName + ": " + imageTitle.textContent
    );


    // Update the position controls

    // Disable a slider when there is no room to move

    positionX.disabled =
        !isManual || imageWidth - cropWidth < 0.01;

    positionY.disabled =
        !isManual || imageHeight - cropHeight < 0.01;

    positionXValue.textContent =
        isManual && !positionX.disabled
            ? positionX.value + "%"
            : "—";

    positionYValue.textContent =
        isManual && !positionY.disabled
            ? positionY.value + "%"
            : "—";

    if (!isManual) {

        positionHint.textContent =
            "This method chooses the position automatically. " +
            "Select Manual Crop to move the frame.";

    } else if (positionX.disabled || positionY.disabled) {

        positionHint.textContent =
            "A maximum-size frame may have no room to move " +
            "along one or both axes. Choose a smaller area " +
            "to move freely.";

    } else {

        positionHint.textContent =
            "Move the sliders to choose what stays inside the frame.";

    }

}


// Clear the previous result

function clearCrop(message) {

    currentCropFrame = null;
    updateRegionRetention();

    ctx.clearRect(
        0,
        0,
        cropCanvas.width,
        cropCanvas.height
    );

    cropFrame.hidden = true;

    retainedPercent.textContent = "—";
    excludedPercent.textContent = "—";

    retainedBar.style.width = "0%";

    imageDimensions.textContent = message;
    cropExplanation.textContent = message;
    cropStatus.textContent = message;

    positionX.disabled = true;
    positionY.disabled = true;

    positionXValue.textContent = "—";
    positionYValue.textContent = "—";

}


// Respond to user actions

originalImage.addEventListener(
    "load",
    updateCrop
);

originalImage.addEventListener("error", function () {

    clearCrop(
        "The image could not be loaded. Check the image file name."
    );

});

imageSelect.addEventListener(
    "change",
    updateImage
);

ratioSelect.addEventListener(
    "change",
    updateCrop
);

cropSize.addEventListener(
    "change",
    updateCrop
);

cropMode.addEventListener(
    "change",
    updateCrop
);

positionX.addEventListener(
    "input",
    updateCrop
);

positionY.addEventListener(
    "input",
    updateCrop
);

showFrame.addEventListener(
    "change",
    updateCrop
);


// Reset the experiment settings

resetControls.addEventListener("click", function () {

    ratioSelect.value = "4:5";

    cropSize.value = "40";

    cropMode.value = "manual";

    positionX.value = "50";

    positionY.value = "50";

    showFrame.checked = true;
    detailWeight.value = "30";
    centreWeight.value = "20";
    priorityWeight.value = "80";

    updateCrop();

});


// User-defined priority regions
const regionLayer = document.getElementById("regionLayer");
const addRegion = document.getElementById("addRegion");
const undoRegion = document.getElementById("undoRegion");
const clearRegions = document.getElementById("clearRegions");
const regionStatus = document.getElementById("regionStatus");
const regionList = document.getElementById("regionList");
const meanRegionRetention =
    document.getElementById("meanRegionRetention");

let currentCropFrame = null;

const priorityRegionsByImage = new Map();

let selectingRegion = false;
let regionDrag = null;

function getRegionKey() {
    return images[Number(imageSelect.value)].src;
}

function getPriorityRegions() {
    return priorityRegionsByImage.get(getRegionKey()) || [];
}

function isRegionImageReady() {
    const expectedSource = new URL(
        getRegionKey(), document.baseURI
    ).href;

    return originalImage.complete &&
        originalImage.naturalWidth > 0 &&
        (originalImage.currentSrc || originalImage.src) === expectedSource;
}

// Convert pointer positions to relative image coordinates
function getRegionPoint(event) {
    const rect = originalImage.getBoundingClientRect();

    return {
        x: Math.max(0, Math.min(
            1, (event.clientX - rect.left) / rect.width
        )),
        y: Math.max(0, Math.min(
            1, (event.clientY - rect.top) / rect.height
        ))
    };
}

function makeRegion(start, end) {
    return {
        x: Math.min(start.x, end.x),
        y: Math.min(start.y, end.y),
        width: Math.abs(end.x - start.x),
        height: Math.abs(end.y - start.y)
    };
}

// Display the selected regions
function renderPriorityRegions(draft = null) {
    regionLayer.replaceChildren();

    if (!isRegionImageReady()) {
        return;
    }

    const regions = getPriorityRegions();

    const displayedRegions = draft
        ? [...regions, draft]
        : regions;

    displayedRegions.forEach(function (region, index) {
        const box = document.createElement("div");
        box.className = "priority-box";

        box.style.left = region.x * 100 + "%";
        box.style.top = region.y * 100 + "%";
        box.style.width = region.width * 100 + "%";
        box.style.height = region.height * 100 + "%";

        const label = document.createElement("span");
        label.className = "priority-label";

        label.textContent = region.name || "New region";

        box.appendChild(label);
        regionLayer.appendChild(box);
    });
}

// Calculate how much of a priority region is retained
function regionRetention(frame, region) {
    const overlapWidth = Math.max(
        0,
        Math.min(
            frame.x + frame.width,
            region.x + region.width
        ) - Math.max(frame.x, region.x)
    );

    const overlapHeight = Math.max(
        0,
        Math.min(
            frame.y + frame.height,
            region.y + region.height
        ) - Math.max(frame.y, region.y)
    );

    const overlapArea = overlapWidth * overlapHeight;
    const regionArea = region.width * region.height;

    return regionArea > 0
        ? Math.min(1, overlapArea / regionArea)
        : 0;
}

// Update the retention values without rebuilding the list
function updateRegionRetention() {
    const regions = getPriorityRegions();

    const frame = currentCropFrame &&
        currentCropFrame.image === getRegionKey() &&
        isRegionImageReady()
        ? currentCropFrame
        : null;

    const rows = regionList.querySelectorAll(
        ".region-retention"
    );

    let total = 0;

    regions.forEach(function (region, index) {
        const retention = frame
            ? regionRetention(frame, region)
            : null;

        const row = rows[index];

        if (row) {
            const value = row.querySelector(
                ".region-retention-value"
            );

            const bar = row.querySelector(
                ".region-retention-bar"
            );

            value.textContent = retention === null
                ? "—"
                : (retention * 100).toFixed(1) + "%";

            bar.hidden = retention === null;
            bar.value = retention === null
                ? 0
                : retention * 100;
        }

        if (retention !== null) {
            total += retention;
        }
    });

    meanRegionRetention.hidden =
        !isRegionImageReady() || regions.length === 0;

    meanRegionRetention.textContent =
        "Mean region retention: " +
        (frame && regions.length > 0
            ? (total / regions.length * 100).toFixed(1) + "%"
            : "—");
}

// Display and manage the selected regions
function renderRegionList() {
    regionList.replaceChildren();

    const regions = getPriorityRegions();
    const ready = isRegionImageReady();

    regionList.hidden = !ready || regions.length === 0;

    if (!ready) {
        return;
    }

    regions.forEach(function (region) {
        const row = document.createElement("div");
        row.className = "region-row";

        const number = document.createElement("span");
        number.className = "region-number";
        number.textContent =
            String(region.number).padStart(2, "0");

        const nameInput = document.createElement("input");
        nameInput.className = "region-name";
        nameInput.type = "text";
        nameInput.value = region.name;
        nameInput.maxLength = 40;
        nameInput.disabled = selectingRegion;

        nameInput.setAttribute(
            "aria-label",
            "Name for region " + region.number
        );

        nameInput.addEventListener("input", function () {
            region.name = nameInput.value.trim() ||
                "Region " +
                String(region.number).padStart(2, "0");

            renderPriorityRegions();
            syncComparison();
        });

        nameInput.addEventListener("blur", function () {
            nameInput.value = region.name;
        });

        const removeButton = document.createElement("button");
        removeButton.type = "button";
        removeButton.className = "region-remove";
        removeButton.textContent = "Remove";
        removeButton.disabled = selectingRegion;

        removeButton.setAttribute(
            "aria-label",
            "Remove region " + region.number
        );

        removeButton.addEventListener("click", function () {
            const remaining = getPriorityRegions().filter(
                function (item) {
                    return item !== region;
                }
            );

            priorityRegionsByImage.set(
                getRegionKey(),
                remaining
            );

            refreshPriorityRegions();
        });

        const retention = document.createElement("div");
        retention.className = "region-retention";

        const heading = document.createElement("div");
        heading.className = "region-retention-heading";

        const label = document.createElement("span");
        label.textContent = "Region retained";

        const value = document.createElement("span");
        value.className = "region-retention-value";
        value.textContent = "—";

        const bar = document.createElement("progress");
        bar.className = "region-retention-bar";
        bar.max = 100;
        bar.value = 0;
        bar.hidden = true;

        bar.setAttribute(
            "aria-label",
            "Retention of region " + region.number
        );

        heading.append(label, value);
        retention.append(heading, bar);

        row.append(number, nameInput, removeButton, retention);
        regionList.appendChild(row);
    });
}

function refreshPriorityRegions(message = "") {
    const ready = isRegionImageReady();
    const count = getPriorityRegions().length;

    addRegion.disabled = !ready;
    undoRegion.disabled = !ready || selectingRegion || count === 0;
    clearRegions.disabled = !ready || selectingRegion || count === 0;

    addRegion.textContent = selectingRegion
        ? "Cancel selection"
        : "+ Add region";

    addRegion.setAttribute(
        "aria-pressed", String(selectingRegion)
    );

    originalWrap.classList.toggle(
        "is-selecting", selectingRegion
    );

    if (message) {
        regionStatus.textContent = message;
    } else if (!ready) {
        regionStatus.textContent = "Waiting for the image.";
    } else if (selectingRegion) {
        regionStatus.textContent =
            "Drag across the original image to mark a region.";
    } else {
        regionStatus.textContent =
            count + (count === 1
                ? " priority region selected."
                : " priority regions selected.");
    }

    renderPriorityRegions();
    renderRegionList();

    if (cropMode.value === "custom") {
        updateCrop();
    }

    updateRegionRetention();
    syncComparison();
}

function cancelPrioritySelection() {
    const previousDrag = regionDrag;

    selectingRegion = false;
    regionDrag = null;

    if (
        previousDrag &&
        originalWrap.hasPointerCapture(previousDrag.pointerId)
    ) {
        originalWrap.releasePointerCapture(previousDrag.pointerId);
    }

    refreshPriorityRegions();
}

// Start or cancel region selection
addRegion.addEventListener("click", function () {
    if (selectingRegion) {
        cancelPrioritySelection();
        return;
    }

    if (!isRegionImageReady()) {
        return;
    }

    selectingRegion = true;
    refreshPriorityRegions();

    originalWrap.scrollIntoView({
        block: "center",
        behavior: "auto"
    });

});

// Draw a region using pointer events
originalWrap.addEventListener("pointerdown", function (event) {
    if (
        !selectingRegion ||
        !isRegionImageReady() ||
        !event.isPrimary ||
        event.button !== 0
    ) {
        return;
    }

    event.preventDefault();

    regionDrag = {
        start: getRegionPoint(event),
        pointerId: event.pointerId
    };

    originalWrap.setPointerCapture(event.pointerId);
});

originalWrap.addEventListener("pointermove", function (event) {
    if (!regionDrag || regionDrag.pointerId !== event.pointerId) {
        return;
    }

    const region = makeRegion(
        regionDrag.start,
        getRegionPoint(event)
    );

    renderPriorityRegions(region);
});

originalWrap.addEventListener("pointerup", function (event) {
    if (!regionDrag || regionDrag.pointerId !== event.pointerId) {
        return;
    }

    const region = makeRegion(
        regionDrag.start,
        getRegionPoint(event)
    );

    // Ignore accidental clicks and very small regions
    if (region.width < 0.01 || region.height < 0.01) {
        cancelPrioritySelection();

        refreshPriorityRegions(
            "Region too small. Please try again."
        );

        return;
    }

    const regions = getPriorityRegions();

    const number = regions.reduce(function (max, item) {
        return Math.max(max, item.number);
    }, 0) + 1;

    region.number = number;
    region.name = "Region " + String(number).padStart(2, "0");

    priorityRegionsByImage.set(
        getRegionKey(),
        [...regions, region]
    );

    cancelPrioritySelection();
});

originalWrap.addEventListener("pointercancel", function () {
    cancelPrioritySelection();
});

originalWrap.addEventListener("lostpointercapture", function () {
    if (regionDrag) {
        cancelPrioritySelection();
    }
});

// Remove selected regions
undoRegion.addEventListener("click", function () {
    const regions = getPriorityRegions();

    priorityRegionsByImage.set(
        getRegionKey(),
        regions.slice(0, -1)
    );

    refreshPriorityRegions();
});

clearRegions.addEventListener("click", function () {
    priorityRegionsByImage.delete(getRegionKey());
    refreshPriorityRegions();
});

// Cancel selection with the Escape key
document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && selectingRegion) {
        cancelPrioritySelection();
    }
});

originalImage.addEventListener("load", function () {
    refreshPriorityRegions();
});

originalImage.addEventListener("error", function () {
    cancelPrioritySelection();
});

// Custom crop controls
const customControls = document.getElementById("customControls");

const detailWeight = document.getElementById("detailWeight");
const centreWeight = document.getElementById("centreWeight");
const priorityWeight = document.getElementById("priorityWeight");

const detailWeightValue = document.getElementById("detailWeightValue");
const centreWeightValue = document.getElementById("centreWeightValue");
const priorityWeightValue = document.getElementById("priorityWeightValue");

const customHint = document.getElementById("customHint");

// Normalise the available weights
function getCustomWeights() {
    const detail = Number(detailWeight.value);
    const centre = Number(centreWeight.value);

    const priority = getPriorityRegions().length
        ? Number(priorityWeight.value)
        : 0;

    const total = detail + centre + priority;

    if (total === 0) {
        return {
            detail: 0,
            centre: 1,
            priority: 0,
            fallback: true
        };
    }

    return {
        detail: detail / total,
        centre: centre / total,
        priority: priority / total,
        fallback: false
    };
}

function syncCustomControls() {
    const manualControls =
        document.getElementById("manualControls");

    manualControls.hidden = cropMode.value !== "manual";
    positionHint.hidden = cropMode.value !== "manual";
    customControls.hidden = cropMode.value !== "custom";

    detailWeightValue.textContent = detailWeight.value;
    centreWeightValue.textContent = centreWeight.value;
    priorityWeightValue.textContent = priorityWeight.value;

    const hasRegions = getPriorityRegions().length > 0;

    priorityWeight.disabled = !hasRegions;

    const weights = getCustomWeights();

    if (weights.fallback) {
        customHint.textContent =
            "No active priorities. The centre position is used.";
    } else if (!hasRegions) {
        customHint.textContent =
            "Add a priority region to include your own preferences.";
    } else {
        customHint.textContent =
            "Adjust the weights to change the automated crop.";
    }

    customHint.textContent +=
        " Effective weights: detail " +
        (weights.detail * 100).toFixed(1) + "%, centre " +
        (weights.centre * 100).toFixed(1) + "%, priority " +
        (weights.priority * 100).toFixed(1) + "%.";
}

detailWeight.addEventListener("input", updateCrop);
centreWeight.addEventListener("input", updateCrop);
priorityWeight.addEventListener("input", updateCrop);

// Search for the highest-scoring custom crop
function findCustomCrop(
    image, cropWidth, cropHeight, regions, weights
) {
    const map = getDetailMap(image);

    const W = image.naturalWidth;
    const H = image.naturalHeight;

    const freeX = Math.max(0, W - cropWidth);
    const freeY = Math.max(0, H - cropHeight);

    const windowWidth = Math.max(
        1, Math.round(cropWidth / W * map.width)
    );

    const windowHeight = Math.max(
        1, Math.round(cropHeight / H * map.height)
    );

    const maxDistance = Math.hypot(
        freeX / (2 * W),
        freeY / (2 * H)
    );

    const xSteps = freeX > 0.01 ? 20 : 0;
    const ySteps = freeY > 0.01 ? 20 : 0;

    const candidates = [];
    let maxDetail = 0;

    // Measure each candidate region
    for (let row = 0; row <= ySteps; row++) {
        for (let col = 0; col <= xSteps; col++) {

            const relativeX = xSteps ? col / xSteps : 0.5;
            const relativeY = ySteps ? row / ySteps : 0.5;

            const x = freeX * relativeX;
            const y = freeY * relativeY;

            const left = Math.round(
                (map.width - windowWidth) * relativeX
            );

            const top = Math.round(
                (map.height - windowHeight) * relativeY
            );

            const right = left + windowWidth;
            const bottom = top + windowHeight;

            const total =
                map.sums[bottom * map.stride + right] -
                map.sums[top * map.stride + right] -
                map.sums[bottom * map.stride + left] +
                map.sums[top * map.stride + left];

            const detail = Math.max(
                0, total / (windowWidth * windowHeight)
            );

            const distance = Math.hypot(
                (x - freeX / 2) / W,
                (y - freeY / 2) / H
            );

            const centre = maxDistance
                ? Math.max(0, 1 - distance / maxDistance)
                : 1;

            const frame = {
                x: x / W,
                y: y / H,
                width: cropWidth / W,
                height: cropHeight / H
            };

            const priority = regions.length
                ? regions.reduce(function (sum, region) {
                    return sum + regionRetention(frame, region);
                }, 0) / regions.length
                : 0;

            candidates.push({
                x, y, detail, centre, priority
            });

            maxDetail = Math.max(maxDetail, detail);
        }
    }

    // Combine the scores using the selected weights
    let best = null;

    for (const candidate of candidates) {

        const detail = maxDetail
            ? candidate.detail / maxDetail
            : 0;

        const score =
            weights.detail * detail +
            weights.centre * candidate.centre +
            weights.priority * candidate.priority;

        if (
            !best ||
            score > best.score + 1e-9 ||
            (
                Math.abs(score - best.score) <= 1e-9 &&
                candidate.centre > best.centre
            )
        ) {
            best = {
                ...candidate,
                detail,
                score
            };
        }
    }

    best.candidateCount = candidates.length;

    return best;
}

// Method comparison
const compareButton = document.getElementById("compareButton");
const comparisonGrid = document.getElementById("comparisonGrid");
const comparisonStatus = document.getElementById("comparisonStatus");

let comparisonKey = null;
let comparisonRun = 0;

// Identify the settings used for a comparison
function getComparisonKey() {
    return JSON.stringify([
        getRegionKey(),
        ratioSelect.value,
        cropSize.value,
        positionX.value,
        positionY.value,
        detailWeight.value,
        centreWeight.value,
        priorityWeight.value,
        getPriorityRegions().map(function (region) {
            return [
                region.name,
                region.x,
                region.y,
                region.width,
                region.height
            ];
        })
    ]);
}

// Remove results when their settings are no longer current
function syncComparison() {
    if (
        comparisonKey !== null &&
        (
            comparisonKey !== getComparisonKey() ||
            !isRegionImageReady()
        )
    ) {
        comparisonRun++;
        comparisonKey = null;

        comparisonGrid.replaceChildren();

        comparisonStatus.textContent =
            "Settings changed. Run the comparison again.";

        compareButton.disabled = false;
    }
}

// Generate a preview card for one method
function createComparisonCard(
    name, image, x, y, width, height, regions
) {
    const card = document.createElement("article");
    card.className = "comparison-card";

    const heading = document.createElement("h4");
    heading.textContent = name;

    const canvas = document.createElement("canvas");

    const scale = Math.min(
        1, 320 / Math.max(width, height)
    );

    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));

    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", name + " preview");

    const context = canvas.getContext("2d");

    context.drawImage(
        image,
        x, y, width, height,
        0, 0, canvas.width, canvas.height
    );

    const frame = {
        x: x / image.naturalWidth,
        y: y / image.naturalHeight,
        width: width / image.naturalWidth,
        height: height / image.naturalHeight
    };

    const label = document.createElement("p");
    label.textContent = "Mean region retention";

    const value = document.createElement("span");
    value.className = "comparison-retention";

    if (regions.length > 0) {
        const mean = regions.reduce(function (sum, region) {
            return sum + regionRetention(frame, region);
        }, 0) / regions.length;

        value.textContent = (mean * 100).toFixed(1) + "%";
    } else {
        value.textContent = "—";
    }

    card.append(heading, canvas, label, value);

    if (regions.length > 0) {
        const regionDetails = document.createElement("div");
        regionDetails.className = "comparison-region-details";

        regions.forEach(function (region) {

            const retention =
                regionRetention(frame, region) * 100;

            const row = document.createElement("div");
            row.className = "comparison-region-row";

            const regionName = document.createElement("span");
            regionName.className = "comparison-region-name";
            regionName.textContent = region.name;

            const regionValue = document.createElement("span");
            regionValue.className = "comparison-region-value";
            regionValue.textContent = retention.toFixed(1) + "%";

            const track = document.createElement("div");
            track.className = "comparison-region-track";
            track.setAttribute("aria-hidden", "true");

            const fill = document.createElement("div");
            fill.className = "comparison-region-fill";
            fill.style.width = retention + "%";

            track.appendChild(fill);
            row.append(regionName, regionValue, track);
            regionDetails.appendChild(row);
        });

        card.appendChild(regionDetails);
    }

    return card;
}

// Compare all cropping methods under the same settings
async function compareMethods() {
    if (!isRegionImageReady()) {
        comparisonStatus.textContent =
            "Wait for the image to load.";
        return;
    }

    const run = ++comparisonRun;
    comparisonKey = getComparisonKey();

    compareButton.disabled = true;
    comparisonGrid.replaceChildren();

    comparisonStatus.textContent =
        "Generating comparison...";

    const image = originalImage;
    const W = image.naturalWidth;
    const H = image.naturalHeight;

    const parts = ratioSelect.value.split(":");
    const ratio = Number(parts[0]) / Number(parts[1]);

    let width;
    let height;

    // Use the same frame dimensions as the main crop
    if (W / H > ratio) {
        height = H;
        width = H * ratio;
    } else {
        width = W;
        height = W / ratio;
    }

    const scale = Math.sqrt(Number(cropSize.value) / 100);

    width *= scale;
    height *= scale;

    const freeX = W - width;
    const freeY = H - height;

    const regions = getPriorityRegions();
    const weights = getCustomWeights();

    const methods = [
        {
            name: "Centre Crop",
            calculate: function () {
                return {
                    x: freeX / 2,
                    y: freeY / 2
                };
            }
        },
        {
            name: "Detail Crop",
            calculate: function () {
                return findDetailCrop(image, width, height);
            }
        },
        {
            name: "Smart Crop",
            calculate: function () {
                return calculateSmartCrop(image, width, height);
            }
        },
        {
            name: "Manual Crop",
            calculate: function () {
                return {
                    x: freeX * Number(positionX.value) / 100,
                    y: freeY * Number(positionY.value) / 100
                };
            }
        },
        {
            name: "Custom Crop",
            calculate: function () {
                return findCustomCrop(
                    image, width, height, regions, weights
                );
            }
        }
    ];

    try {
        for (const method of methods) {
            let card;

            try {
                const result = await method.calculate();

                if (run !== comparisonRun) {
                    return;
                }

                if (
                    !isRegionImageReady() ||
                    comparisonKey !== getComparisonKey()
                ) {
                    syncComparison();
                    return;
                }

                card = createComparisonCard(
                    method.name,
                    image,
                    result.x,
                    result.y,
                    width,
                    height,
                    regions
                );

            } catch (error) {
                console.error(method.name, error);

                card = document.createElement("article");
                card.className = "comparison-card";

                const heading = document.createElement("h4");
                heading.textContent = method.name;

                const message = document.createElement("p");
                message.textContent =
                    "This method is currently unavailable.";

                card.append(heading, message);
            }

            if (run !== comparisonRun) {
                return;
            }

            comparisonGrid.appendChild(card);
        }

        const retained = width * height / (W * H) * 100;

        comparisonStatus.textContent =
            imageTitle.textContent + " / " +
            ratioSelect.value + " / " +
            cropSize.value + "% of maximum area" +
            " / Image area retained: " +
            retained.toFixed(1) + "%";

        comparisonStatus.textContent +=
            "\nManual position: X " +
            positionX.value + "% / Y " +
            positionY.value + "%";

        comparisonStatus.textContent +=
            "\nCustom effective weights: Detail " +
            (weights.detail * 100).toFixed(1) + "% / Centre " +
            (weights.centre * 100).toFixed(1) + "% / Priority " +
            (weights.priority * 100).toFixed(1) + "%";

        if (weights.fallback) {
            comparisonStatus.textContent +=
                " (Centre fallback)";
        }

        if (regions.length === 0) {
            comparisonStatus.textContent +=
                " / Add priority regions to compare retention.";
        }

    } finally {
        if (run === comparisonRun) {
            compareButton.disabled = false;
        }
    }
}

compareButton.addEventListener("click", compareMethods);

updateImage();