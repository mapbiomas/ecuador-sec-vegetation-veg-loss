/**
 * @name
 *      00_VegSec_ecuador.js
 *
 * @description
 *      Secondary vegetation and vegetation loss - MapBiomas Ecuador Collection 3.
 *      Step 0: detects, year by year, the loss of primary and secondary
 *      vegetation and the recovery of secondary vegetation, from the
 *      trajectory of each pixel in the land-cover map (integration).
 *
 *      1. Temporal filter: a pixel of a class in CLASSES_TO_FILTER that is
 *         different from the previous and the next year takes the class of
 *         the previous year (years TARGET_YEARS_KERNEL3, from last to first).
 *      2. Aggregation of the land-cover classes (CLASSES): 1 anthropic,
 *         2 natural vegetation, 7 not included, 0 not observed.
 *      3. Trajectory rules, applied with moving windows of 3, 4 or 5 years:
 *         a window that matches the `before` pattern is replaced by the
 *         `after` pattern (RULES_*).
 *      4. General rules with the anthropic frequency (years classified as
 *         anthropic so far): vegetation that was anthropic before is
 *         secondary (2 -> 3), and its loss is secondary loss (4 -> 6).
 *      5. Last years: secondary vegetation that is not confirmed goes back
 *         to anthropic, and anthropic after secondary in the last year stays
 *         secondary (loss not confirmed).
 *
 *      Output classes:
 *        1 anthropic                    5 recovery of secondary vegetation
 *        2 primary vegetation           6 loss of secondary vegetation
 *        3 secondary vegetation         7 not included (water, glaciers, rock...)
 *        4 loss of primary vegetation   0 no data
 *
 *      Example of one pixel (aggregated classes):
 *          input:   2 2 2 1 1 1 1 2 2 2 2 2
 *          output:  2 2 2 4 1 1 1 5 3 3 3 3
 *
 * @usage
 *      1. Set PARAMS (versions, preview year).
 *      2. Run, review the layers and start the export task.
 *      3. Run 01-VegSec_spatial_filter.js on the output.
 *
 * @inputs
 *      PARAMS.integrationAsset (MapBiomas Ecuador Collection 3 integration,
 *      bands 'classification_<year>', 1985-2024)
 *
 * @outputs
 *      <OUTPUT_PATH>/Ecuador_VegSec_<outputVersion>
 *      bands 'classification_<year>' with the classes above.
 *
 * @author
 *      MapBiomas Ecuador team (EcoCiencia), based on the secondary vegetation
 *      method of MapBiomas Brazil
 *
 * @version
 *      1.0.0
 *
 * @theme
 *      Secondary vegetation and vegetation loss
 *
 * @collection
 *      3
 */


// =============================================================================
// 1. PARAMETERS
// =============================================================================

var PARAMS = {
  integrationAsset: 'projects/mapbiomas-ecuador/assets/MAPBIOMAS-LULC/COLLECTION3/INTEGRATION/ECUADOR-3',
  integrationVersion: '1',          // only written in the metadata
  outputVersion: '999',

  years: { first: 1985, last: 2024 },

  previewYear: 2018,

  // Text added to the description of the output asset.
  comments: 'First version of the secondary vegetation map with MapBiomas Ecuador Collection 3',

  // *** CAUTION *** true deletes the existing asset with the same name before exporting.
  overwrite: false
};


// =============================================================================
// 2. MODULES, ASSETS AND CONSTANTS
// =============================================================================

var palette = require('users/mapbiomasecuador/LULC:MODULES/Palettes.js').get('EcuadorCol4');

var OUTPUT_PATH = 'projects/mapbiomas-ecuador/assets/MAPBIOMAS-LULC/COLLECTION3/PRODUCTS/SECONDARY-VEGETATION/loss-natural-vegetation-secondary-vegetation-ft';
var OUTPUT_NAME = 'Ecuador_VegSec_' + PARAMS.outputVersion;

var YEARS = [];
for (var y = PARAMS.years.first; y <= PARAMS.years.last; y++) { YEARS.push(y); }
var N = YEARS.length;

// Land-cover classes with the one-year temporal filter (step 1).
var CLASSES_TO_FILTER = [15, 18, 9, 35, 21, 3, 4, 5, 6, 11, 12, 29, 13, 23, 24, 30, 68, 25, 33, 34, 31, 81, 82, 74];

// Years of the temporal filter, processed from last to first.
var TARGET_YEARS_KERNEL3 = [];
for (var k = 1986; k <= 2022; k++) { TARGET_YEARS_KERNEL3.push(k); }
TARGET_YEARS_KERNEL3.reverse();

// Aggregation [land-cover class, aggregated class]:
//   1 anthropic, 2 natural vegetation, 7 not included, 0 not observed.
// Classes not listed become 0.
var CLASSES = [
  // natural vegetation
  [3, 2],    // forest
  [4, 2],    // open forest
  [5, 2],    // mangrove
  [6, 2],    // flooded forest
  [11, 2],   // non-forest wetland
  [12, 2],   // grassland
  [13, 2],   // other non-forest natural formation
  [81, 2],   // Andean herbaceous and shrubby vegetation
  [82, 2],   // flooded Andean herbaceous and shrubby vegetation
  // anthropic
  [9, 1],    // forest plantation
  [21, 1],   // mosaic of uses
  [24, 1],   // urban infrastructure
  [30, 1],   // mining
  [25, 1],   // other non-vegetated anthropic area
  [31, 1],   // aquaculture
  [74, 1],   // banana
  // not included
  [29, 7],   // rocky outcrop
  [23, 7],   // beach, dune and sand spot
  [33, 7],   // river, lake and ocean
  [34, 7],   // glacier
  [68, 7],   // other non-vegetated natural area
  // not observed
  [0, 0],
  [27, 0]
];

// Trajectory rules [before, after], with the aggregated classes (1, 2) and
// the output classes (3-6). Each rule is a window of 3 to 5 years.

// Loss of primary vegetation (windows of 4 years).
var RULES_LOSS = [
  [[2, 2, 1, 2], [2, 2, 2, 2]],
  [[2, 1, 2, 2], [2, 2, 2, 2]],
  [[2, 2, 1, 1], [2, 2, 4, 1]]
];

// Secondary vegetation (window of 5 years): 2 anthropic years, 3 natural.
var RULES_SEC_VEG_K5 = [
  [[1, 1, 2, 2, 2], [1, 1, 5, 3, 3]]
];

// Secondary vegetation and its loss (windows of 4 years).
var RULES_SEC_VEG_K4 = [
  [[5, 3, 3, 2], [5, 3, 3, 3]],
  [[3, 2, 2, 2], [3, 3, 3, 3]],
  [[3, 2, 2, 4], [3, 3, 3, 6]],
  [[3, 3, 2, 4], [3, 3, 3, 6]],
  [[3, 3, 2, 2], [3, 3, 3, 3]],
  [[3, 3, 3, 2], [3, 3, 3, 3]],
  [[1, 2, 2, 4], [1, 1, 1, 1]]
];

// Loss of secondary vegetation (window of 3 years).
var RULES_LOSS_SEC_VEG = [
  [[3, 4, 1], [3, 6, 1]]
];

// Loss in the last year (window of the last 4 years): there is no year after
// to confirm it, so 3 previous years of vegetation are required.
var RULES_LOSS_END = [
  [[2, 2, 2, 1], [2, 2, 2, 4]],
  [[3, 3, 3, 1], [3, 3, 3, 6]]
];

var TRANSITIONS_PALETTE = [
  'ffffff',   // 0 no data
  'faf5d1',   // 1 anthropic
  '3f7849',   // 2 primary vegetation
  '5bcf20',   // 3 secondary vegetation
  'ea1c1c',   // 4 loss of primary vegetation
  'b4f792',   // 5 recovery of secondary vegetation
  'fe9934',   // 6 loss of secondary vegetation
  '303149'    // 7 not included
];


// =============================================================================
// 3. FUNCTIONS
// =============================================================================

function bandName(year) {
  return ee.String('classification_').cat(ee.String(year));
}

/**
 * Step 1: for class `classId`, a pixel different from the previous and the
 * next year takes the class of the previous year. Years are processed in the
 * order of TARGET_YEARS_KERNEL3 (last to first), each one on the result of
 * the previous ones.
 */
function filterIsolatedPixels(classId, image) {
  classId = ee.Number(classId);

  return ee.Image(ee.List(TARGET_YEARS_KERNEL3).iterate(function (year, image) {
    year = ee.Number(year).int();
    image = ee.Image(image);

    var name = bandName(year);
    var previous = image.select(bandName(year.subtract(1)));
    var current = image.select(name);
    var next = image.select(bandName(year.add(1)));

    var isolated = current.neq(previous).and(current.neq(next));
    var filtered = current.where(isolated.and(current.eq(classId)), previous).rename(name);

    return image.addBands(filtered, null, true);
  }, ee.Image(image)));
}

/** Step 2: aggregates the land-cover classes, band by band. */
function aggregateClasses(image) {
  var from = CLASSES.map(function (c) { return c[0]; });
  var to = CLASSES.map(function (c) { return c[1]; });

  return ee.Image(image.bandNames().iterate(function (band, result) {
    band = ee.String(band);
    var remapped = image.select(band).remap(from, to, 0).rename(band);
    return ee.Image(result).addBands(remapped);
  }, ee.Image().select()));
}

/**
 * Step 3: applies the rules in order. For each rule, a window of
 * rule[0].length years starts at every year of `startYears`: where the
 * window matches rule[0], it is replaced by rule[1].
 */
function applyWindowRules(image, rules, startYears) {
  rules.forEach(function (rule) {
    var before = rule[0];
    var after = rule[1];

    image = ee.Image(ee.List(startYears).iterate(function (year, image) {
      year = ee.Number(year).int16();
      image = ee.Image(image);

      var bands = before.map(function (_, i) { return image.select(bandName(year.add(i))); });

      var match = bands[0].eq(before[0]);
      for (var i = 1; i < bands.length; i++) {
        match = match.and(bands[i].eq(before[i]));
      }

      bands.forEach(function (band, i) {
        image = image.addBands(band.where(match, after[i]), null, true);
      });

      return image;
    }, image));
  });

  return image;
}

/** Number of years of class `classId` from the first year to each year. */
function cumulativeFrequency(image, classId) {
  var bandNames = image.bandNames();

  return ee.Image(bandNames.slice(1).iterate(function (band, frequency) {
    frequency = ee.Image(frequency);
    var last = frequency.select([frequency.bandNames().reverse().get(0)]);
    return frequency.addBands(last.add(image.select([band]).eq(classId)).rename([band]));
  }, image.select([0]).eq(classId)));
}


// =============================================================================
// 4. TRANSITIONS
// =============================================================================

var integrated = ee.Image(PARAMS.integrationAsset);

// 1. Temporal filter of isolated pixels.
var integratedFiltered = ee.Image(ee.List(CLASSES_TO_FILTER).iterate(filterIsolatedPixels, integrated));

// 2. Aggregated classes.
var aggregated = aggregateClasses(integratedFiltered);
print('Aggregated classes', aggregated);

// 3. Trajectory rules. Each window must end in the last year at most.
var transitions = applyWindowRules(aggregated, RULES_LOSS, YEARS.slice(0, N - 3));
transitions = applyWindowRules(transitions, RULES_SEC_VEG_K5, YEARS.slice(0, N - 4));
transitions = applyWindowRules(transitions, RULES_SEC_VEG_K4, YEARS.slice(0, N - 3));
transitions = applyWindowRules(transitions, RULES_LOSS_SEC_VEG, YEARS.slice(0, N - 2));
transitions = applyWindowRules(transitions, RULES_LOSS_END, [YEARS[N - 4]]);   // last 4 years

// 4. General rules with the anthropic frequency.
var anthropicFrequency = cumulativeFrequency(aggregated, 1);
transitions = transitions.where(anthropicFrequency.gt(1).and(transitions.eq(4)), 6);
transitions = transitions.where(anthropicFrequency.gt(0).and(transitions.eq(2)), 3);

// 5. Last years.
var lastMinus2 = transitions.select('classification_' + YEARS[N - 3]);
var lastMinus1 = transitions.select('classification_' + YEARS[N - 2]);
var last = transitions.select('classification_' + YEARS[N - 1]);

// Secondary vegetation not confirmed (anthropic 2 years before the last year).
lastMinus1 = lastMinus1.where(lastMinus2.eq(1).and(lastMinus1.eq(3)), 1);
last = last.where(lastMinus2.eq(1).and(last.eq(3)), 1);

// Loss of secondary vegetation in the last year, not confirmed.
last = last.where(lastMinus1.eq(3).and(last.eq(1)), 3);

transitions = transitions
  .addBands(lastMinus1, null, true)
  .addBands(last, null, true)
  .set({
    description: '# Vegetation loss and secondary vegetation\n' +
      '## 1. Data description\n' +
      '* Integration version: ' + PARAMS.integrationVersion + '\n' +
      '* Output version: ' + PARAMS.outputVersion + '\n' +
      '* Details: ' + PARAMS.comments + '\n',
    version: PARAMS.outputVersion,
    territory: 'ECUADOR',
    collection_id: 3.0,
    source: 'GT perdida de vegetación',
    theme: 'Perdida de vegetación'
  });


// =============================================================================
// 5. MAP
// =============================================================================

var previewBand = 'classification_' + PARAMS.previewYear;

Map.addLayer(anthropicFrequency, { bands: [previewBand], min: 0, max: N - 1 }, 'Anthropic frequency ' + PARAMS.previewYear, false);
Map.addLayer(integrated, { bands: [previewBand], min: 0, max: palette.length - 1, palette: palette },
  'Land cover ' + PARAMS.previewYear, false);
Map.addLayer(transitions, { bands: [previewBand], min: 0, max: 7, palette: TRANSITIONS_PALETTE },
  'Transitions ' + PARAMS.previewYear);


// =============================================================================
// 6. EXPORT
// =============================================================================

var assetId = OUTPUT_PATH + '/' + OUTPUT_NAME;

if (PARAMS.overwrite) {
  try {
    ee.data.deleteAsset(assetId);
    print('Asset deleted', assetId);
  } catch (error) {
    print('Nothing to delete: ' + assetId);
  }
}

Export.image.toAsset({
  image: transitions,
  description: OUTPUT_NAME,
  assetId: assetId,
  pyramidingPolicy: { '.default': 'mode' },
  region: transitions.geometry().bounds(),
  scale: 30,
  maxPixels: 1e13
});
