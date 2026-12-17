/**
 * @name
 *      02_VegSec_statistics.js
 *
 * @description
 *      Secondary vegetation and vegetation loss - MapBiomas Ecuador Collection 3.
 *      Step 2: area of each transition class per year, exported as a CSV table
 *      to Google Drive (columns: territory, class, area in km², band).
 *      Also prints area charts per class (reference only, computed at 250 m).
 *
 * @usage
 *      1. Run 00_VegSec_ecuador.js and 01-VegSec_spatial_filter.js first.
 *      2. Set PARAMS (version and product), run and start the export task.
 *
 * @inputs
 *      <ASSET_PATH>/Ecuador_VegSec_ft_<version>  (product 'filtered', 01-VegSec_spatial_filter.js)
 *      <ASSET_PATH>/Ecuador_VegSec_<version>     (product 'original', 00_VegSec_ecuador.js)
 *      Country boundary (nivel_politico_1_ECU_col3).
 *
 * @outputs
 *      Google Drive, folder DRIVE_FOLDER: VEGSEC_STATISTICS[_ft]_<version>.csv
 *
 * @author
 *      MapBiomas Ecuador team (EcoCiencia); area calculation by João Siqueira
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
  version: '998',

  // 'filtered': output of the spatial filter; 'original': output of 00_VegSec_ecuador.js.
  product: 'filtered',

  years: { first: 1985, last: 2024 },

  // Classes with an area chart in the console.
  chartClasses: [1, 2, 3, 4, 5, 6, 7],

  scale: 30
};


// =============================================================================
// 2. ASSETS AND CONSTANTS
// =============================================================================

var ASSET_PATH = 'projects/mapbiomas-ecuador/assets/MAPBIOMAS-LULC/COLLECTION3/PRODUCTS/SECONDARY-VEGETATION/loss-natural-vegetation-secondary-vegetation-ft';
var COUNTRY_ASSET = 'projects/mapbiomas-ecuador/assets/AUXILIAR-DATA/VECTOR/COLLECTION-3/nivel_politico_1_ECU_col3';
var DRIVE_FOLDER = 'ESTADISTICAS_transición_vegetacion';

var FILTERED = PARAMS.product === 'filtered';
var INPUT_ASSET = ASSET_PATH + (FILTERED ? '/Ecuador_VegSec_ft_' : '/Ecuador_VegSec_') + PARAMS.version;
var OUTPUT_NAME = 'VEGSEC_STATISTICS' + (FILTERED ? '_ft_' : '_') + PARAMS.version;

var YEARS = [];
for (var y = PARAMS.years.first; y <= PARAMS.years.last; y++) { YEARS.push(y); }
var BAND_NAMES = YEARS.map(function (year) { return 'classification_' + year; });

var CLASS_NAMES = [
  'No data',
  'Anthropic',
  'Primary vegetation',
  'Secondary vegetation',
  'Loss of primary vegetation',
  'Recovery of secondary vegetation',
  'Loss of secondary vegetation',
  'Not included'
];

var TRANSITIONS_PALETTE = ['ffffff', 'faf5d1', '3f7849', '5bcf20', 'ea1c1c', 'b4f792', 'fe9934', '303149'];


// =============================================================================
// 3. FUNCTIONS
// =============================================================================

var pixelArea = ee.Image.pixelArea().divide(1e6);   // km²

/** Converts the grouped result of one territory to table rows. */
function toTable(group) {
  group = ee.Dictionary(group);
  var territory = group.get('territory');

  return ee.FeatureCollection(ee.List(group.get('groups')).map(function (item) {
    item = ee.Dictionary(item);
    return ee.Feature(null, {
      territory: territory,
      class: item.get('class'),
      area: item.get('sum')
    });
  }));
}

/** Area (km²) of each class of `image` in each territory. */
function calculateArea(image, territory, geometry) {
  var groups = pixelArea.addBands(territory).addBands(image)
    .reduceRegion({
      reducer: ee.Reducer.sum().group(1, 'class').group(1, 'territory'),
      geometry: geometry,
      scale: PARAMS.scale,
      maxPixels: 1e12
    });

  return ee.FeatureCollection(ee.List(groups.get('groups')).map(toTable)).flatten();
}


// =============================================================================
// 4. AREAS
// =============================================================================

var country = ee.FeatureCollection(COUNTRY_ASSET);
var geometry = country.geometry().bounds();

// Territory: 1 inside Ecuador.
var territory = country
  .map(function (f) { return f.set('version', 1); })
  .reduceToImage(['version'], ee.Reducer.first())
  .selfMask();

var transitions = ee.Image(INPUT_ASSET);
print('Input image', transitions);

var areas = ee.FeatureCollection(BAND_NAMES.map(function (band) {
  return calculateArea(transitions.selfMask().select(band), territory, geometry)
    .map(function (feature) { return feature.set('band', band); });
})).flatten();

print('Areas', areas);

Export.table.toDrive({
  collection: areas,
  description: OUTPUT_NAME,
  folder: DRIVE_FOLDER,
  fileNamePrefix: OUTPUT_NAME,
  fileFormat: 'CSV'
});


// =============================================================================
// 5. MAP AND CHARTS
// =============================================================================

Map.addLayer(territory, {}, 'Territory', false);
Map.addLayer(transitions, { bands: BAND_NAMES[BAND_NAMES.length - 1], min: 0, max: 7, palette: TRANSITIONS_PALETTE },
  'Transitions ' + PARAMS.years.last);

print('Note: the charts are a reference only. The data are resampled from 30 m ' +
      'to 250 m to compute them, so use them with caution.');

PARAMS.chartClasses.forEach(function (classId) {
  print(ui.Chart.image.regions({
    image: transitions.selfMask().eq(classId).multiply(6.25).selfMask(),
    regions: geometry,
    reducer: ee.Reducer.sum(),
    scale: 250,
    seriesProperty: 'system:id',
    xLabels: YEARS
  })
    .setChartType('LineChart')
    .setOptions({
      title: 'Class ' + classId + ' ' + CLASS_NAMES[classId] + ' (250 m)',
      hAxis: { title: 'Year', titleTextStyle: { italic: false, bold: true } },
      vAxis: { title: 'Area (ha)', titleTextStyle: { italic: false, bold: true } },
      colors: ['#' + TRANSITIONS_PALETTE[classId]],
      lineSize: 3
    }));
});
