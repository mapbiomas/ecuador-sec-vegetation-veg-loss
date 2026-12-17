/**
 * @name
 *      01-VegSec_spatial_filter.js
 *
 * @description
 *      Secondary vegetation and vegetation loss - MapBiomas Ecuador Collection 3.
 *      Step 1: spatial filter of the transitions (output of 00_VegSec_ecuador.js).
 *
 *      Small patches of change are removed (they become 7):
 *        - loss (4, 6): pixels that were loss in any year of the series form
 *          patches; in patches of `groupSize` pixels or fewer, 4 and 6 become 7.
 *        - secondary vegetation (3, 5): the same with the pixels that were
 *          3 or 5 in any year.
 *      The patches are counted on all the years together (8 directions).
 *      Optionally, some years (`exceptionYears`) use another size for the
 *      loss, counted only on those years.
 *
 *          groupSize = 2
 *          patch of 1 or 2 pixels that were loss  ->  4 / 6 become 7
 *          patch of 3 or more pixels              ->  unchanged
 *
 * @usage
 *      1. Run 00_VegSec_ecuador.js first.
 *      2. Set PARAMS, run, review the layers and start the export task.
 *
 * @inputs
 *      <ASSET_PATH>/Ecuador_VegSec_<inputVersion>  (00_VegSec_ecuador.js)
 *
 * @outputs
 *      <ASSET_PATH>/Ecuador_VegSec_ft_<outputVersion>
 *
 * @author
 *      MapBiomas Ecuador team (EcoCiencia)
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
  inputVersion: '999',              // 00_VegSec_ecuador.js (outputVersion)
  outputVersion: '998',

  years: { first: 1985, last: 2024 },

  previewYear: 2023,

  // Patches of this number of pixels or fewer are removed (1 pixel = 0.09 ha).
  groupSize: 2,

  // Years where the loss uses another patch size, counted only on these
  // years. [] = none. E.g. exceptionYears: [2023, 2024], exceptionGroupSize: 1
  exceptionYears: [],
  exceptionGroupSize: 1,

  // Text added to the description of the output asset.
  comments: 'Spatial filter'
};


// =============================================================================
// 2. ASSETS AND CONSTANTS
// =============================================================================

var ASSET_PATH = 'projects/mapbiomas-ecuador/assets/MAPBIOMAS-LULC/COLLECTION3/PRODUCTS/SECONDARY-VEGETATION/loss-natural-vegetation-secondary-vegetation-ft';
var COUNTRY_ASSET = 'projects/mapbiomas-ecuador/assets/AUXILIAR-DATA/VECTOR/COLLECTION-3/nivel_politico_1_ECU_col3';

var OUTPUT_NAME = 'Ecuador_VegSec_ft_' + PARAMS.outputVersion;

var YEARS = [];
for (var y = PARAMS.years.first; y <= PARAMS.years.last; y++) { YEARS.push(y); }

var TRANSITIONS_VIS = {
  bands: 'classification_' + PARAMS.previewYear,
  min: 0,
  max: 7,
  palette: [
    'ffffff',   // 0 no data
    'faf5d1',   // 1 anthropic
    '3f7849',   // 2 primary vegetation
    '5bcf20',   // 3 secondary vegetation
    'ea1c1c',   // 4 loss of primary vegetation
    'b4f792',   // 5 recovery of secondary vegetation
    'fe9934',   // 6 loss of secondary vegetation
    '303149'    // 7 not included
  ]
};


// =============================================================================
// 3. FUNCTIONS
// =============================================================================

/** 1 where the pixel is one of `classes` in any of `years`. */
function everClass(image, classes, years) {
  var ones = classes.map(function () { return 1; });
  return ee.Image.cat(years.map(function (year) {
    var band = 'classification_' + year;
    return image.select(band).remap(classes, ones, 0).rename(band);
  })).reduce(ee.Reducer.anyNonZero());
}

/** Size of the patches of `mask` (8 directions, up to 100 pixels). */
function patchSize(mask) {
  return mask.selfMask().connectedPixelCount({ maxSize: 100, eightConnected: true });
}

/** Classes `classes` become 7 where the patch has `maxSize` pixels or fewer. */
function removeSmall(image, size, maxSize, classes) {
  classes.forEach(function (classId) {
    image = image.where(size.lte(maxSize).and(image.eq(classId)), 7);
  });
  return image;
}


// =============================================================================
// 4. SPATIAL FILTER
// =============================================================================

var transitions = ee.Image(ASSET_PATH + '/Ecuador_VegSec_' + PARAMS.inputVersion);
var exportRegion = ee.FeatureCollection(COUNTRY_ASSET).geometry().bounds();

var lossMask = everClass(transitions, [4, 6], YEARS);
var lossSize = patchSize(lossMask);

var secVegMask = everClass(transitions, [3, 5], YEARS);
var secVegSize = patchSize(secVegMask);

var filtered = removeSmall(transitions, lossSize, PARAMS.groupSize, [4, 6]);
filtered = removeSmall(filtered, secVegSize, PARAMS.groupSize, [3, 5]);

// Exception years: loss with another patch size, counted on those years only.
if (PARAMS.exceptionYears.length > 0) {
  var exceptionSize = patchSize(everClass(transitions, [4, 6], PARAMS.exceptionYears));

  var exceptionBands = ee.Image.cat(PARAMS.exceptionYears.map(function (year) {
    var band = filtered.select('classification_' + year);
    return removeSmall(band, exceptionSize, PARAMS.exceptionGroupSize, [4, 6]);
  }));

  filtered = filtered.addBands(exceptionBands, null, true);
  Map.addLayer(exceptionSize.updateMask(exceptionSize.lte(PARAMS.exceptionGroupSize)), {},
    'Small loss patches (exception years)', false, 0.4);
}

filtered = filtered.set({
  description: '# Vegetation loss and secondary vegetation\n' +
    'Spatial filter: patches of ' + PARAMS.groupSize + ' pixels or fewer removed\n' +
    '## 1. Data description\n' +
    '* Input version: ' + PARAMS.inputVersion + '\n' +
    '* Output version: ' + PARAMS.outputVersion + '\n' +
    '* Details: ' + PARAMS.comments + '\n',
  version: PARAMS.outputVersion,
  territory: 'ECUADOR',
  collection_id: 3.0,
  source: 'GT perdida de vegetación',
  theme: 'perdida de vegetación'
});


// =============================================================================
// 5. MAP
// =============================================================================

Map.addLayer(transitions, TRANSITIONS_VIS, 'Transitions ' + PARAMS.previewYear);
Map.addLayer(lossMask, {}, 'Loss in any year', false);
Map.addLayer(lossSize.updateMask(lossSize.lte(PARAMS.groupSize)), { palette: ['9d6322'] }, 'Small loss patches', false, 0.4);
Map.addLayer(secVegMask, {}, 'Secondary vegetation in any year', false);
Map.addLayer(secVegSize.updateMask(secVegSize.lte(PARAMS.groupSize)), { palette: ['ffffff'] }, 'Small secondary vegetation patches', false, 0.4);
Map.addLayer(filtered.reproject('EPSG:4326', null, 30), TRANSITIONS_VIS, 'Spatial filter ' + PARAMS.previewYear);


// =============================================================================
// 6. EXPORT
// =============================================================================

Export.image.toAsset({
  image: filtered,
  description: OUTPUT_NAME,
  assetId: ASSET_PATH + '/' + OUTPUT_NAME,
  pyramidingPolicy: { '.default': 'mode' },
  region: exportRegion,
  scale: 30,
  maxPixels: 1e13
});
