/**
 * @name
 *      00_VegSec_vis_ecuador.js
 *
 * @description
 *      Secondary vegetation and vegetation loss - MapBiomas Ecuador Collection 3.
 *      Viewer of the results: shows the land cover and the transitions of the
 *      preview years and, on click, two charts with the trajectory of the
 *      pixel (land-cover class and transition class per year).
 *      Based on the MapBiomas Brazil deforestation and secondary vegetation viewer.
 *
 * @usage
 *      1. Set PARAMS (version and product).
 *      2. Run and click on the map to see the trajectory of a pixel.
 *
 * @inputs
 *      - Land cover: PARAMS.integrationAsset
 *      - Transitions: <ASSET_PATH>/Ecuador_VegSec_ft_<version> ('filtered')
 *        or <ASSET_PATH>/Ecuador_VegSec_<version> ('original')
 *
 * @author
 *      MapBiomas Ecuador team (EcoCiencia), based on the MapBiomas Brazil viewer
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

  version: '998',

  // 'filtered': output of 01-VegSec_spatial_filter.js; 'original': output of 00_VegSec_ecuador.js.
  product: 'filtered',

  years: { first: 1985, last: 2024 },

  yearsPreview: [2023, 2024]
};


// =============================================================================
// 2. MODULES, ASSETS AND CONSTANTS
// =============================================================================

var palette = require('users/mapbiomasecuador/LULC:MODULES/Palettes.js').get('EcuadorCol4')
  .map(function (color) { return '#' + color; });

var ASSET_PATH = 'projects/mapbiomas-ecuador/assets/MAPBIOMAS-LULC/COLLECTION3/PRODUCTS/SECONDARY-VEGETATION/loss-natural-vegetation-secondary-vegetation-ft';

var years = [];
for (var y = PARAMS.years.first; y <= PARAMS.years.last; y++) { years.push(y); }

// Transition classes:
//   1 anthropic, 2 primary vegetation, 3 secondary vegetation,
//   4 loss of primary vegetation, 5 recovery of secondary vegetation,
//   6 loss of secondary vegetation, 7 not included, 0 no data.
var transitionsPalette = [
  '#ffffff',   // 0 no data
  '#faf5d1',   // 1 anthropic
  '#3f7849',   // 2 primary vegetation
  '#5bcf20',   // 3 secondary vegetation
  '#ea1c1c',   // 4 loss of primary vegetation
  '#b4f792',   // 5 recovery of secondary vegetation
  '#fe9934',   // 6 loss of secondary vegetation
  '#303149'    // 7 not included
];


// =============================================================================
// 3. MAP
// =============================================================================

var integrated = ee.Image(PARAMS.integrationAsset);

var transitions = ee.Image(ASSET_PATH +
  (PARAMS.product === 'filtered' ? '/Ecuador_VegSec_ft_' : '/Ecuador_VegSec_') + PARAMS.version);

PARAMS.yearsPreview.forEach(function (year) {
  Map.addLayer(integrated, { bands: ['classification_' + year], min: 0, max: palette.length - 1, palette: palette },
    'Land cover ' + year, false);
  Map.addLayer(transitions, { bands: ['classification_' + year], min: 0, max: 7, palette: transitionsPalette },
    'Transitions ' + year);
});


// =============================================================================
// 4. PIXEL INSPECTOR (click on the map)
// =============================================================================

var Chart = {

    options: {
        'title': 'Inspector',
        'legend': 'none',
        'chartArea': {
            left: 30,
            right: 2,
        },
        'titleTextStyle': {
            color: '#ffffff',
            fontSize: 10,
            bold: true,
            italic: false
        },
        'tooltip': {
            textStyle: {
                fontSize: 10,
            },
            // isHtml: true
        },
        'backgroundColor': '#21242E',
        'pointSize': 6,
        'crosshair': {
            trigger: 'both',
            orientation: 'vertical',
            focused: {
                color: '#dddddd'
            }
        },
        'hAxis': {
                        slantedTextAngle: 90,
            slantedText: true,
            textStyle: {
                color: '#ffffff',
                fontSize: 8,
                fontName: 'Arial',
                bold: false,
                italic: false
            },
            titleTextStyle: {
                color: '#ffffff',
                fontSize: 10,
                fontName: 'Arial',
                bold: true,
                italic: false
            },
            viewWindow: {
                max: years.length,
                min: 0
            },
            gridlines: {
                color: '#21242E',
                interval: 1
            },
            minorGridlines: {
                color: '#21242E'
            }
        },
        'vAxis': {
            title: 'Class',
            textStyle: {
                color: '#ffffff',
                fontSize: 10,
                bold: false,
                italic: false
            },
            titleTextStyle: {
                color: '#ffffff',
                fontSize: 10,
                bold: false,
                italic: false
            },
            viewWindow: {
                max: palette.length-1,
                min: 0
            },
            gridlines: {
                color: '#21242E',
                interval: 2
            },
            minorGridlines: {
                color: '#21242E'
            }
        },
        'lineWidth': 0,
        // 'width': '300px',
        'height': '150px',
        'margin': '0px 0px 0px 0px',
        'series': {
            0: { color: '#21242E' }
        },

    },

    assets: {
        image: integrated,
        imagef: transitions
    },

    data: {
        image: null,
        imagef: null,
        point: null
    },

    legend: {
        0:  { 'color': palette[0 ], 'name': 'No data' },
        3:  { 'color': palette[3 ], 'name': 'Forest' },
        4:  { 'color': palette[4 ], 'name': 'Open forest' },
        5:  { 'color': palette[5 ], 'name': 'Mangrove' },
        6:  { 'color': palette[6 ], 'name': 'Flooded forest' },
        11: { 'color': palette[11], 'name': 'Non-forest wetland' },
        12: { 'color': palette[12], 'name': 'Grassland' },
        29: { 'color': palette[29], 'name': 'Rocky outcrop' },
        13: { 'color': palette[13], 'name': 'Other non-forest natural formation' },
        9:  { 'color': palette[9],  'name': 'Forest plantation' },
        21: { 'color': palette[21], 'name': 'Mosaic of uses' },
        23: { 'color': palette[23], 'name': 'Beach, dune and sand spot' },
        24: { 'color': palette[24], 'name': 'Urban infrastructure' },
        30: { 'color': palette[30], 'name': 'Mining' },
        25: { 'color': palette[25], 'name': 'Other non-vegetated anthropic area' },
        68: { 'color': palette[68], 'name': 'Other non-vegetated natural area' },
        33: { 'color': palette[33], 'name': 'River, lake and ocean' },
        34: { 'color': palette[34], 'name': 'Glacier' },
        31: { 'color': palette[31], 'name': 'Aquaculture' },
        81: { 'color': palette[81], 'name': 'Andean herbaceous and shrubby vegetation' },
        82: { 'color': palette[82], 'name': 'Flooded Andean herbaceous and shrubby vegetation' },
        74: { 'color': palette[74], 'name': 'Banana' },
    },

    legendDeforestation: {
        0: { 'color': transitionsPalette[0], 'name': 'No data' },
        1: { 'color': transitionsPalette[1], 'name': 'Anthropic' },
        2: { 'color': transitionsPalette[2], 'name': 'Primary vegetation' },
        3: { 'color': transitionsPalette[3], 'name': 'Secondary vegetation' },
        4: { 'color': transitionsPalette[4], 'name': 'Loss of primary vegetation' },
        5: { 'color': transitionsPalette[5], 'name': 'Recovery of secondary vegetation' },
        6: { 'color': transitionsPalette[6], 'name': 'Loss of secondary vegetation' },
        7: { 'color': transitionsPalette[7], 'name': 'Not included' },
    },

    loadData: function () {
        Chart.data.image = integrated;
        Chart.data.imagef = transitions;
    },

    init: function () {
        Chart.loadData();
        Chart.ui.init();
    },

    getSamplePoint: function (image, points) {

        var sample = image.sampleRegions({
            'collection': points,
            'scale': 30,
            'geometries': true,
            'tileScale': 8
        });

        return sample;
    },

    ui: {

        init: function () {

            Chart.ui.form.init();
            Chart.ui.activateMapOnClick();

        },

        activateMapOnClick: function () {

            Map.onClick(
                function (coords) {
                    var point = ee.Geometry.Point(coords.lon, coords.lat);

                    var bandNames = Chart.data.image.bandNames();

                    var newBandNames = bandNames.map(
                        function (bandName) {
                            var name = ee.String(ee.List(ee.String(bandName).split('_')).get(1));

                            return name;
                        }
                    );

                    var image = Chart.data.image.select(bandNames, newBandNames);
                    var imagef = Chart.data.imagef.select(bandNames, newBandNames);

                    Chart.ui.inspect(Chart.ui.form.chartInspectorf, imagef, point, 1.0, Chart.legendDeforestation);
                    Chart.ui.inspect(Chart.ui.form.chartInspector, image, point, 1.0, Chart.legend);

                    Chart.ui.form.labelCoords.setValue(coords.lon.toString() + ',' + coords.lat.toString());
                }
            );

            Map.style().set('cursor', 'crosshair');
        },

        refreshGraph: function (chart, sample, opacity, legend) {

            sample.evaluate(
                function (featureCollection) {

                    if ((featureCollection !== null)&(featureCollection !== undefined)) {
                        // print("pp",featureCollection);

                        var pixels = featureCollection.features.map(
                            function (features) {
                                return features.properties;
                            }
                        );

                        var bands = Object.getOwnPropertyNames(pixels[0]);

                        // Add class value
                        var dataTable = bands.map(
                            function (band) {
                                var value = pixels.map(
                                    function (pixel) {
                                        return pixel[band];
                                    }
                                );

                                return [band].concat(value);
                            }
                        );

                        // Add point style and tooltip
                        dataTable = dataTable.map(
                            function (point) {
                                var color = legend[point[1]].color;
                                var name = legend[point[1]].name;
                                var value = String(point[1]);

                                var style = 'point {size: 4; fill-color: ' + color + '; opacity: ' + opacity + '}';
                                var tooltip = 'year: ' + point[0] + ', class: [' + value + '] ' + name;

                                return point.concat(style).concat(tooltip);
                            }
                        );

                        var headers = [
                            'serie',
                            'id',
                            { 'type': 'string', 'role': 'style' },
                            { 'type': 'string', 'role': 'tooltip' }
                        ];

                        dataTable = [headers].concat(dataTable);

                        chart.setDataTable(dataTable);

                    }
                }
            );
        },

        refreshMap: function () {

            var pointLayer = Map.layers().filter(
                function (layer) {
                    return layer.get('name') === 'Point';
                }
            );

            if (pointLayer.length > 0) {
                Map.remove(pointLayer[0]);
                Map.addLayer(Chart.data.point, { color: 'yellow' }, 'Point');
            } else {
                Map.addLayer(Chart.data.point, { color: 'yellow' }, 'Point');
            }

        },

        inspect: function (chart, image, point, opacity, legend) {

            // update the point layer and the chart
            Chart.data.point = Chart.getSamplePoint(image, ee.FeatureCollection(point));

            Chart.ui.refreshMap(Chart.data.point);
            Chart.ui.refreshGraph(chart, Chart.data.point, opacity, legend);

        },

        form: {

            init: function () {

                Chart.ui.form.panelChart.add(Chart.ui.form.chartInspector);
                Chart.ui.form.panelChart.add(Chart.ui.form.chartInspectorf);
                Chart.ui.form.panelChart.add(Chart.ui.form.labelCoords);


                Chart.options.title = 'Land cover';
                Chart.ui.form.chartInspector.setOptions(Chart.options);

                Chart.options.title = 'Transitions';
                Chart.options.vAxis.viewWindow.max = 7;
                Chart.ui.form.chartInspectorf.setOptions(Chart.options);

                Map.add(Chart.ui.form.panelChart);
            },

            labelCoords: ui.Label({
                'style': {
                    'padding': '0px',
                    'backgroundColor': '#21242E',
                    'color': '#FFFFFF',
                    'fontSize': '10px'
                },
            }),

            panelChart: ui.Panel({
                'layout': ui.Panel.Layout.flow('vertical'),
                'style': {
                    'width': '450px',
                    // 'height': '200px',
                    'position': 'bottom-right',
                    'margin': '0px 0px 0px 0px',
                    'padding': '0px',
                    'backgroundColor': '#21242E'
                },
            }),

            chartInspector: ui.Chart([
                ['Serie', ''],
                ['', -1000], // value below the minimum: nothing is shown at start
            ]),

            chartInspectorf: ui.Chart([
                ['Serie', ''],
                ['', -1000], // value below the minimum: nothing is shown at start
            ])
        }
    }
};

Chart.init();